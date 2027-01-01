// Presentation only. All inventory and health changes go through CORE-11.
const healingFX=[]
function flaskArt(id,size=40,belt=false,empty=false){
 const col=Object.keys(belt?beltKinds:potionKinds).indexOf(id)
 return `<i aria-hidden="true" class="flaskArt" style="width:${size}px;height:${size}px;background-position:${Math.max(0,col)*100/3}% ${belt?100:0}%;opacity:${empty?.38:1}"></i>`
}
function beltPanel(shop=false,notice=''){
 const b=survival.getBeltState()
 const cells=Array.from({length:b.capacity},(_,i)=>{
   const id=b.cells[i]
   return id?`<button aria-label="${potionKinds[id].name} · викинути" onclick="removeFlask(${i},${shop})">${flaskArt(id,33)}</button>`:'<span></span>'
 }).join('')
 const rows=survival.getPotionTypes().filter(p=>shop||p.count).map(p=>{
   const quote=shop?survival.quotePotions(p.id):null
   const n=quote?.ok?quote.affordable:0
   const controls=shop?
    `<button onclick="purchaseFlasks('${p.id}',1)" ${quote.ok?'':'disabled'}>1 · ${p.price} ${coinArt()}</button>
     ${n>1?`<button onclick="purchaseFlasks('${p.id}',${n})">${n} · ${n*p.price} ${coinArt()}</button>`:''}`:
    `<button aria-pressed="${b.active===p.id}" onclick="pickFlask('${p.id}')">${b.active===p.id?'Вибрано':'Вибрати'}</button>`
   return `<section><div>${flaskArt(p.id,48)}<span>${p.name}<small>+${p.heal} HP · У поясі ${p.count}${!p.open?' · Від рівня '+p.level:''}</small></span></div><div>${controls}</div></section>`
 }).join('')
 openPanel(shop?'Зілля Рути':'Пояс',`<div class="flasks">
 <div>${flaskArt(b.belt?.kind,48,true,!b.belt)}<b>${b.belt?.name||'Спочатку вдягни пояс'} · ${b.used}/${b.capacity}</b></div>
 ${shop?'<p>'+coinArt()+s.gold+' · Вільно місць '+b.free+'</p>':''}
 <small role="status">${notice}</small>
 ${rows||'<p>Зілля можна придбати в Рути у таборі.</p>'}
 ${b.used?'<small>Щоб викинути пляшечку, торкнися її в комірці нижче.</small>':''}
 <aside>${cells}</aside>
 <button class="sub" onclick="openInventory(true)">Спорядження</button></div>`,true,shop?'ruta':'')
}
function purchaseFlasks(id,n){
 const r=survival.buyPotion(id,n)
 beltPanel(true,r.ok?'Придбано · '+n:r.message)
}
function pickFlask(id){
 const r=survival.selectPotion(id)
 if(r.ok)hide()
 else beltPanel(false,r.message)
}
function removeFlask(i,shop){
 const id=survival.getBeltState().cells[i]
 if(!id||!window.confirm('Викинути «'+potionKinds[id].name+'»?'))return
 const r=survival.discardPotion(i)
 beltPanel(shop,r.ok?'':r.message)
}
function drinkFlask(){
 if(modal||crossing.menuOpen||crossing.paused||hero.dead)return
 const r=survival.usePotion()
 if(!r.ok){
   if(s.eq[6]&&s.potions.some(Boolean)&&!s.potions.includes(s.potion))beltPanel()
   else say(r.message)
 }
}
function installFlasks(){
 const btn=document.createElement('button')
 btn.id='quickFlask'
 btn.title='Випити · Q. Утримуй, щоб вибрати зілля'
 $('fieldMenu').append(btn)
 let timer,held=false,last=''
 btn.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   held=false
   timer=setTimeout(()=>{held=true;if(!modal&&!crossing.menuOpen&&!hero.dead)beltPanel()},480)
 }
 btn.onpointerup=btn.onpointerleave=btn.onpointercancel=()=>clearTimeout(timer)
 btn.oncontextmenu=e=>e.preventDefault()
 btn.onclick=()=>{if(!held)drinkFlask();held=false}
 document.addEventListener('keydown',e=>{
   if(e.code==='KeyQ'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)drinkFlask()
 })
 function refresh(){
   const b=survival.getBeltState(),id=b.active,n=b.counts[id]||0
   const cd=Math.ceil(b.cooldown.left*10),key=[id,n,b.used,b.capacity,cd].join('/')
   if(last===key)return
   last=key
   btn.disabled=!b.belt
   btn.setAttribute('aria-label',b.belt?(potionKinds[id]?.name||'Зілля')+' · '+n+' · усього '+b.used:'Потрібен пояс')
   btn.innerHTML=flaskArt(id,43,false,!n)+`<i style="--wait:${cd*10/b.cooldown.total}%"></i><b>${cd?Math.ceil(cd/10)+' с':n===b.used?n+'/'+b.capacity:n+' з '+b.used}</b>`
 }
 refresh()
 crossing.refreshFlask=refresh
 survival.on('lifestealHeal',e=>healingFX.push({...e,t:time}))
 survival.on('potionHeal',e=>healingFX.push({...e,t:time}))
}
function drawHealing(){
 crossing?.refreshFlask?.()
 while(healingFX.length&&time-healingFX[0].t>.75)healingFX.shift()
 for(const e of healingFX){
   const t=(time-e.t)/.75
   c.save()
   c.globalAlpha=1-t*t
   if(e.enemy&&!stillAir){
     c.fillStyle='#d43344'
     for(let i=0;i<4;i++){
       const u=clamp(t*2-i*.08,0,1)
       if(u<=0||u>=1)continue
       c.beginPath()
       c.arc(e.enemy.x+(hero.x-e.enemy.x)*u,e.enemy.y+(hero.y-e.enemy.y)*u-21-(12+i*4)*Math.sin(u*Math.PI),3-i*.4,0,7)
       c.fill()
     }
   }
   label('+'+Number(e.amount.toFixed(1)),hero.x+(e.enemy?22:-22),hero.y-48-t*35,13,'#8bffb0')
   c.restore()
 }
}
function showLedger(scope='session'){
 const d=statistics.get()[scope],row=(k,v)=>`<div class="row"><span>${k}</span><b>${typeof v==='number'?Math.round(v):v}</b></div>`
 const clock=t=>Math.floor(t/60)+' хв '+Math.floor(t%60)+' с'
 openPanel('Статистика',`<div class="flasks">
 <div>${['session','hero'].map((id,i)=>`<button aria-pressed="${scope===id}" onclick="showLedger('${id}')">${i?'Герой':'Сеанс'}</button>`).join('')}</div>
 ${row('Активна гра',clock(d.time.active))}${row('У бою',clock(d.time.battle))}
 ${row('Перемоги',d.victories)}${row('Перемог за годину',d.victoriesPerHour??'—')}${row('Загибелі',d.deaths)}
 ${d.bosses.map(p=>row(p.name,p.victories)).join('')}
 <h3>Здобич</h3>${d.loot.byQuality.map(q=>row(q.name,q.count)).join('')}
 ${row('Зароблено',d.gold.earned)}${row('Витрачено',d.gold.spent)}${row('На зілля',d.gold.byPurpose.potions)}
 <h3>Виживання</h3>${row('Шкода завдана',d.damage.dealt)}${row('Отримана',d.damage.taken)}
 ${row('Вампіризм',d.healing.leech)}${row('Лікування зіллям',d.healing.potion)}
 ${d.potions.map(p=>row(p.name,p.used)).join('')}
 <button onclick="exportLedger()">Зберегти звіт JSON</button></div>`)
}
function exportLedger(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([statistics.export()],{type:'application/json'}))
 a.download='burevii-stats.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
