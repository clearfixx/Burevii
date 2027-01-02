// UX-05. Project one slot on a copy so viewing a drop never equips it.
function setPreview(before,after){
 return collections.map((set,id)=>{
 const from=pieces(before,id),to=pieces(after,id)
 if(!from&&!to)return ''
 const effects=bonuses(id).map(b=>b[2])
 const rows=[2,4,6].map((n,i)=>{
   const was=from>=n,next=to>=n
   const status=was===next?(next?'Активно':'Закрито'):next?'Додасться':'Втратиться'
   return `<div class="row ${next?'gain':was?'loss':''}"><span>${n}/6 · ${bonusArt(bonuses(id)[i][0])}${effects[i]}</span><span>${status}</span></div>`
 })
 return `<h3>${set.name} · ${from}/6 → ${to}/6</h3>${rows.join('')}`
 }).join('')
}

const statNames={hp:'Здоров’я',atk:'Шкода',pierce:'Пробиття',armor:'Захист',rate:'Атак/с',speed:'Швидкість',crit:'Шанс криту',power:'Сила криту',block:'Блок',regen:'Відновлення/с',leech:'Вампіризм',dodge:'Ухилення'}
const statNumber=n=>String(+n.toFixed(2)).replace('.',',')
const percentStat=key=>['pierce','armor','crit','block','power','leech','dodge'].includes(key)
function gearChanges(before,after,extra=''){

 const changes=Object.keys(before).map(key=>{
   const a=before[key],b=after[key],delta=+(b-a).toFixed(2)
   if(!delta)return ''
   const unit=percentStat(key)?'%':''
   return `<div class="difference">
    <span>${bonusArt(key)}${statNames[key]||key}</span>
    <span>${statNumber(a)}${unit} → ${statNumber(b)}${unit}</span>
    <b class="${delta>0?'gain':'loss'}">${delta>0?'+':'−'}${statNumber(Math.abs(delta))}${unit?' п.п.':''}</b>
   </div>`
 }).join('')
 return changes||extra?'<div class="differences">'+changes+extra+'</div>' :'<small>Показники не зміняться</small>'
}
function itemIdentity(o){
 const key=['atk','hp','block','speed','crit','armor'][o.j]
 const lines=[...(key?[[null,worth(o,key,{...o,n:0})]]:[]),...mods(o).map(([name,k],i)=>[name,worth(o,k,{...o,mute:i})])]
 const signature=uniques[o.relic]?.exclusive?uniques[o.relic].traits[0]:null
 const properties=lines.map(([name,{k,text}])=>
   `<div class="property${signature?.[1]===k?' relicPower':''}"><span>${signature?.[1]===k?'<small>'+signature[0]+' · '+uniques[o.relic].only[0]+'</small>':''}${bonusArt(k)}${o.storm&&name?name+' · ':''}${statNames[k]}</span><b>${text}${percentStat(k)?'%':''}</b></div>`).join('')
 return `<div class="relic tier${o.q}" style="--tone:${colors[o.q]}">
   <div class="itemLead">${gearArt(o,72)}<div>
   <small>${qualityArt(o.q)}${tiers[o.q]} · ${slots[o.j]}</small>
   <strong>${title(o)} +${o.n}</strong>
   ${o.plus?'<small>Кузня · '+o.plus+'/'+forgeCap(o)+'</small>':''}
   </div></div>
   ${conditionBar(o)}${properties}
 </div>`
}
function compareGear(o,before,after,heading,showCurrent=true){
 const current=before[o.j]
 const prev=calc(before),next=calc(after)
 // Conditional effects are absent from the always-on totals.
 let extra=''
 for(const [key,effect] of Object.entries(specials)){
   const a=Math.round(prev.raw[key]),b=Math.round(next.raw[key])
   if(a===b)continue
   const value=n=>n?effect.text(n):'—'
   extra+=`<div class="difference specialDelta"><span>${bonusArt(key)}${effect.name}</span>
     <span>${value(a)} → ${value(b)}</span><b class="${b>a?'gain':'loss'}">${!a?'Додасться':!b?'Втратиться':b>a?'Посилиться':'Ослабне'}</b></div>`
 }
 if(o.j===6){
   const a=beltCells(current),b=beltCells(after[6])
   extra+=`<div class="difference"><span>Місця для зіль</span><span>${a} → ${b}</span><b class="${b===a?'':b>a?'gain':'loss'}">${b>a?'+':''}${b-a}</b></div>`
 }
 const equipped=current?gearArt(current,38)+'<div><small>На герої</small><br>'+title(current)+' +'+current.n+'</div>':'Вільна комірка'
 return (showCurrent?'<div class="wornNow">'+equipped+'</div>':'')+
   '<h3>'+heading+'</h3>'+gearChanges(prev,next,extra)+
   (current?.q===4||o.q===4?'<div class="setEffect">'+setPreview(before,after)+'</div>':'')
}
// Ownership stays with the item through swaps, storage and forging.
function quickLoss(o){return !o.protected&&[0,1,2].includes(o.q)}
function discardButton(idx,o){
 if(o.protected)return ''
 const button=label=>`<button class="sub danger" onclick="act(${idx},3)">${label}</button>`
 return quickLoss(o)?button('Викинути'):`<details><summary>Викинути</summary>${button('Так, викинути')}</details>`
}
function protectionButton(idx,worn,o){
 if(idx<0)return ''
 return `<button class="sub protectItem" aria-pressed="${!!o.protected}" onclick="toggleProtection(${idx},${worn})">
   <span class="lockMark" aria-hidden="true"></span>${o.protected?'Зняти захист':'Захистити від продажу й викидання'}
 </button>`
}
function toggleProtection(idx,worn){
 const o=(worn?s.eq:s.bag)[idx]
 if(!modal||!o||idx<0)return
 if(o.protected)delete o.protected
 else o.protected=true
 save()
 const viewport=()=>$('panel').querySelector?.('.itemScroll')||$('panel')
 const scroll=viewport().scrollTop
 item(idx,worn)
 viewport().scrollTop=scroll
}
function showItemCard(idx,worn){
 const drop=idx<0,o=worn?s.eq[idx]:drop?loot:s.bag[idx]
 if(!o)return
 const current=s.eq[o.j],after=s.eq.slice(),full=s.bag.length>=36
 after[o.j]=worn?null:o
 const requirements=[['Рівень',s.lv,o.level||1]]
 if(o.min)requirements.push([attr[o.stat],s.a[o.stat],o.min])
 const checks=requirements.map(([name,value,min])=>
   `<span class="${value>=min?'gain':'loss'}">${value>=min?'✓':'✕'} ${name} ${value}/${min}</span>`).join(' ')
 const beltCheck=o.belt?survival.canWearBelt(worn?null:o):null
 const blocked=beltCheck?.ok===false||!allows(o)||(drop&&current&&full)
 const back=drop?'reviewDrops()':'returnToGear()'
 const actions=worn?`<button onclick="take(${idx})" ${full||beltCheck?.ok===false?'disabled':''}>Зняти</button>`:
   `<button onclick="act(${idx},0)" ${blocked?'disabled':''}>${current?'Замінити':'Спорядити'}</button>
    ${drop?'<button class="sub" onclick="act(-1,1)" '+(full?'disabled':'')+'>Взяти</button>':''}
    `
 openPanel(worn?'На герої':drop?'Здобич':'Рюкзак',`<section class="itemCard inspectSheet">
   <div class="itemScroll" tabindex="0" aria-label="Опис і порівняння">
   ${itemIdentity(o)}
   ${beltCheck?.ok===false?'<p>'+beltCheck.message+'</p>':''}
   ${protectionButton(idx,worn,o)}
   <div class="requirements">${checks}</div>
   ${compareGear(o,s.eq,after,worn?'Після зняття':current?'Після заміни':'Після спорядження',!worn)}
   ${full?'<p>Рюкзак повний · 36/36</p>':''}
   ${worn?'':'<div class="discardArea">'+discardButton(idx,o)+'</div>'}
   </div>
   <div class="itemActions"><button class="sub itemBack" aria-label="Назад" onclick="${back}">←</button>${actions}</div>
 </section>`)
}
// Read-only example with two set pieces. Never seed the player's equipment.
function compareExample(){
 const before=[{j:0,n:6,q:4},{j:1,n:6,q:4},null,null,null,null]
 const sword={j:0,weapon:'sword',q:3,n:11,pre:rowOf('pre','frost'),post:rowOf('post','falcon')}
 const after=before.slice()
 after[0]=sword
 openPanel('Приклад заміни','<section class="itemCard">'+itemIdentity(sword)+
   compareGear(sword,before,after,'Після заміни')+
   '<p><small>Демонстрація · ці речі не додаються до рюкзака.</small></p></section>')
}

// Small enamel icons. The labels carry the meaning without colour or SVG.
function enamel(mark,body){
 return '<svg aria-hidden="true" class="enamel '+mark+'" width="20" height="20" viewBox="0 0 24 24" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>'
}
function coinArt(){
 return enamel('crownCoin','<circle cx="12" cy="13" r="10" fill="#8e481d"/><circle cx="12" cy="11" r="9.5" stroke="#ffe293" fill="#dda13f"/><path fill="#f5c764" d="M4 14Q2 3 15 3Z"/><circle cx="12" cy="11" r="7.5" fill="none" stroke="#ad671d"/><path fill="#834619" d="M13 4L6 12H11L10 18L18 9H13Z"/>')
}
function bannerArt(title){
 if(/Рюкзак|рюкзаку|Спорядження/.test(title))return enamel('pack','<g stroke="#38221a" stroke-width="1.2"><path d="M8 6V4Q8 1 12 1Q16 1 16 4V6" fill="none" stroke="#f3ca82" stroke-width="2"/><rect x="1" y="10" width="22" height="11" rx="3" fill="#a76232"/><rect x="4" y="5" width="16" height="18" rx="3" fill="#8e4f29"/><path fill="#df9a55" d="M3 11V7Q3 4 7 4H17Q21 4 21 7V11L12 15Z"/><path fill="#c58042" d="M7 15H17V21H7Z"/><path stroke="#ffdc92" d="M6 7H18M6 9L12 12L18 9" fill="none"/><rect x="10" y="10" width="4" height="6" rx="1" fill="#ffe19b"/></g>')
 if(/Герой|На герої|Комплекти|Споряджено/.test(title))return bonusArt('armor')
 if(/Здобич|Схованка|Торгівля/.test(title))return coinArt()
 return ''
}
function qualityArt(q){
 const stars=Array.from({length:q%3+1},(_,i)=>'<circle cx="'+(12+(i-q%3/2)*5)+'" cy="9" r="1.45" fill="#382637"/>').join('')
 return enamel('qualitySeal','<path fill="currentColor" d="M6 13L3 23L9 20L12 23L15 20L21 23L18 13Z"/><circle cx="12" cy="9" r="8" fill="currentColor" stroke="#fff2ce"/><path fill="#fff" opacity=".35" d="M5 9Q8 0 17 4L10 6Z"/>'+stars)
}
const bonusMarks={
 hp:['#e64e52','M12 22C10 19 1 14 1 8C1 2 8 0 12 6C16 0 23 2 23 8C23 14 14 20 12 22Z','M4 9Q4 5 8 6'],
 armor:['#78b7e4','M12 1L22 5L20 15L12 23L4 15L2 5Z','M12 4L6 7L7 14L12 19ZM12 5V18'],
 block:['#ccb578','M12 2A10 10 0 1 0 12.1 2Z','M4 12H20M12 4V20M9 12L12 9L15 12L12 15Z'],
 atk:['#ed925a','M2 20L8 14L4 10L6 8L10 11L18 2L23 1L22 7L13 15L16 19L14 21L10 17L5 23Z','M12 13L20 5'],
 pierce:['#e3c995','M1 21L14 8L10 5L23 1L19 14L16 10L3 23Z','M6 18L19 5'],
 rate:['#f4c343','M13 1L3 14H11L9 23L22 9H14L19 1Z','M13 5L8 11'],
 speed:['#66d4d8','M1 5L23 2L16 10L7 12L18 12L12 17L4 18L1 22L4 12Z','M6 8L16 6'],
 crit:['#ffac51','M12 1L15 7L22 4L18 11L23 15L15 16L12 23L9 16L1 15L6 10L3 3L10 7Z','M10 11L12 9L14 11L12 14Z'],
 power:['#ff7242','M10 1Q21 8 16 13L21 9Q25 22 12 23Q1 22 3 11L7 15Q4 10 10 1Z','M11 19Q9 17 13 13'],
 regen:['#6cd88c','M8 2H16V8H22V16H16V22H8V16H2V8H8Z','M11 5V11H5'],
 leech:['#c55b99','M12 1Q15 7 20 13A8.5 8.5 0 1 1 4 13Z','M8 13Q5 17 10 19'],
 dodge:['#b6a4f1','M2 22L7 13Q4 2 23 1L19 9L14 10L17 12L11 16L8 16Z','M7 15L18 5']
}
function bonusArt(key){
 const mark=bonusMarks[({hpPct:'hp',atkPct:'atk',haste:'rate',evade:'dodge'})[key]||key]
 if(!mark)return ''
 const [tone,shape,shine]=mark
 return enamel('stat-'+key,`<path fill="${tone}" stroke="#121821" d="${shape}"/><path d="${shine}" stroke="#fff3dc" opacity=".8" stroke-width="1.55" fill="none"/>`)
}
