// UX-03. Preview with equipped gear and existing caps. Never mutate s.a on edit.
let allocation=null
function remainingPoints(){
 return s.points-allocation.reduce((sum,value,i)=>sum+value-s.a[i],0)
}
function openCharacter(){
 if(hero.dead)return
 allocation=s.a.slice()
 renderCharacter(0)
}
function adjustPoint(i,delta){
 if(!allocation||!Number.isInteger(i)||i<0||i>=allocation.length)return
 if(delta===1?remainingPoints()<=0:delta!==-1||allocation[i]<=s.a[i])return
 allocation[i]+=delta
 renderCharacter($('panel').scrollTop)
}
function addTen(i){for(let n=0;n<10;n++)adjustPoint(i,1)}
function applyPoints(){
 if(!allocation||hero.dead)return
 const left=remainingPoints()
 if(left<0||left>=s.points||allocation.some((v,i)=>!Number.isInteger(v)||v<s.a[i]))return
 s.points=left
 s.a=allocation.slice()
 hide()
}
function renderCharacter(scroll){
 const left=remainingPoints(),changed=left!==s.points
 const current=calc(),preview=calc(s.eq,allocation)
 const metrics=['Здоров’я','Шкода','Пробиття','Захист','Атак/с','Швидкість','Крит','Сила криту','Блок','Відновлення/с','Вампіризм','Ухилення']
 function format(key,n){
   return String(Number(n.toFixed(2))).replace('.',',')+(['pierce','armor','crit','power','block','leech','dodge'].includes(key)?'%':'')
 }
 function attribute(value,i){
   const next=allocation.slice()
   next[i]++
   const projected=calc(s.eq,next)
   const gains=Object.keys(preview).map((key,k)=>{
     const delta=projected[key]-preview[key]
     return delta>.004?metrics[k]+' +'+format(key,delta):''
   }).filter(Boolean).join(' · ')
   const added=value-s.a[i],goal=rules.mastery.find(t=>t>value)
   return `<div class="attribute">
     <div><strong>${attr[i]}</strong> <b>${value}</b>${added?' <span>+'+added+'</span>':''}
     <small>${gains||'Досягнуто межі'}${goal?' · майстерність з '+goal:''}</small></div>
     <button class="sub" aria-label="Повернути очко — ${attr[i]}" onclick="adjustPoint(${i},-1)" ${added?'':'disabled'}>−</button>
     <button aria-label="Додати очко — ${attr[i]}" onclick="adjustPoint(${i},1)" ${left?'':'disabled'}>+</button>
     ${left>=10?`<button class="sub" style="font-size:14px;padding:0" aria-label="Додати 10 очок — ${attr[i]}" onclick="addTen(${i})">+10</button>`:''}
   </div>`
 }
 function metric(key,i){
   const before=format(key,current[key]),after=format(key,preview[key])
   return `<div class="row"><small>${metrics[i]}</small><span>${before}${before===after?'':' → <b>'+after+'</b>'}</span></div>`
 }
 const keys=Object.keys(current)
 openPanel('Варвар · рівень '+s.lv,`<section class="heroSheet">
   <small>${s.xp} / ${need()} XP · Перемог ${s.k} · Загибелей ${s.deaths}</small>
   <div class="pointHeader"><b>Вільні очки · ${left}</b><button class="sub" onclick="openCharacter()" ${changed?'':'disabled'}>Скинути зміни</button></div>
   <small>Під кожною характеристикою — ефект наступного очка. Темп атак, швидкість і вампіризм дають лише речі.</small>
   ${allocation.map(attribute).join('')}
   <h3>Бойові показники</h3>
   ${keys.map(metric).join('')}
   ${s.points?`<div class="pointActions">
     <div aria-live="polite">${keys.map((key,i)=>current[key]===preview[key]?'':metric(key,i)).join('')}</div>
     <small>Після підтвердження очки не можна повернути.</small>
     <div class="row"><button class="sub" onclick="hide()">Скасувати</button><button onclick="applyPoints()" ${changed?'':'disabled'}>Застосувати · ${s.points-left}</button></div>
   </div>`:'<p>Наступний рівень дасть 3 очки характеристик.</p>'}
 </section>`)
 $('panel').scrollTop=scroll
}
