const tiers=['Звичайна','Добротна','Рідкісна','Епічна','Комплектна','Унікальна']
// Values are written for item level 30. The fourth entry lists allowed slots:
// 0 weapon, 1 armour, 2 shield, 3 boots, 4 trinket, 5 helmet. Order is part of the save format: only append.
const prefix=[['Сталев','armor',9,[1,2,5]],['Морозн','atk',3,[0,4]],['Спритн','speed',20,[1,3]],['Гартован','hp',30,[1,2,4,5]],['Стрімк','haste',45,[0,3,4]]]
const suffix=[['сокола','crit',30,[0,4]],['припливу','regen',12,[1,2,5]],['тиші','pierce',30,[0,4]],['люті','power',22,[0,4,5]],['крові','leech',22,[0,2,4]],['тіні','evade',16,[1,3,5]]]
const relics=['Зуб Сивогрива','Кіраса першої варти','Брама зими','Слід хуртовини','Серце Тиші','Корона інею']
// boss: 0 — ordinary enemy, 1 — boss, 2 — Сивогрив with his own table.
function roll(boss,random=rand){
 if(s.k===1)return {j:0,n:8,q:1,pre:1,...(s.skills&&weaponType(s.eq)==='sword'?{weapon:'sword'}:{})}
 const r=random(),j=Math.floor(random()*6)
 let q=boss===2?(r<.01?5:r<.06?4:r<.20?3:r<.55?2:r<.90?1:0):boss?(r<.12?5:r<.44?4:r<.67?3:2):r<.002?5:r<.017?4:r<.04?3:r<.15?2:r<.46?1:0
 const n=itemPower(s.lv)*rules.item.quality[q]*(1+rules.item.spread*(random()+random()-1))
 let o={j,q,n:Math.max(1,Math.round(n)),level:s.lv,stat:[0,1,4,2,5,3][j],min:Math.max(0,q-2)}
 const pick=list=>{const fit=list.map((x,i)=>x[3].includes(j)?i:-1).filter(i=>i>=0);return fit[Math.floor(random()*fit.length)]}
 if(s.skills&&j===0&&q!==5&&random()<.5)o.weapon='sword'
 if(q===4&&crossing?.queue)o.set=Math.floor(random()*4)
 if(q&&q!==5)o.pre=pick(prefix)
 if(q>=2&&q!==5)o.post=pick(suffix)
 return o
}
function enemyReward(enemy){
 if(enemy.crowned)return {j:4,n:Math.round(itemPower(s.lv)*rules.item.quality[5]),q:5,storm:true,level:s.lv}
 return roll(enemy.loot??(enemy.leader?2:enemy.i))
}
function title(o){
 if(family(o)>0)return collections[o.set].names[o.weapon==='sword'?6:o.j]
 if(o.storm)return 'Око завірюхи'
 if(o.q===5)return relics[o.j]
 let base=o.weapon==='sword'?'Меч ловця':names[o.j]
 if(o.pre!=null)base=prefix[o.pre][0]+(o.weapon==='sword'?'ий':['а','а','ий','і','е','ий'][o.j])+' '+base.toLowerCase()
 if(o.post!=null)base+=' '+suffix[o.post][0]
 return base
}
function allows(o){return o&&s.lv>=(o.level||1)&&(!o.min||s.a[o.stat]>=o.min)}
function mods(o){
 if(o.storm)return heard(o,[['Подих зими','regen',18],['Попутний вітер','speed',40]])
 let list=[]
 if(o.pre!=null)list.push(prefix[o.pre])
 if(o.post!=null)list.push(suffix[o.post])
 if(o.q===5)list.push([['Жага','leech',45],['Міць','hp',60],['Заслін','block',45],['Ривок','speed',45],['Зоря','crit',60],['Пробій','pierce',60]][o.j])
 return heard(o,list)
}
// A muted affix is left out: that is how a card finds what the affix is worth.
function heard(o,list){return list.filter((_,i)=>i!==o.mute)}
const collections=[
 {name:'Варта перевалу'},
 {name:'Гнів Андилара',metal:0xb92720,edge:0xffad68,gem:0x42cfa7,
  names:['Сікач Андилара','Багряний панцир','Щит кривавої клятви','Залізні пазурі','Серце горнила','Рогата личина Андилара','Клинок Андилара'],
  perks:[['atkPct',5,'+5% шкоди'],['power',18,'+18 до сили криту'],['leech',35,'+35 до вампіризму']]},
 {name:'Ікла Кригохребта',metal:0x32577c,edge:0xb4ebff,gem:0x57eaff,
  names:['Льодоруб велета','Панцир мерзлоти','Крижаний бастіон','Крок льодовика','Осколок полюса','Вінець Кригохребта','Лезо мерзлоти'],
  perks:[['hpPct',6,'+6% здоров’я'],['block',25,'+25 до блокування'],['regen',40,'+40 до відновлення']]},
 {name:'Чорне крило',metal:0x29243c,edge:0xcb8651,gem:0xe591e4,
  names:['Дзьоб крука','Оперення ночі','Заслін ворона','Тиха хода','Вороняче око','Крилата маска','Перо ночі'],
  perks:[['speed',18,'+18 до швидкості'],['crit',24,'+24 до шансу криту'],['haste',38,'+38 до темпу атак']]}
]
function family(o){return o?.q===4?(o.set??0):-1}
function pieces(eq,id=0){return eq.filter(o=>family(o)===id).length}
function bonuses(id){
 return collections[id].perks||[['hpPct',rules.set.hpPct,'+'+rules.set.hpPct+'% здоров’я'],['atkPct',rules.set.atkPct,'+'+rules.set.atkPct+'% шкоди'],['haste',rules.set.haste,'швидші удари']]
}
function collectionLabel(eq){
 return collections.map((set,id)=>pieces(eq,id)?set.name+' · '+pieces(eq,id)+'/6':'').filter(Boolean).join(' · ')||'Комплекти · 0/6'
}

// What one affix gives this hero right now: with the item worn, against the same item without the affix.
function worth(o,key,plain){
 const k={haste:'rate',evade:'dodge'}[key]||key,worn=s.eq.slice(),bare=s.eq.slice()
 worn[o.j]=o;bare[o.j]=plain
 const gain=calc(worn)[k]-calc(bare)[k]
 return {k,text:'+'+String(Number(gain.toFixed(gain<1?2:1))).replace('.',',')}
}
function affixEffect(o,index){
 const {k,text}=worth(o,mods(o)[index][1],{...o,mute:index})
 return labels[Object.keys(calc()).indexOf(k)]+' '+text
}
function details(o){
 let lines=mods(o).map((_,i)=>affixEffect(o,i))
 if(o.q===4)lines.push(collections[family(o)].name+' · '+pieces(s.eq,family(o))+'/6<br>'+bonuses(family(o)).map((b,i)=>(i+1)*2+'/6 '+b[2]).join(' · '))
 return '<div class="props">'+lines.join('<br>')+'</div><small style="color:'+(allows(o)?'#9cddba':'#ffa08a')+'">Потрібен рівень '+(o.level||1)+(o.min?' · '+attr[o.stat]+' ≥ '+o.min:'')+'</small>'
}
function bag(filter=0){
 if(crossing?.queue)return openInventory(false,filter)
 if(hero.dead)return
 function tile(o,i,worn){
 let color=o?colors[o.q]:'#718b9b'
 return '<button class="tile" style="color:'+color+'" '+(o?'onclick="item('+i+','+worn+')"':'disabled')+'>'+gearArt(o,32,i)+'<small>'+(o?tiers[o.q]+(!allows(o)?' · 🔒':''):slots[i])+'</small><br>'+(o?title(o)+' +'+o.n:'Вільно')+'</button>'
 }
 let list=inventoryRows(filter)
 openPanel('Спорядження','<small>'+s.gold+' ◈　·　'+collectionLabel(s.eq)+'</small><div class="grid">'+s.eq.map((o,i)=>tile(o,i,true)).join('')+'</div><b>Рюкзак · '+s.bag.length+'/12</b><p>'+['Усе','Доступне','Рідкісне +','Захищені'].map((t,i)=>'<button class="'+(filter===i?'':'sub')+'" onclick="bag('+i+')">'+t+'</button>').join('')+'</p><div class="grid">'+(list.map(({o,i})=>tile(o,i,false)).join('')||'<small>Немає речей</small>')+'</div>')
}

// UX-02. Sorted entries keep their original index for swapping and selling.
const inventoryView={list:false,worn:false,filter:0,scroll:0}
function inventoryRows(filter){
 return s.bag.map((o,i)=>({o,i}))
   .filter(({o})=>!filter||(filter===1?allows(o):filter===3?o.protected:o.q>=2))
   .sort((a,b)=>b.o.q-a.o.q||b.o.n-a.o.n)
}
function openInventory(worn=false,filter=inventoryView.filter,restore=false){
 if(hero.dead)return
 Object.assign(inventoryView,{worn,filter})
 const rows=worn?[]:inventoryRows(filter)
 const tabs=['Рюкзак '+s.bag.length+'/12','На герої '+s.eq.filter(Boolean).length+'/6']
 const choices=['Усе','Доступне','Рідкісне +','Захищені']
 function row({o,i}){
   const slot=slots[worn?i:o.j],tone=o?colors[o.q]:'#76909c'
   const name=o?title(o)+' +'+o.n:'Вільно'
   const note=o?(o.protected?'Під захистом · ':'')+tiers[o.q]+' · '+slot+(!allows(o)?' · Недоступно':''):slot
   return `<button class="gearRow" style="--quality:${tone}" ${o?'onclick="inspectGear('+i+')"':'disabled'}>
     ${gearArt(o,38,i)}<span><small>${note}</small><br>${name}</span>${o?'›':''}</button>`
 }
 function cell({o,i}){
   const label=(o.protected?'Під захистом · ':'')+tiers[o.q]+' · '+title(o)+' +'+o.n
   return `<button aria-label="${label}" title="${label}" style="--quality:${colors[o.q]}" onclick="inspectGear(${i})">
    ${gearArt(o,32)}<small>+${o.n}</small></button>`
 }
 const grid=()=>'<div class="satchel">'+rows.map(cell).join('')+'<div aria-hidden="true"></div>'.repeat(Math.max(0,12-rows.length))+'</div>'
 const nav=tabs.map((t,i)=>`<button aria-pressed="${Boolean(i)===worn}" onclick="openInventory(${Boolean(i)})">${t}</button>`).join('')
 const filters=choices.map((t,i)=>`<button aria-pressed="${filter===i}" onclick="openInventory(false,${i})">${t}</button>`).join('')
 const empty=filter===3?'Захищених речей у рюкзаку немає. Відкрий річ і натисни «Захистити».':s.bag.length?'За цим фільтром речей немає.':'Рюкзак порожній. Після бою відкрий «Здобич», щоб забрати речі.'
 openPanel('Спорядження',`<div class="gear">
   <div class="row"><small>Золото · ${s.gold}</small><small>${collectionLabel(s.eq)}</small></div>
   <div class="gearTabs">${nav}</div>
   ${worn?'':'<div class="gearFilters">'+filters+'</div>'}
   ${worn?equipmentBoard():`
   <div class="row"><small>${rows.length} з 12 · за якістю</small><button class="switchView" onclick="inventoryView.list=!inventoryView.list;openInventory()">${inventoryView.list?'Сітка':'Список'}</button></div>
   ${inventoryView.list?rows.map(row).join(''):grid()}
   ${rows.length?'':'<p>'+empty+'</p>'}`}
   ${pendingDrops.length?'<button class="sub" onclick="reviewDrops()">Здобич · '+pendingDrops.length+'</button>':''}
 </div>`)
 if(restore)$('panel').scrollTop=inventoryView.scroll
}
function inspectGear(index,worn=inventoryView.worn){
 inventoryView.scroll=$('panel').scrollTop
 item(index,worn)
}
function returnToGear(){
 if(crossing?.queue)openInventory(inventoryView.worn,inventoryView.filter,true)
 else bag()
}

// UX-04. Slot ids are the original equipment indices, not display positions.
let chosenSlot=0
function equipmentBoard(){
 const worn=s.eq[chosenSlot]
 const choices=inventoryRows(0).filter(({o})=>o.j===chosenSlot)
 function slot(j){
   const o=s.eq[j]
   const count=s.bag.filter(it=>it.j===j).length
   return `<button class="socket" aria-pressed="${chosenSlot===j}" style="--ink:${o?colors[o.q]:'#95adb5'}" onclick="chooseSlot(${j})">
     ${gearArt(o,36,j)}<span>${slots[j]}</span><small>${o?'+'+o.n:'Вільно'}</small>${count?'<sup>'+count+'</sup>':''}
   </button>`
 }
 function card(o,i,equipped){
   return `<button class="gearRow" style="--quality:${colors[o.q]}" onclick="inspectGear(${i},${equipped})">
     ${gearArt(o,38)}<span><small>${equipped?'Споряджено':allows(o)?'Можна спорядити':'Не виконано вимоги'} · ${tiers[o.q]}</small><br>${title(o)} +${o.n}</span>›</button>`
 }
 return `<div class="loadout">
   <div>${slot(5)}${slot(0)}${slot(4)}</div>
   <div class="heroArt" aria-hidden="true"></div>
   <div>${slot(1)}${slot(2)}${slot(3)}</div>
 </div>
 <div class="row"><b>${slots[chosenSlot]}</b><small>У рюкзаку · ${choices.length}</small></div>
 ${worn?card(worn,chosenSlot,true):'<small>Комірка вільна</small>'}
 ${choices.map(({o,i})=>card(o,i,false)).join('')||'<p>У рюкзаку немає речей для цієї комірки.</p>'}`
}
function chooseSlot(j){
 chosenSlot=j
 openInventory(true,inventoryView.filter,true)
}

// Silhouettes follow the slot order, with a separate blade for swords.
function collectionArt(o,size,cell){
 const set=collections[o.set],hex=n=>'#'+n.toString(16).padStart(6,'0')
 const shapes=[
 'M9 54L37 8L42 11L14 58Z M21 8L49 24L57 21Q58 36 40 42L39 29L17 16Z',
 'M9 18L21 10Q32 25 43 10L55 18L49 32L47 52L32 59L17 52L15 32Z',
 'M8 16L32 6L56 16L52 40L32 60L12 40Z',
 'M16 10L44 14L40 39L55 48L55 55H13L18 37Z',
 'M32 5L53 26L45 48L32 59L19 48L11 26Z',
 'M12 32Q12 10 32 10Q52 10 52 32L48 51L36 58L36 39L47 33L32 35L17 33L28 39L28 58L16 51Z',
 'M6 54L20 40L12 30L17 28L24 33L46 8L59 5L56 18L31 40L36 48L34 52L24 45L11 59Z'
 ]
 const crest=['','M24 24Q7 24 3 6Q14 16 24 15Z M40 24Q57 24 61 6Q50 16 40 15Z','M16 25L12 8L26 18L32 2L38 18L52 8L48 25Z','M24 27L7 18L15 18L3 5L25 15Z M40 27L57 18L49 18L61 5L39 15Z'][o.set]
 return `<span aria-hidden="true" class="gearArt art${cell}${o.protected?' kept':''}" style="--size:${size}px;--rim:${colors[o.q]};background-image:none"><svg width="100%" height="100%" viewBox="0 0 64 64" stroke-linejoin="round"><path d="${shapes[cell]}" fill="${hex(set.metal)}" stroke="${hex(set.edge)}" stroke-width="2.5"/><path d="${cell===5||cell===2||cell===1?crest:''}" fill="${hex(set.edge)}" stroke="#231a19"/><path d="M32 18L39 26L32 34L25 26Z" fill="${hex(set.gem)}" stroke="#16141d" stroke-width="2"/></svg></span>`
}
