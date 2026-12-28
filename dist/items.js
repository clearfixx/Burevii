const tiers=['Звичайна','Добротна','Рідкісна','Епічна','Комплектна','Унікальна']
const prefix=[['Сталев','armor',2],['Морозн','atk',4],['Спритн','speed',12],['Гартован','hp',24]]
const suffix=[['сокола','crit',4],['припливу','regen',2],['тиші','pierce',3],['люті','power',18]]
const relics=['Зуб Сивогрива','Кіраса першої варти','Брама зими','Слід хуртовини','Серце Тиші','Корона інею']
function roll(boss,random=rand){
 if(s.k===1)return {j:0,n:8,q:1,pre:1,...(s.skills&&weaponType(s.eq)==='sword'?{weapon:'sword'}:{})}
 const r=random(),j=Math.floor(random()*6)
 let q=boss?(r<.12?5:r<.44?4:r<.67?3:2):r<.002?5:r<.017?4:r<.04?3:r<.15?2:r<.46?1:0
 let o={j,q,n:3+q*2+Math.floor(random()*4)+Math.floor(s.lv/2),level:Math.max(1,s.lv-1,q-1),stat:[0,1,4,2,5,3][j],min:Math.max(0,q-2)}
 if(s.skills&&j===0&&q!==5&&random()<.5)o.weapon='sword'
 if(q&&q!==5)o.pre=Math.floor(random()*4)
 if(q>=2&&q!==5)o.post=Math.floor(random()*4)
 return o
}
function enemyReward(enemy){
 if(enemy.crowned)return {j:4,n:6,q:5,storm:true,level:1}
 return roll(enemy.leader?1:enemy.i)
}
function title(o){
 if(o.storm)return 'Око завірюхи'
 if(o.q===5)return relics[o.j]
 let base=o.weapon==='sword'?'Меч ловця':names[o.j]
 if(o.pre!=null)base=prefix[o.pre][0]+(o.weapon==='sword'?'ий':['ий','а','ий','і','е','ий'][o.j])+' '+base.toLowerCase()
 if(o.post!=null)base+=' '+suffix[o.post][0]
 return base
}
function allows(o){return o&&s.lv>=(o.level||1)&&(!o.min||s.a[o.stat]>=o.min)}
function mods(o){
 if(o.storm)return [['Подих зими','regen',2],['Попутний вітер','speed',14]]
 let list=[]
 if(o.pre!=null)list.push(prefix[o.pre])
 if(o.post!=null)list.push(suffix[o.post])
 if(o.q===5)list.push([['Жага','leech',9],['Міць','hp',80],['Заслін','block',14],['Ривок','speed',36],['Зоря','crit',15],['Пробій','pierce',12]][o.j])
 return list
}
function pieces(eq){return eq.filter(o=>o?.q===4).length}
function boost(v,eq){
 for(let o of eq)if(o)for(let [,k,n] of mods(o))v[k]+=n
 let count=pieces(eq)
 if(count>=2)v.hp+=40
 if(count>=4)v.atk+=12
 if(count===6)v.regen+=6
 v.crit=Math.min(80,v.crit);v.block=Math.min(60,v.block);v.leech=Math.min(40,v.leech)
 return v
}
function details(o){
 let lines=mods(o).map(([,k,n])=>labels[Object.keys(calc()).indexOf(k)]+' +'+n)
 if(o.q===4)lines.push('Варта перевалу · '+pieces(s.eq)+'/6<br>2 речі +40 здоров’я · 4 речі +12 шкоди · 6 речей +6 відновлення/с')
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
const inventoryView={list:false,worn:false,filter:0,scroll:0}
function inventoryRows(filter){
 return s.bag.map((o,i)=>({o,i}))
   .filter(({o})=>!filter||(filter===1?allows(o):o.q>=2))
   .sort((a,b)=>b.o.q-a.o.q||b.o.n-a.o.n)
}
function openInventory(worn=false,filter=inventoryView.filter,restore=false){
 if(hero.dead)return
 Object.assign(inventoryView,{worn,filter})
 const rows=worn?[]:inventoryRows(filter)
 const tabs=['Рюкзак '+s.bag.length+'/12','На герої '+s.eq.filter(Boolean).length+'/6']
 const choices=['Усе','Доступне','Рідкісне +']
 function row({o,i}){
   const slot=slots[worn?i:o.j],tone=o?colors[o.q]:'#76909c'
   const name=o?title(o)+' +'+o.n:'Вільно'
   const note=o?tiers[o.q]+' · '+slot+(!allows(o)?' · Недоступно':''):slot
   return `<button class="gearRow" style="--quality:${tone}" ${o?'onclick="inspectGear('+i+')"':'disabled'}>
     ${icon(o?.weapon==='sword'?6:o?.j??i,30)}<span><small>${note}</small><br>${name}</span>${o?'›':''}</button>`
 }
 function cell({o,i}){
   const label=tiers[o.q]+' · '+title(o)+' +'+o.n
   return `<button aria-label="${label}" title="${label}" style="--quality:${colors[o.q]}" onclick="inspectGear(${i})">
    ${icon(o.weapon==='sword'?6:o.j,32)}<small>+${o.n}</small></button>`
 }
 const grid=()=>'<div class="satchel">'+rows.map(cell).join('')+'<div aria-hidden="true"></div>'.repeat(Math.max(0,12-rows.length))+'</div>'
 const nav=tabs.map((t,i)=>`<button aria-pressed="${Boolean(i)===worn}" onclick="openInventory(${Boolean(i)})">${t}</button>`).join('')
 const filters=choices.map((t,i)=>`<button aria-pressed="${filter===i}" onclick="openInventory(false,${i})">${t}</button>`).join('')
 const empty=s.bag.length?'За цим фільтром речей немає.':'Рюкзак порожній. Після бою відкрий «Здобич», щоб забрати речі.'
 openPanel('Спорядження',`<div class="gear">
   <div class="row"><small>Золото · ${s.gold}</small><small>Варта перевалу · ${pieces(s.eq)}/6</small></div>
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
     ${icon(o?.weapon==='sword'?6:j,24)}<span>${slots[j]}</span><small>${o?'+'+o.n:'Вільно'}</small>${count?'<sup>'+count+'</sup>':''}
   </button>`
 }
 function card(o,i,equipped){
   return `<button class="gearRow" style="--quality:${colors[o.q]}" onclick="inspectGear(${i},${equipped})">
     ${icon(o.weapon==='sword'?6:o.j,28)}<span><small>${equipped?'Споряджено':allows(o)?'Можна спорядити':'Не виконано вимоги'} · ${tiers[o.q]}</small><br>${title(o)} +${o.n}</span>›</button>`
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
