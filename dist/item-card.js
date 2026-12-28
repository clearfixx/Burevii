// UX-05. Project one slot on a copy so viewing a drop never equips it.
function setPreview(before,after){
 const from=pieces(before),to=pieces(after)
 const effects=typeof rules==='undefined'
   ?['+40 здоров’я','+12 шкоди','+6 відновлення/с']
   :['+'+rules.set.hpPct+'% здоров’я','+'+rules.set.atkPct+'% шкоди','+'+rules.set.haste+' до рейтингу темпу']
 const rows=[2,4,6].map((n,i)=>{
   const was=from>=n,next=to>=n
   const status=was===next?(next?'Активно':'Закрито'):next?'Додасться':'Втратиться'
   return `<div class="row ${next?'gain':was?'loss':''}"><span>${n}/6 · ${effects[i]}</span><span>${status}</span></div>`
 })
 return `<h3>Варта перевалу · ${from}/6 → ${to}/6</h3>${rows.join('')}`
}

const statNames={hp:'Здоров’я',atk:'Шкода',pierce:'Пробиття',armor:'Броня',rate:'Атак/с',speed:'Швидкість',crit:'Шанс криту',power:'Сила криту',block:'Блок',regen:'Відновлення/с',leech:'Вампіризм'}
const statNumber=n=>String(+n.toFixed(2)).replace('.',',')
const percentStat=key=>['crit','block','power','leech'].includes(key)
function gearChanges(before,after){
 const changes=Object.keys(before).map(key=>{
   const a=before[key],b=after[key],delta=+(b-a).toFixed(2)
   if(!delta)return ''
   const unit=percentStat(key)?'%':''
   return `<div class="difference">
    <span>${statNames[key]||key}</span>
    <span>${statNumber(a)}${unit} → ${statNumber(b)}${unit}</span>
    <b class="${delta>0?'gain':'loss'}">${delta>0?'+':'−'}${statNumber(Math.abs(delta))}${unit?' п.п.':''}</b>
   </div>`
 }).join('')
 return changes?'<div class="differences">'+changes+'</div>':'<small>Показники не зміняться</small>'
}
function itemIdentity(o){
 const key=['atk','hp','block','speed','crit','armor'][o.j]
 const value=o.n*[1,4,1,3,1,1][o.j]
 const properties=[[null,key,value],...mods(o)].map(([name,k,n],i)=>
   `<div class="property"><span>${o.storm&&name?name+' · ':''}${statNames[k]}</span><b>+${statNumber(n)}${percentStat(k)?'%':''}</b></div>`).join('')
 return `<div class="relic tier${o.q}" style="--tone:${colors[o.q]}">
   <div class="itemLead">${gearArt(o,72)}<div>
   <small>${tiers[o.q]} · ${slots[o.j]}</small>
   <strong>${title(o)} +${o.n}</strong>
   ${o.plus?'<small>Кузня · '+o.plus+'/3</small>':''}
   </div></div>
   ${properties}
 </div>`
}
function compareGear(o,before,after,heading,showCurrent=true){
 const current=before[o.j]
 const equipped=current?gearArt(current,38)+'<div><small>На герої</small><br>'+title(current)+' +'+current.n+'</div>':'Вільна комірка'
 return (showCurrent?'<div class="wornNow">'+equipped+'</div>':'')+
   '<h3>'+heading+'</h3>'+gearChanges(calc(before),calc(after))+
   (pieces(before)!==pieces(after)||o.q===4?'<div class="setEffect">'+setPreview(before,after)+'</div>':'')
}
function showItemCard(idx,worn){
 const drop=idx<0,o=worn?s.eq[idx]:drop?loot:s.bag[idx]
 if(!o)return
 const current=s.eq[o.j],after=s.eq.slice(),full=s.bag.length>=12
 after[o.j]=worn?null:o
 const requirements=[['Рівень',s.lv,o.level||1]]
 if(o.min)requirements.push([attr[o.stat],s.a[o.stat],o.min])
 const checks=requirements.map(([name,value,min])=>
   `<span class="${value>=min?'gain':'loss'}">${value>=min?'✓':'✕'} ${name} ${value}/${min}</span>`).join(' ')
 const blocked=!allows(o)||(drop&&current&&full)
 const back=drop?'reviewDrops()':'returnToGear()'
 const actions=worn?`<button onclick="take(${idx})" ${full?'disabled':''}>Зняти</button>`:
   `<button onclick="act(${idx},0)" ${blocked?'disabled':''}>${current?'Замінити':'Спорядити'}</button>
    ${drop?'<button class="sub" onclick="act(-1,1)" '+(full?'disabled':'')+'>Взяти</button>':''}
    <button class="sub" onclick="act(${idx},2)">Продати · ${o.n*3} ◈</button>`
 openPanel(worn?'На герої':drop?'Здобич':'Рюкзак',`<section class="itemCard">
   ${itemIdentity(o)}
   <div class="requirements">${checks}</div>
   ${compareGear(o,s.eq,after,worn?'Після зняття':current?'Після заміни':'Після спорядження',!worn)}
   ${full?'<p>Рюкзак повний · 12/12</p>':''}
   <div class="itemActions">${actions}</div>
   <div class="row"><button class="sub" onclick="${back}">← Назад</button>
   ${worn?'':`<details><summary>Викинути</summary><button class="sub danger" onclick="act(${idx},3)">Так, викинути</button></details>`}</div>
 </section>`)
}
// Read-only example with two set pieces. Never seed the player's equipment.
function compareExample(){
 const before=[{j:0,n:6,q:4},{j:1,n:6,q:4},null,null,null,null]
 const sword={j:0,weapon:'sword',q:3,n:11,pre:1,post:0}
 const after=before.slice()
 after[0]=sword
 openPanel('Приклад заміни','<section class="itemCard">'+itemIdentity(sword)+
   compareGear(sword,before,after,'Після заміни')+
   '<p><small>Демонстрація · ці речі не додаються до рюкзака.</small></p></section>')
}
