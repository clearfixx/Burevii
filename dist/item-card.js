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

function gearChanges(before,after){
 const fmt=n=>String(+n.toFixed(2)).replace('.',',')
 return Object.keys(before).map((key,i)=>{
   const a=before[key],b=after[key],delta=+(b-a).toFixed(2)
   if(!delta)return ''
   return `<div class="row"><span>${labels[i]}</span><span>${fmt(a)} → ${fmt(b)} <b class="${delta>0?'gain':'loss'}">${delta>0?'+':'−'}${fmt(Math.abs(delta))}</b></span></div>`
 }).join('')||'<small>Показники не зміняться</small>'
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
 const bonuses=mods(o).map(([,key,n],i)=>typeof affixEffect==='function'?affixEffect(o,i):labels[Object.keys(calc()).indexOf(key)]+' +'+n)
 const blocked=!allows(o)||(drop&&current&&full)
 const back=drop?'reviewDrops()':'returnToGear()'
 const actions=worn?`<button onclick="take(${idx})" ${full?'disabled':''}>Зняти</button>`:
   `<button onclick="act(${idx},0)" ${blocked?'disabled':''}>${current?'Замінити':'Спорядити'}</button>
    ${drop?'<button class="sub" onclick="act(-1,1)" '+(full?'disabled':'')+'>Взяти</button>':''}
    <button class="sub" onclick="act(${idx},2)">Продати · ${o.n*3} ◈</button>`
 openPanel(worn?'На герої':drop?'Здобич':'Рюкзак',`<section class="itemCard" style="--tone:${colors[o.q]}">
   <div class="itemLead">${icon(o.weapon==='sword'?6:o.j,40)}<div><small>${tiers[o.q]} · ${slots[o.j]}</small><br><strong>${title(o)} +${o.n}</strong></div></div>
   <div class="requirements">${checks}</div>
   ${bonuses.length?'<div class="traits">'+bonuses.join('<br>')+'</div>':''}
   ${worn?'':`<small>Зараз · ${current?title(current)+' +'+current.n:'Вільна комірка'}</small>`}
   <h3>${worn?'Після зняття':current?'Після заміни':'Після спорядження'}</h3>
   ${gearChanges(calc(),calc(after))}
   ${o.q===4||current?.q===4?setPreview(s.eq,after):''}
   ${full?'<p>Рюкзак повний · 12/12</p>':''}
   <div class="itemActions">${actions}</div>
   <div class="row"><button class="sub" onclick="${back}">← Назад</button>
   ${worn?'':`<details><summary>Викинути</summary><button class="sub danger" onclick="act(${idx},3)">Так, викинути</button></details>`}</div>
 </section>`)
}
