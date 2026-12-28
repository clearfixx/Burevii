// UX-03. Preview with equipped gear and existing caps. Never mutate s.a on edit.
let allocation=null
function remainingPoints(){
 return s.points-allocation.reduce((sum,value,i)=>sum+value-s.a[i],0)
}
function openCharacter(){
 if(hero.dead)return
 pendingTraining=null
 allocation=s.a.slice()
 renderCharacter(0)
}
function adjustPoint(i,delta){
 if(!allocation||!Number.isInteger(i)||i<0||i>=allocation.length)return
 if(delta===1?remainingPoints()<=0:delta!==-1||allocation[i]<=s.a[i])return
 allocation[i]+=delta
 renderCharacter($('panel').scrollTop)
}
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
 const metrics=['Здоров’я','Шкода','Пробиття','Броня','Атак/с','Швидкість','Крит','Сила криту','Блок','Відновлення/с','Вампіризм']
 function format(key,n){
   return String(Number(n.toFixed(2))).replace('.',',')+(['crit','power','block','leech'].includes(key)?'%':'')
 }
 function attribute(value,i){
   const next=allocation.slice()
   next[i]++
   const projected=calc(s.eq,next)
   const gains=Object.keys(preview).map((key,k)=>{
     const delta=projected[key]-preview[key]
     return delta>0?metrics[k]+' +'+format(key,delta):''
   }).filter(Boolean).join(' · ')
   const added=value-s.a[i]
   return `<div class="attribute">
     <div><strong>${attr[i]}</strong> <b>${value}</b>${added?' <span>+'+added+'</span>':''}
     <small>${gains||'Досягнуто межі'}</small></div>
     <button class="sub" aria-label="Повернути очко — ${attr[i]}" onclick="adjustPoint(${i},-1)" ${added?'':'disabled'}>−</button>
     <button aria-label="Додати очко — ${attr[i]}" onclick="adjustPoint(${i},1)" ${left?'':'disabled'}>+</button>
   </div>`
 }
 function metric(key,i){
   const before=format(key,current[key]),after=format(key,preview[key])
   return `<div class="row"><small>${metrics[i]}</small><span>${before}${before===after?'':' → <b>'+after+'</b>'}</span></div>`
 }
 const keys=Object.keys(current)
 openPanel('Варвар · рівень '+s.lv,`<section class="heroSheet">
   ${sheetTabs(0)}
   <small>${s.xp} / ${need()} XP · Перемог ${s.k} · Загибелей ${s.deaths}</small>
   <div class="pointHeader"><b>Вільні очки · ${left}</b><button class="sub" onclick="openCharacter()" ${changed?'':'disabled'}>Скинути зміни</button></div>
   <small>Під кожною характеристикою — ефект наступного очка.</small>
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

// The level grants choices separately from training points.
const choiceLevels=[1,3,6]
const training={
 axe:['Сокири','+3 до шкоди сокирою'],
 sword:['Мечі','+2 до шкоди мечем і +0,04 атаки/с'],
 parry:['Парирування','+2% до блоку (межа 60%)'],
 stamina:['Витривалість','+16 до максимального здоров’я'],
 recovery:['Відновлення','+0,4 здоров’я за секунду']
}
function choices(){return choiceLevels.filter(level=>s.lv>=level).length-Object.keys(s.skills).length}
function practice(){return s.lv-1-Object.values(s.skills).reduce((n,rank)=>n+rank-1,0)}
function weaponType(eq){
 return eq[0]?(eq[0].weapon||'axe'):(s.starter||'axe')
}
function trained(v,eq){
 if(!s.skills)return v
 const k=s.skills,rank=k[weaponType(eq)]||0
 if(weaponType(eq)==='sword'){v.atk+=rank*2;v.rate+=rank*.04}
 else v.atk+=rank*3
 v.block=Math.min(60,v.block+2*(k.parry||0))
 v.hp+=16*(k.stamina||0)
 v.regen+=.4*(k.recovery||0)
 return v
}
function sheetTabs(active){
 return '<div class="sheetTabs">'+['Характеристики','Навички','Бойові мистецтва'].map((name,i)=>
  '<button class="sub" '+(i===active?'aria-current="page" ':'')+'onclick="sheetPage('+i+')">'+name+(i===1&&choices()>0?' · '+choices():'')+'</button>').join('')+'</div>'
}
let pendingTraining=null
function sheetPage(i){
 if(!allocation||!modal)return
 pendingTraining=null
 if(i===0)return renderCharacter(0)
 if(i===1)return skillSheet()
 openPanel('Варвар · рівень '+s.lv,'<section class="heroSheet">'+sheetTabs(2)+
 '<h3>Розкол · Q</h3><p>30 люті · 230% шкоди одній цілі.</p><h3>Вихор · R</h3><p>45 люті · 145% шкоди ворогам навколо.</p><small>Обери прийом під час бою. Він спрацює з наступним ударом. Влучання дає 15 люті, отримання шкоди — 5.</small></section>')
}
function skillSheet(catalog=false){
 if(!allocation||!modal)return
 pendingTraining=null
 const learned=Object.keys(s.skills)
 const active=weaponType(s.eq)
 const rows=catalog?Object.keys(training).filter(id=>!learned.includes(id)).map(id=>
  skillRow(id,'Обрати')).join(''):choiceLevels.map((lv,i)=>{
   if(learned[i])return skillRow(learned[i],practice()>0&&s.skills[learned[i]]<100?'+1':'')
   if(i===learned.length&&choices()>0)return '<div class="attribute"><b>Вільне місце</b><button class="sub" onclick="skillSheet(true)">Обрати</button></div>'
   return '<p><small>Місце '+(i+1)+(s.lv<lv?' · з рівня '+lv:' · доступне')+'</small></p>'
 }).join('')
 function skillRow(id,action){
   const [name,effect]=training[id],rank=s.skills[id]
   const inactive=(id==='axe'||id==='sword')&&active!==id
   return '<div class="attribute"><div><strong>'+name+(rank?' · '+rank:'')+'</strong><small>'+effect+(rank&&inactive?' · потрібна інша зброя':'')+'</small></div>'+
    (action?'<button onclick="askTraining(\''+id+'\')">'+action+'</button>':'')+'</div>'
 }
 openPanel('Варвар · рівень '+s.lv,'<section class="heroSheet skills">'+sheetTabs(1)+
 '<h3>'+(catalog?'Обери навичку':'Мої навички')+'</h3><p>Вибір · '+choices()+'　Розвиток · '+practice()+'</p>'+
 '<small>У руках — '+(active==='axe'?'сокира':'меч')+'. Бонус зброї діє лише для її типу.</small>'+rows+
 (catalog?'<button class="sub" onclick="skillSheet()">Назад</button>':'<small>Кожен новий рівень дає 1 очко розвитку. Бонуси вказані за один ранг.</small>')+'</section>')
}
function askTraining(id){
 if(!allocation||!modal||!Object.hasOwn(training,id))return
 const rank=s.skills[id]||0
 if(rank?practice()<1||rank>=100:choices()<1)return
 pendingTraining={id,rank}
 const starter=!rank&&!s.eq[0]&&(id==='axe'||id==='sword')&&!s.skills.axe&&!s.skills.sword
 openPanel(training[id][0]+' · '+(rank+1),'<p>'+training[id][1]+'</p>'+
 (starter&&id==='sword'?'<p>Варвар візьме тренувальний меч.</p>':'')+
 '<p>'+(rank?'Витратити 1 очко розвитку?':'Зайняти одне місце навички?')+' Повернути вибір не можна.</p><div class="row"><button class="sub" onclick="skillSheet()">Назад</button><button onclick="confirmTraining()">Підтвердити</button></div>',false)
}
function confirmTraining(){
 if(!pendingTraining||!allocation||!modal||hero.dead)return
 const {id,rank}=pendingTraining
 pendingTraining=null
 if((s.skills[id]||0)!==rank||(rank?practice()<1||rank>=100:choices()<1))return
 if(id==='sword'&&!s.skills.axe&&!s.eq[0])s.starter='sword'
 s.skills[id]=rank+1
 skillSheet()
}
