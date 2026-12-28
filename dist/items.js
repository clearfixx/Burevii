const tiers=['Звичайна','Добротна','Рідкісна','Епічна','Комплектна','Унікальна']
// Values are written for item level 30. The fourth entry lists allowed slots:
// 0 weapon, 1 armour, 2 shield, 3 boots, 4 trinket, 5 helmet. Order is part of the save format: only append.
const prefix=[['Сталев','armor',9,[1,2,5]],['Морозн','atk',3,[0,4]],['Спритн','speed',20,[1,3]],['Гартован','hp',30,[1,2,4,5]],['Стрімк','haste',45,[0,3,4]]]
const suffix=[['сокола','crit',30,[0,4]],['припливу','regen',12,[1,2,5]],['тиші','pierce',30,[0,4]],['люті','power',22,[0,4,5]],['крові','leech',22,[0,2,4]],['тіні','evade',16,[1,3,5]]]
const relics=['Зуб Сивогрива','Кіраса першої варти','Брама зими','Слід хуртовини','Серце Тиші','Корона інею']
// boss: 0 — ordinary enemy, 1 — boss, 2 — Сивогрив with his own table.
function roll(boss,random=rand){
 if(s.k===1)return {j:0,n:8,q:1,pre:1}
 const r=random(),j=Math.floor(random()*6)
 let q=boss===2?(r<.01?5:r<.06?4:r<.20?3:r<.55?2:r<.90?1:0):boss?(r<.12?5:r<.44?4:r<.67?3:2):r<.002?5:r<.017?4:r<.04?3:r<.15?2:r<.46?1:0
 const n=itemPower(s.lv)*rules.item.quality[q]*(1+rules.item.spread*(random()+random()-1))
 let o={j,q,n:Math.max(1,Math.round(n)),level:s.lv,stat:[0,1,4,2,5,3][j],min:Math.max(0,q-2)}
 const pick=list=>{const fit=list.map((x,i)=>x[3].includes(j)?i:-1).filter(i=>i>=0);return fit[Math.floor(random()*fit.length)]}
 if(q&&q!==5)o.pre=pick(prefix)
 if(q>=2&&q!==5)o.post=pick(suffix)
 return o
}
function title(o){
 if(o.q===5)return relics[o.j]
 let base=names[o.j]
 if(o.pre!=null)base=prefix[o.pre][0]+['а','а','ий','і','е','ий'][o.j]+' '+base.toLowerCase()
 if(o.post!=null)base+=' '+suffix[o.post][0]
 return base
}
function allows(o){return o&&s.lv>=(o.level||1)&&(!o.min||s.a[o.stat]>=o.min)}
function mods(o){
 let list=[]
 if(o.pre!=null)list.push(prefix[o.pre])
 if(o.post!=null)list.push(suffix[o.post])
 if(o.q===5)list.push([['Жага','leech',45],['Міць','hp',60],['Заслін','block',45],['Ривок','speed',45],['Зоря','crit',60],['Пробій','pierce',60]][o.j])
 return list
}
function pieces(eq){return eq.filter(o=>o?.q===4).length}
// What one affix gives this hero right now: with the item worn, against the same item without the affix.
function affixEffect(o,index){
 const shown={haste:'rate',evade:'dodge'},key=mods(o)[index][1],k=shown[key]||key
 const plain={...o},worn=s.eq.slice(),bare=s.eq.slice()
 const affixes=[o.pre!=null&&'pre',o.post!=null&&'post',o.q===5&&'q'].filter(Boolean)
 if(affixes[index]==='q')plain.q=3;else delete plain[affixes[index]]
 worn[o.j]=o;bare[o.j]=plain
 const gain=calc(worn)[k]-calc(bare)[k]
 return labels[Object.keys(calc()).indexOf(k)]+' +'+String(Number(gain.toFixed(gain<1?2:1))).replace('.',',')
}
function details(o){
 let lines=mods(o).map((_,i)=>affixEffect(o,i))
 if(o.q===4)lines.push('Варта перевалу · '+pieces(s.eq)+'/6<br>2 речі +8% здоров’я · 4 речі +8% шкоди · 6 речей пришвидшують атаку')
 return '<div class="props">'+lines.join('<br>')+'</div><small style="color:'+(allows(o)?'#9cddba':'#ffa08a')+'">Потрібен рівень '+(o.level||1)+(o.min?' · '+attr[o.stat]+' ≥ '+o.min:'')+'</small>'
}
function bag(filter=0){
 if(crossing?.queue)return openInventory(false,filter)
 if(hero.dead)return
 function tile(o,i,worn){
 let color=o?colors[o.q]:'#718b9b'
 return '<button class="tile" style="color:'+color+'" '+(o?'onclick="item('+i+','+worn+')"':'disabled')+'>'+icon(o?.j??i,24)+'<small>'+(o?tiers[o.q]+(!allows(o)?' · 🔒':''):slots[i])+'</small><br>'+(o?title(o)+' +'+o.n:'Вільно')+'</button>'
 }
 let list=inventoryRows(filter)
 openPanel('Спорядження','<small>'+s.gold+' ◈　·　Варта перевалу '+pieces(s.eq)+'/6</small><div class="grid">'+s.eq.map((o,i)=>tile(o,i,true)).join('')+'</div><b>Рюкзак · '+s.bag.length+'/12</b><p>'+['Усе','Доступне','Рідкісне +'].map((t,i)=>'<button class="'+(filter===i?'':'sub')+'" onclick="bag('+i+')">'+t+'</button>').join('')+'</p><div class="grid">'+(list.map(({o,i})=>tile(o,i,false)).join('')||'<small>Немає речей</small>')+'</div>')
}

// UX-02. Sorted entries keep their original index for swapping and selling.
const inventoryView={worn:false,filter:0,scroll:0}
function inventoryRows(filter){
 return s.bag.map((o,i)=>({o,i}))
   .filter(({o})=>!filter||(filter===1?allows(o):o.q>=2))
   .sort((a,b)=>b.o.q-a.o.q||b.o.n-a.o.n)
}
function openInventory(worn=false,filter=inventoryView.filter,restore=false){
 if(hero.dead)return
 Object.assign(inventoryView,{worn,filter})
 const rows=worn?s.eq.map((o,i)=>({o,i})):inventoryRows(filter)
 const tabs=['Рюкзак '+s.bag.length+'/12','Споряджено '+s.eq.filter(Boolean).length+'/6']
 const choices=['Усе','Доступне','Рідкісне +']
 function row({o,i}){
   const slot=slots[worn?i:o.j],tone=o?colors[o.q]:'#76909c'
   const name=o?title(o)+' +'+o.n:'Вільно'
   const note=o?tiers[o.q]+' · '+slot+(!allows(o)?' · Недоступно':''):slot
   return `<button class="gearRow" style="--quality:${tone}" ${o?'onclick="inspectGear('+i+')"':'disabled'}>
     ${icon(o?.j??i,30)}<span><small>${note}</small><br>${name}</span>${o?'›':''}</button>`
 }
 const nav=tabs.map((t,i)=>`<button aria-pressed="${Boolean(i)===worn}" onclick="openInventory(${Boolean(i)})">${t}</button>`).join('')
 const filters=choices.map((t,i)=>`<button aria-pressed="${filter===i}" onclick="openInventory(false,${i})">${t}</button>`).join('')
 const empty=s.bag.length?'За цим фільтром речей немає.':'Рюкзак порожній. Після бою відкрий «Здобич», щоб забрати речі.'
 openPanel('Спорядження',`<div class="gear">
   <div class="row"><small>Золото · ${s.gold}</small><small>Варта перевалу · ${pieces(s.eq)}/6</small></div>
   <div class="gearTabs">${nav}</div>
   ${worn?'':'<div class="gearFilters">'+filters+'</div>'}
   ${rows.map(row).join('')||'<p>'+empty+'</p>'}
   ${pendingDrops.length?'<button class="sub" onclick="reviewDrops()">Здобич · '+pendingDrops.length+'</button>':''}
 </div>`)
 if(restore)$('panel').scrollTop=inventoryView.scroll
}
function inspectGear(index){
 inventoryView.scroll=$('panel').scrollTop
 item(index,inventoryView.worn)
}
function returnToGear(){
 if(crossing?.queue)openInventory(inventoryView.worn,inventoryView.filter,true)
 else bag()
}
