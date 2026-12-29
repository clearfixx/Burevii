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
function addTen(i){
 if(!allocation||!Number.isInteger(i)||i<0||i>=allocation.length||remainingPoints()<10)return
 allocation[i]+=10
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
function crest(i){
 const paths=['M3 19L9 6H16L13 11H10L9 16Q17 12 21 17L24 14L29 22Q13 32 3 23Z','M16 28L4 16C-3 4 12 0 16 10C20 0 35 4 28 16Z','M4 29L21 10M8 23Q5 6 28 3Q28 24 8 23Z M16 16H24','M2 16Q16-3 30 16Q16 35 2 16Z M21 16A5 5 0 1 1 11 16A5 5 0 1 1 21 16','M5 5H27V16L16 28L5 16Z M16 5V27','M16 2Q32 18 23 26Q13 33 7 24Q3 19 10 11L13 16Z']
 return '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 32 32"><path d="'+paths[i]+'" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>'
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
   return `<div class="attribute statLine${added?' edited':''}">
     <div>${crest(i)}<strong>${attr[i]}</strong> <b>${value}</b>${added?' <span>+'+added+'</span>':''}
     <small>${gains||'Зміна менша за 0,01'}${goal?' · поріг '+goal:''}</small></div>
     <button class="sub" aria-label="Повернути очко — ${attr[i]}" onclick="adjustPoint(${i},-1)" ${added?'':'disabled'}>−</button>
     <button aria-label="Додати очко — ${attr[i]}" onclick="adjustPoint(${i},1)" ${left?'':'disabled'}>+</button>
     ${left>=10?`<button class="sub" style="font-size:14px;padding:0" aria-label="Додати 10 очок — ${attr[i]}" onclick="addTen(${i})">+10</button>`:''}
   </div>`
 }
 function metric(key,i){
   const before=format(key,current[key]),after=format(key,preview[key])
   return `<div class="row metric"><small>${bonusArt(key)}${metrics[i]}</small><span>${before}${before===after?'':' → <b>'+after+'</b>'}</span></div>`
 }
 const keys=Object.keys(current)
 openPanel('Герой',`<section class="heroSheet">
   ${sheetTabs(0)}
   <div class="champion">
    ${armoredPortrait()}
    <div><h3>Варвар</h3><small>Рівень ${s.lv} · ${s.xp} / ${need()} XP</small>
    <i><em style="width:${100*s.xp/need()}%"></em></i>
    ${[0,1,3,5,6].map(i=>metric(keys[i],i)).join('')}
    </div>
   </div>
   <div class="pointHeader"><b>Вільні очки · ${left}</b><button class="sub" onclick="allocation=s.a.slice();renderCharacter($('panel').scrollTop)" ${changed?'':'disabled'}>Скинути зміни</button></div>
   <small>Під назвою вказано приріст за наступне очко.</small>
   ${allocation.map(attribute).join('')}
   <h3>Бойові показники</h3><small>Перемог ${s.k} · Загибелей ${s.deaths}</small>
   ${keys.map(metric).join('')}
   ${s.points?`<div class="pointActions">
     <div aria-live="polite">${keys.map((key,i)=>current[key]===preview[key]?'':metric(key,i)).join('')}</div>
     <small>Залишок · ${left} оч. Після підтвердження зміни незворотні.</small>
     <div class="row"><button class="sub" onclick="hide()">Скасувати</button><button onclick="applyPoints()" ${changed?'':'disabled'}>Застосувати · ${s.points-left}</button></div>
   </div>`:'<p>Наступний рівень дасть 3 очки характеристик.</p>'}
 </section>`)
 $('panel').scrollTop=scroll
}

// The level grants choices separately from training points.
const choiceLevels=[1,3,6]
const training={
 axe:['Сокири','Більше шкоди сокирою, до +40%'],
 sword:['Мечі','Більше шкоди мечем, до +30%, і шанс криту, до +12%'],
 parry:['Парирування','Частіше блокуєш, до +16%'],
 stamina:['Витривалість','Більше здоров’я, до +35%'],
 recovery:['Відновлення','Швидше відновлюєш здоров’я, до +1,5% за секунду']
}
function choices(){return choiceLevels.filter(level=>s.lv>=level).length-Object.keys(s.skills).length}
function practice(){return s.lv-1-Object.values(s.skills).reduce((n,rank)=>n+rank-1,0)}
function weaponType(eq){
 return eq[0]?(eq[0].weapon||'axe'):(s.starter||'axe')
}
// Skills multiply what attributes and gear already give, so a rank keeps its worth from level 1 to 60.
function trained(v,eq){
 if(!s.skills)return v
 const K=rules.skill,part=id=>share(s.skills[id]||0,K.half),blade=weaponType(eq)
 v.atk*=1+(blade==='sword'?K.sword:K.axe)*part(blade)/100
 if(blade==='sword')v.crit+=K.swordCrit*part('sword')
 v.block=Math.min(rules.block[0],v.block+K.parry*part('parry'))
 const grown=1+K.stamina*part('stamina')/100
 v.regen=v.regen*grown+v.hp*grown*K.recovery*part('recovery')/100
 v.raw.leechCap*=grown
 v.hp=Math.round(v.hp*grown)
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
 openPanel('Герой','<section class="heroSheet">'+sheetTabs(2)+
 '<h3>Розкол · Q</h3><p>30 люті · 230% шкоди одній цілі.</p><h3>Вихор · R</h3><p>45 люті · 145% шкоди ворогам навколо.</p><small>Обери прийом під час бою. Він спрацює з наступним ударом. Влучання дає 15 люті, отримання шкоди — 5.</small></section>')
}
function trainingMark(id){
 if(id==='axe')return enamel('axeMark','<path fill="#9a6036" stroke="#e5b878" d="M3 21L16 2l2 1L6 23z"/><path fill="#bdd0d5" stroke="#475968" d="M7 3L11 1Q17 8 23 8Q22 15 16 18L15 12Z"/><path fill="#fff0cd" d="M23 8Q21 14 16 18L16 16Q20 13 21 8Z"/>')
 return bonusArt(({sword:'atk',parry:'armor',stamina:'hp',recovery:'regen'})[id])
}
// Nominal skill bonuses before gear and global caps.
function rankBenefits(id,rank){
 const names={axe:'Шкода',sword:'Шкода',swordCrit:'Шанс криту',parry:'Блок',stamina:'Здоров’я',recovery:'Відновлення/с'}
 const amount=(key,n)=>Number((rules.skill[key]*share(n,rules.skill.half)).toFixed(3)).toLocaleString('uk-UA',{maximumFractionDigits:3})+'%'
 return (id==='sword'?[id,'swordCrit']:[id]).map(key=>
   '<small class="rankBenefit">'+names[key]+' +'+amount(key,rank)+(rank<100?' → <b>+'+amount(key,rank+1)+'</b>':'')+'</small>').join('')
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
   const [name]=training[id],rank=s.skills[id]
   const inactive=(id==='axe'||id==='sword')&&active!==id
   return '<div class="attribute trainingRow"><div><strong>'+trainingMark(id)+name+(rank?' · '+rank:'')+'</strong>'+
     rankBenefits(id,rank||0)+(inactive?'<small class="weaponHint">'+(id==='axe'?'Лише із сокирою':'Лише з мечем')+'</small>':'')+'</div>'+
    (action?'<button onclick="askTraining(\''+id+'\')">'+action+'</button>':'')+'</div>'
 }
 openPanel('Герой','<section class="heroSheet skills">'+sheetTabs(1)+
 '<h3>'+(catalog?'Обери навичку':'Мої навички')+'</h3><div class="trainingPool"><span>Вільні місця <b>'+choices()+'</b></span><span>Очки розвитку <b>'+practice()+'</b></span></div>'+
 '<small>У руках — '+(active==='axe'?'сокира':'меч')+'. Стрілка показує бонус наступного рангу до обмежень героя.</small>'+rows+
 (catalog?'<button class="sub" onclick="skillSheet()">Назад</button>':'<small>Кожен новий рівень дає 1 очко розвитку. Половину межі дає 40-й ранг, перші ранги найвагоміші.</small>')+'</section>')
}
function askTraining(id){
 if(!allocation||!modal||!Object.hasOwn(training,id))return
 const rank=s.skills[id]||0
 if(rank?practice()<1||rank>=100:choices()<1)return
 pendingTraining={id,rank}
 const starter=!rank&&!s.eq[0]&&(id==='axe'||id==='sword')&&!s.skills.axe&&!s.skills.sword
 openPanel(training[id][0]+' · '+(rank+1),'<p>'+trainingMark(id)+training[id][1]+'</p>'+rankBenefits(id,rank)+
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
