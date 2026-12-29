const tiers=['Звичайна','Добротна','Рідкісна','Епічна','Комплектна','Унікальна']
// Values are written for item level 30. The fourth entry lists allowed slots:
// 0 weapon, 1 armour, 2 shield, 3 boots, 4 trinket, 5 helmet. Order is part of the save format: only append.
const prefix=[['Сталев','armor',9,[1,2,5]],['Морозн','atk',3,[0,4]],['Спритн','speed',20,[1,3]],['Гартован','hp',30,[1,2,4,5]],['Стрімк','haste',45,[0,3,4]]]
const suffix=[['сокола','crit',30,[0,4]],['припливу','regen',12,[1,2,5]],['тиші','pierce',30,[0,4]],['люті','power',22,[0,4,5]],['крові','leech',22,[0,2,4]],['тіні','evade',16,[1,3,5]]]
const relics=['Зуб Сивогрива','Кіраса першої варти','Брама зими','Слід хуртовини','Серце Тиші','Корона інею']
// boss: 0 — ordinary enemy, 1 — boss, 2 — Сивогрив with his own table.
function roll(boss,random=rand){
 if(s.k===1)return {j:0,n:8+[0,2,4][s.difficulty||0],...(s.difficulty?{level:s.lv,ilvl:s.lv+[0,3,7][s.difficulty]}:{}),q:1,pre:1,...(s.skills&&weaponType(s.eq)==='sword'?{weapon:'sword'}:{})}
 const tier=s.difficulty||0,ilvl=s.lv+challengeRules().levels
 // Odds adjustment preserves the low end of every loot table, including bosses.
 const sample=random(),boost=boss?1+.2*tier:challengeRules().quality
 const r=sample/(boost-(boost-1)*sample),j=Math.floor(random()*6)
 let q=boss===2?(r<.01?5:r<.06?4:r<.20?3:r<.55?2:r<.90?1:0):boss?(r<.12?5:r<.44?4:r<.67?3:2):r<.002?5:r<.017?4:r<.04?3:r<.15?2:r<.46?1:0
 const n=itemPower(ilvl)*rules.item.quality[q]*(1+rules.item.spread*(random()+random()-1))
 let o={j,q,...(tier?{ilvl}:{}),n:Math.max(1,Math.round(n)),level:s.lv,stat:[0,1,4,2,5,3][j],min:Math.max(0,q-2)}
 const pick=list=>{const fit=list.map((x,i)=>x[3].includes(j)?i:-1).filter(i=>i>=0);return fit[Math.floor(random()*fit.length)]}
 if(s.skills&&j===0&&q!==5&&random()<.5)o.weapon='sword'
 if(q===4&&crossing?.queue)o.set=Math.floor(random()*4)
 if(q&&q!==5)o.pre=pick(prefix)
 if(q>=2&&q!==5)o.post=pick(suffix)
 return o
}
function enemyReward(enemy){
 if(enemy.crowned)return {j:4,ilvl:s.lv+challengeRules().levels,n:Math.round(itemPower(s.lv+challengeRules().levels)*rules.item.quality[5]),q:5,storm:true,level:s.lv}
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
 {name:'Гнів Андилара',metal:0x93221e,edge:0xcc8851,gem:0x42cfa7,
  names:['Сікач Андилара','Багряний панцир','Щит кривавої клятви','Залізні пазурі','Серце горнила','Рогата личина Андилара','Клинок Андилара'],
  perks:[['atkPct',5,'+5% шкоди'],['power',18,'+18 до сили криту'],['leech',35,'+35 до вампіризму']]},
 {name:'Ікла Кригохребта',metal:0x32577c,edge:0x94b9d5,gem:0x7cc8de,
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
 openPanel('Спорядження','<small>'+s.gold+' '+coinArt()+'　·　'+collectionLabel(s.eq)+'</small><div class="grid">'+s.eq.map((o,i)=>tile(o,i,true)).join('')+'</div><b>Рюкзак · '+s.bag.length+'/36</b><p>'+['Усе','Доступне','Рідкісне +','Захищені'].map((t,i)=>'<button class="'+(filter===i?'':'sub')+'" onclick="bag('+i+')">'+t+'</button>').join('')+'</p><div class="grid">'+(list.map(({o,i})=>tile(o,i,false)).join('')||'<small>Немає речей</small>')+'</div>')
}

// UX-02. Sorted entries keep their original index for swapping and selling.
const inventoryView={list:false,worn:false,filter:0,scroll:0}
function inventoryRows(filter){
 return s.bag.map((o,i)=>({o,i}))
   .filter(({o})=>!filter||(filter===1?allows(o):filter===3?o.protected:o.q>=2))
   .sort((a,b)=>b.o.q-a.o.q||b.o.n-a.o.n)
}
function gearStatus(o){
 const left=100-(o.wear||0)
 return 'Рівень '+gearLevel(o)+' · Міцність '+left+'/100'
}
function gearSummary(o){
 return '<span class="gearStatus">'+gearStatus(o)+conditionBar(o,true)+'</span>'
}
function inventorySwitch(list){
 const mark=list?'<path d="M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z"/>':'<path d="M2 4h4v3H2zm6 0h14v3H8zM2 11h4v3H2zm6 0h14v3H8zM2 18h4v3H2zm6 0h14v3H8z"/>'
 return enamel('viewMark','<g fill="currentColor">'+mark+'</g>')+(list?'Сітка':'Список')
}
function openInventory(worn=false,filter=inventoryView.filter,restore=false){
 if(hero.dead)return
 Object.assign(inventoryView,{worn,filter})
 if(!restore)inventoryView.scroll=0
 const rows=worn?[]:inventoryRows(filter)
 const tabs=['Рюкзак '+s.bag.length+'/36','На герої '+s.eq.filter(Boolean).length+'/6']
 const choices=['Усе','Доступне','Рідкісне +','Захищені']
 function row({o,i}){
   const slot=slots[worn?i:o.j],tone=o?colors[o.q]:'#76909c'
   const name=o?title(o)+' +'+o.n:'Вільно'
   const note=o?(o.protected?'Під захистом · ':'')+tiers[o.q]+' · '+slot+(!allows(o)?' · Недоступно':''):slot
   return `<button class="gearRow" style="--quality:${tone}" ${o?'onclick="inspectGear('+i+')"':'disabled'}>
     ${gearArt(o,38,i)}<span><small>${note}</small><br>${name}${gearSummary(o)}</span>${o?'›':''}</button>`
 }
 function cell({o,i}){
   const label=(o.protected?'Під захистом · ':'')+tiers[o.q]+' · '+title(o)+' +'+o.n+' · '+gearStatus(o)
   return `<button aria-label="${label}" title="${label}" style="--quality:${colors[o.q]}" onclick="inspectGear(${i})">
    ${gearArt(o,32)}${conditionBar(o,true)}<small>+${o.n}</small></button>`
 }
 const grid=()=>'<div class="satchel">'+rows.map(cell).join('')+'<div aria-hidden="true"></div>'.repeat(filter?0:Math.max(0,36-s.bag.length))+'</div>'
 const nav=tabs.map((t,i)=>`<button aria-pressed="${Boolean(i)===worn}" onclick="openInventory(${Boolean(i)})">${t}</button>`).join('')
 const filters=choices.map((t,i)=>`<button aria-pressed="${filter===i}" onclick="openInventory(false,${i})">${t}</button>`).join('')
 const empty=filter===3?'Захищених речей у рюкзаку немає. Відкрий річ і натисни «Захистити».':s.bag.length?'За цим фільтром речей немає.':'Рюкзак порожній. Після бою відкрий «Здобич», щоб забрати речі.'
 openPanel('Спорядження',`<div class="gear">
   <div class="row"><small>${coinArt()}Золото · ${s.gold}</small>${setsLink()}</div>
   <div class="gearTabs">${nav}</div>
   ${worn?'':'<div class="gearFilters">'+filters+'</div>'}
   ${worn?equipmentBoard():`
   <div class="row"><small>${filter?'Знайдено '+rows.length+' із '+s.bag.length:'Вільно '+(36-s.bag.length)+' з 36'}</small><button class="switchView" onclick="inventoryView.list=!inventoryView.list;openInventory()">${inventorySwitch(inventoryView.list)}</button></div>
   ${rows.length?'':'<p class="bagEmpty">'+empty+'</p>'}
   ${inventoryView.list?rows.map(row).join(''):grid()}`}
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
     ${gearArt(o,36,j)}${o?conditionBar(o,true):''}<span>${slots[j]}</span><small>${o?'+'+o.n:'Вільно'}</small>${count?'<sup>'+count+'</sup>':''}
   </button>`
 }
 function card(o,i,equipped){
   return `<button class="gearRow" style="--quality:${colors[o.q]}" onclick="inspectGear(${i},${equipped})">
     ${gearArt(o,38)}<span><small>${equipped?'Споряджено':allows(o)?'Можна спорядити':'Не виконано вимоги'} · ${tiers[o.q]}</small><br>${title(o)} +${o.n}${gearSummary(o)}</span>›</button>`
 }
 return `<div class="loadout">
   <div>${slot(5)}${slot(0)}${slot(4)}</div>
   ${armoredPortrait()}
   <div>${slot(1)}${slot(2)}${slot(3)}</div>
 </div>
 <div class="row"><b>${slots[chosenSlot]}</b><small>У рюкзаку · ${choices.length}</small></div>
 ${worn?card(worn,chosenSlot,true):'<small>Комірка вільна</small>'}
 ${choices.map(({o,i})=>card(o,i,false)).join('')||'<p>У рюкзаку немає речей для цієї комірки.</p>'}`
}
function chooseSlot(j){
 inventoryView.scroll=$('panel').scrollTop
 chosenSlot=j
 openInventory(true,inventoryView.filter,true)
}

function collectionArt(o,size,cell){
 return `<span aria-hidden="true" class="gearArt art${cell} painted${o.protected?' kept':''}" style="--size:${size}px;--rim:${colors[o.q]};background-position:${100*cell/6}% ${50*(o.set-1)}%"></span>`
}
function armoredPortrait(){
 const id=family(s.eq[1])
 return `<div class="heroArt${id>0&&pieces(s.eq,id)===6?' dressed suit'+id:''}" aria-hidden="true"></div>`
}
function equippedSets(){
 return collections.map((_,i)=>i).filter(i=>pieces(s.eq,i))
}
function setEmblem(id){
 return gearArt({q:4,j:5,set:id},34)
}
function setsLink(){
 const ids=equippedSets()
 if(!ids.length)return ''
 return `<button class="setLink" onclick="inventoryView.scroll=$('panel').scrollTop;showSets(${ids[0]},true)">${setEmblem(ids[0])}${ids.length===1?collectionLabel(s.eq):'Комплекти · '+ids.length} ›</button>`
}
let badgeKey=-1
function syncSets(){
 let key=crossing.compact?1:0
 if(key)for(const o of s.eq)key=key*5+family(o)+1
 if(badgeKey===key)return
 badgeKey=key
 const badge=$('setBadge'),ids=equippedSets()
 badge.hidden=!crossing.compact||!ids.length
 if(!badge.hidden){
   badge.innerHTML=setEmblem(ids[0])+'<b>'+(ids.length>1?'×'+ids.length:pieces(s.eq,ids[0])+'/6')+'</b>'
   badge.title=collectionLabel(s.eq)
 }
}
function showSets(id=equippedSets()[0],back=false){
 const ids=equippedSets()
 if(!ids.includes(id))return
 const set=collections[id],count=pieces(s.eq,id)
 const tabs=ids.length>1?ids.map(i=>`<button aria-label="${collections[i].name}" aria-pressed="${i===id}" onclick="showSets(${i},${back})">${setEmblem(i)} ${pieces(s.eq,i)}/6</button>`).join(''):''
 const list=slots.map((slot,j)=>{
   const o=s.eq[j],on=family(o)===id
   const name=on?title(o):set.names?.[j]||names[j]
   const alt=!on&&j===0?' / '+(set.names?.[6]||'Меч ловця'):''
   return `<div class="setRow ${on?'on':''}">${gearArt(on?o:{j,q:4,set:id},36)}<span>${name}${alt}</span><b aria-label="${on?'Вдягнено':'Бракує'}">${on?'✓':'—'}</b></div>`
 }).join('')
 const perks=bonuses(id).map(([key, ,label],i)=>{
   const n=2*(i+1),on=count>=n
   return `<div class="setRow ${on?'on':''}"><b>${n}/6</b><span>${bonusArt(key)}${label}</span><small>${on?'Активно':'Ще '+(n-count)}</small></div>`
 }).join('')
 openPanel('Комплекти',`<section class="setBook"><nav>${tabs}</nav><h3>${set.name} · ${count}/6</h3>${list}<h3>Бонуси</h3>${perks}${back?'<button onclick="returnToGear()">‹ Спорядження</button>':''}</section>`)
}
