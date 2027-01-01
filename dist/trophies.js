// The atlas has two portrait cells and six separate item cells.
const trophyCells={silver:[0,0],silverfang:[1,0],silverhide:[2,0],silverstep:[3,0],
 bell:[0,1],lastpeal:[1,1],bellseal:[2,1],bellvow:[3,1]}
function trophyArt(id,size,locked=false){
 const [x,y]=trophyCells[id]
 return `<i aria-hidden="true" class="trophyArt${locked?' protectedRelic':''}" style="--size:${size}px;background-position:${x*100/3}% ${y*100}%"></i>`
}
const trophyNotes={
 silverfang:'Вампіризм 8–15%. Загальна межа — 20%.',
 silverhide:'На 20% менше шкоди від звірів.',
 silverstep:'Після перемоги швидкість зростає на 30% на 4 с.',
 lastpeal:'15% шансу оглушити на 1,2 с. На босів діє вдвічі коротше.',
 bellseal:'Бойова втома й перезарядка зілля коротші на 30%.',
 bellvow:'Коли здоров’я нижче 35%, шкода зменшується на 30%.'
}
const relicStories={
 silverfang:'На срібній оправі вирізано ведмедя. Його паща змикається щоразу, коли ікло торкається крові.',
 silverhide:'Чотири борозни на спині зашито мідним дротом. П’ятого удару звір завдати не встиг.',
 silverstep:'Мисливці впізнавали ці чоботи за слідом. За останнім слідом завжди починався довгий стрибок.',
 lastpeal:'Коваль вплавив у лезо уламок дзвона. Після удару ще мить чути низький гул.',
 bellseal:'Під бронзовим склепінням застиг язичок. Навіть під час бігу він не видає ані звуку.',
 bellvow:'На внутрішньому боці заборола видряпано три слова. «Я триматиму прохід».'
}
function trophyRow(t){
 if(!t.found)return `<li class="unknown">${trophyArt(t.id,56)}<div><small>${t.slotName} · Ще не знайдено</small><strong>Невідома реліквія</strong></div></li>`
 const places=[['На герої',s.eq],['У рюкзаку',s.bag],['У скрині',s.storage],['У здобичі',pendingDrops]]
  .filter(([,list])=>list?.some(o=>o?.relic===t.id)).map(([label])=>label)
 const trait=t.traits[0]
 return `<li class="known"><details name="relicStudy"><summary>${trophyArt(t.id,64)}
 <span><small>${t.slotName} · ${t.owned?'У тебе':'Знайдено раніше'}</small>
 <strong>${t.name}</strong><span class="relicEffect">${bonusArt(trait.stat)}${trophyNotes[t.id]}</span>
 <span class="studyLink">Оглянути</span></span></summary>
 <div class="study">${trophyArt(t.id,156)}
 <p>${relicStories[t.id]}</p>${places.length?'<b>'+places.join(' · ')+'</b>':''}
 </div></details></li>`
}
function trophyBook(id='silver'){
 const b=hunting.getBoss(id),sec=Math.ceil(b.respawn.left)
 const timer=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
 const status={story:'Спершу здолай супротивника за сюжетом.',waiting:'До повернення · '+timer+' активної гри',near:'Вийди з підземелля й відійди від місця полювання.',alive:'Знову на своїх землях'}[b.state]
 const story=id==='silver'?'На дверях комори лишилися чотири борозни. У снігу за порогом — слід ведмедя завширшки з миску.':'Від дзвона в каплиці лишилася сама клямка. Та коли вітер стихає, у долині знову чутно передзвін.'
 const rows=b.things.map(trophyRow).join('')
 openPanel('Книга трофеїв',`<article class="trophyBook" data-boss="${id}">
 <div class="pages">${hunting.getBosses().map(v=>`<button aria-pressed="${v.id===id}" onclick="trophyBook('${v.id}')">${v.name} · ${v.found}/3</button>`).join('')}</div>
 <div class="quarry">${trophyArt(id,104)}<div><small>${b.land.name}</small><h3>${b.name}</h3>Рівень ${b.level}<br>Перемоги · ${b.wins}</div></div>
 <p>${story}</p><aside>${status}<br>Шанс реліквії · ${Number((100*b.chance).toFixed(1)).toLocaleString('uk-UA')}%</aside>
 <div class="relicCount">Реліквії · ${b.found}/${b.total}<span>${b.things.map(t=>'<i class="'+(t.found?'inked':'')+'"></i>').join('')}</span></div><ul>${rows}</ul>${westernLand?'<button class="sub" onclick="fieldJournal(true)">До журналу</button>':''}</article>`)
}
Object.assign(bonusMarks,{
 beast:['#d4aa73','M3 15Q12 3 21 15Q24 23 12 20Q0 23 3 15M3 10L1 3L6 7ZM10 7L9 1L13 6ZM17 8L22 2L21 10Z','M7 15L11 12'],
 surge:['#81dccb','M1 4L14 8L10 1L23 10L9 23L13 14L1 19L8 11Z','M9 10H19'],
 stun:['#e9be59','M12 0L15 8L24 5L18 13L23 20L14 17L9 24L8 16L0 15L6 10L2 3L10 7Z','M10 9L13 8'],
 lasting:['#9bc5ef','M4 1H20V6L14 12L20 18V23H4V18L10 12L4 6Z','M8 5H16M9 19H15'],
 vow:['#ef8474','M2 3L12 1L22 3V14L12 23L2 14Z','M6 9L10 14L18 6']
})
const huntMessages=[]
hunting.on('bossReady',e=>huntMessages.push(e.boss==='silver'?'Глухий бір · Сиволап повернувся':'У долині знову чути Дзвонаря'))
hunting.on('exclusiveFound',e=>huntMessages.push((e.fresh?'Новий трофей · ':'Реліквія · ')+e.name))
function drawHuntSigns(){
 if(!crossing?.combat)return
 c.save()
 for(const u of mobs){
   if(!u.stun||u.stun<=0||u.dead)continue
   if(Math.abs(u.x-cx)>W/Z/2+40||Math.abs(u.y-cam)>H/Z*.55+100)continue
   const top=u.y-(u.kind==='bear'||u.raiser||u.i?59:u.kind==='goblin'?33:46)
   c.beginPath();c.ellipse(u.x,top,14,5,0,0,Math.PI*2)
   c.lineWidth=3;c.strokeStyle='#41241abb';c.stroke()
   c.lineWidth=1.4;c.strokeStyle='#ffdb78';c.stroke()
   for(let j=0;j<3;j++){
     const a=j*2.094+(stillAir?0:time*5)
     label('✦',u.x+Math.cos(a)*13,top+Math.sin(a)*5,12,'#ffd275')
   }
 }
 if(wardFlash&&time-wardFlash.t<.32&&!hero.dead){
   c.save();c.strokeStyle=wardFlash.color;c.lineWidth=2
   c.globalAlpha=1-(time-wardFlash.t)/.32
   c.beginPath();c.ellipse(hero.x,hero.y-21,22,26,0,0,Math.PI*2);c.stroke();c.restore()
 }
 if(surgeLeft>0)label('↑ '+Math.ceil(surgeLeft)+' с',hero.x+29,hero.y-12,12,'#91ead9')
 c.restore()
}
let wardFlash=null
function markWard(foe,hp){
 const a=calc()
 if(a.raw.vow&&hp<a.hp*specialRules.vowAt)wardFlash={t:time,color:'#eab36c'}
 else if(a.raw.beast&&beasts.has(foeKeys[foe.name]))wardFlash={t:time,color:'#b6e1ed'}
}
