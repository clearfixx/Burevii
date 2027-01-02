const $=id=>document.getElementById(id),cv=$('world'),c=cv.getContext('2d'),D=Math.hypot,rand=Math.random,clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
let gameSound
let W,H,Z,cam=80,cx=0,time=0,last=0,modal=false,goal=null,joy=null,keys={},fx=[],msg='',until=0
function resize(){W=innerWidth;H=innerHeight;Z=Math.min(W/414,H/735,1.65)*(crossing?.zoom||1);let d=Math.min(devicePixelRatio,2);cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0)}
onresize=resize;resize()
const slots=['Зброя','Броня','Щит','Взуття','Аксесуар','Шолом','Пояс'],attr=['Сила','Статура','Спритність','Пильність','Стійкість','Воля'],desc=['Більше шкоди','Більше здоров’я','Ухилення, пробиття, трохи шкоди','Шанс і сила криту','Захист і блок','Відновлення здоров’я']
let s={a:[0,0,0,0,0,0],eq:Array(6).fill(null),bag:[],lv:1,xp:0,points:0,gold:0,k:0,deaths:0,boss:0,v:heroFormat}
if(crossing?.queue)s.skills={}
nameTables()
let refunded=0
// ?lab=1 plays a copy: other keys, so the real hero is only ever read.
const journeySpace=crossing?.lab?'bur.lab':'bur'
const journeyKey=crossing?.journey?journeySpace+'.hero.'+crossing.journey:null
let journey,journeyFailed=false,journeyState
let saveAgain=0,savedAt=0,saveIssue='',copyIssue=false
function journeyStatus(){
 if(saveIssue)return saveIssue
 if(copyIssue)return 'Героя збережено, але автокопію не оновлено.'
 if(!savedAt)return 'Збереження ще немає'
 return 'Збережено о '+new Date(savedAt).toLocaleTimeString('uk-UA',{hour:'2-digit',minute:'2-digit',second:'2-digit'})
}
if(journeyKey){
 const slot=crossing.journey,places=heroStorage(journeySpace);let found=places.read(slot,crossing.lab)
 journey=places.session(slot,found,globalThis.journeyClaim)
 // Another tab asks for the hero: this one saves for the last time.
 if(globalThis.journeyClaim)journeyClaim.onleave=()=>{save(true);return shelf.flush()}
 // A shelf that answers later can refuse after save() has said yes.
 shelf.onTrouble?.((kind,slots)=>{
  if(!slots.includes(String(slot)))return
  saveIssue=kind==='elsewhere'?'Збереження змінилося в іншій вкладці. Ця вкладка не може його перезаписати.':'Останні зміни ще не записано. Перевір вільне місце: гра спробує ще раз.'
  say('Не вдалося зберегти прогрес');crossing.refreshSave?.()
 })
 if(crossing.lab&&found.state==='empty')found=heroStorage().read(slot,true)
 journeyState=found.state
 if(['broken','newer'].includes(found.state))journeyFailed=true
 if(found.hero){
   s=found.hero
   // Keep bur1 untouched. Only the dedicated legacy slot receives future saves.
   if(found.state==='first'){refunded=migrate(s);modernHero(s);s.skills??={}}
   Object.assign(hunt,s.hunt)
   embers=s.embers||'new'
 }
}
if(crossing?.lab)s.lab=1
if(!crossing)try{
 const raw=shelf.get(saveKey),kept=JSON.parse(raw||'null'),old=preview&&!kept?.arrival?previewHero():kept
 if(old){
  // Untouched copy of the save before the new rules; no room for it must not cost the hero.
  if(!preview&&(old.v||1)<2)try{shelf.set('bur1_v1',raw)}catch{}
  refunded=migrate(old);s=modernHero(old)
 }
}catch{}
outfitBelt(s)
renewItems(s)
record()
// careful: on leaving, every thing of the queue is looked through once more.
function save(careful=false){
 if(journeyKey){
   try{
     saveIssue=''
     if(journeyFailed)saveIssue=journeyState==='newer'?'Героя збережено новішою версією гри. Онови гру, запис не змінено.':'Не вдалося прочитати подорож. Запис заблоковано.'
     if(saveIssue)throw Error()
     const played=Date.now()
     if(west?.bell)rememberPass()
     const snapshot={...s,hunt,embers,pendingDrops,played}
     saveIssue='Некоректні дані героя. Попередні збереження залишено без змін.'
     careful=careful===true||crossing.lab
     validateHero({...snapshot,pendingDrops:journey.loose(pendingDrops,careful)},false,crossing.lab)
     saveIssue=''
     const refusal=journey.save(snapshot,careful)
     if(refusal==='elsewhere')saveIssue='Збереження змінилося в іншій вкладці. Ця вкладка не може його перезаписати.'
     if(refusal==='busy'){
       saveIssue='Інша вкладка саме зараз зберігає цього героя. Спробуй ще раз за кілька секунд.'
       globalThis.clearTimeout?.(saveAgain);saveAgain=globalThis.setTimeout?.(save,1500)
     }
     if(refusal)throw Error()
     savedAt=played
     copyIssue=!journey.copied
     return true
   }catch{
     saveIssue||='Не вдалося зберегти. Перевір вільне місце та доступ до сховища браузера.'
     say('Не вдалося зберегти прогрес')
     return false
   }finally{crossing.refreshSave?.()}
 }
 if(!crossing)try{writeNote(saveKey,withThings(s,namedThing))}catch{}
}
function calc(eq=s.eq,a=s.a){return trained(heroStats(s.lv,a,eq),eq)}
enterWorld()
let hero={x:0,y:80,hp:calc().hp,cd:0,spawn:1,dir:1},mobs=[['Іклан',-57,-82,61,9,2,7],['Вартовий криги',55,-1050,950,68,19,15]].map(([name,x,y,max,atk,armor,delay],i)=>({name,x,y,max,hp:max,atk,armor,delay,i,cd:0,dir:-1}))
for(let i=0;i<3;i++){let max=i?44:145;mobs.push({name:i?'Вовк':'Сивогрив',x:-90+[0,-52,52][i],y:-565,max,hp:max,atk:i?7:15,armor:i?1:5,delay:i?24:36,i:0,leader:!i,pack:true,cd:0,dir:1})}
expand()
if(west)westernPass()
if(crossing?.lv){Object.assign(s,previewHero(crossing.lv,0));outfitBelt(s)}
if(crossing?.queue&&crossing.view==='free'&&!crossing.journey){
 const outfit=new URLSearchParams(location.search).get('outfit'),set=Number(outfit)
 if(outfit==='mixed'||[1,2,3].includes(set)){
   s.eq=slots.slice(0,6).map((_,j)=>({j,n:8,q:4,set:outfit==='mixed'?1+Math.floor(j/2):set}))
   outfitBelt(s)
   hero.hp=calc().hp
   crossing.paused=false
 }
}
if(world.id)settle()
for(let u of mobs)fitFoe(u,true)
if(crossing?.lv){hero.hp=calc().hp;clearRubble()}
if(crossing)prepareCrossing()
if(journeyKey){restoreHunts();restoreDown();clearRubble()}
else if(!crossing){placeHero();restoreDown()}
function say(t){msg=t;until=time+3}
function stop(){goal=joy=null;keys={};vx=vy=0}
function go(i){if(hero.dead||modal)return;goal=mobs[i];joy=null}
function openPanel(title,html,close=true,speaker=''){
 crossing?.sample?.(null)
 stop()
 modal=true
 $('veil').hidden=false
 const portrait=speaker?'<div class="bust '+speaker+'" aria-hidden="true"></div>':''
 const exit=close?'<button class="closePanel" aria-label="Закрити" onclick="hide()">×</button>':''
 $('panel').innerHTML='<div class="row banner'+(speaker?' speaker':'')+'">'+portrait+'<h2>'+bannerArt(title)+title+'</h2>'+exit+'</div>'+html
 $('panel').scrollTop=0
}
function hide(){resumeWindups();offer=null;repairQuote=null;allocation=null;if(crossing?.queue)loot=null;modal=false;$('veil').hidden=true;return save()}
const icons=['M5 28L23 4M16 6L23 10L29 13L23 21L16 14L12 12Z','M3 8L11 3Q16 12 21 3L29 8L25 14L23 12V28H9V12L7 14Z','M4 6L16 2L28 6V17L16 30L4 17Z M16 3V28','M6 4H18V17L27 22V27H6Z','M16 3L27 14L16 29L5 14Z M5 14H27','M4 25V14Q16 -6 28 14V25L20 28V19H24V15H8V19H12V28Z']
icons.push('M6 26L23 3L28 2L27 8L8 27M4 17L16 27')
function icon(i,z=24){return '<svg width="'+z+'" height="'+z+'" viewBox="0 0 32 32"><path d="'+icons[i]+'" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>'}
// Keep outlines for empty sockets. Art depends on item identity, never on tier.
function gearArt(o,size,slot){
 if(o?.relic&&trophyCells[o.relic])return trophyArt(o.relic,size||36,o.protected)
 if((o?.j??slot)===6)return flaskArt(o?.belt||"worn",size||24,true,!o)
 if(!o)return icon(slot,24)
 const cell=o.storm?7:o.weapon==='sword'?6:o.j
 if(family(o)>0)return collectionArt(o,size,cell)
 return '<span aria-hidden="true" class="gearArt art'+cell+(o.protected?' kept':'')+'" style="--size:'+size+'px;--rim:'+colors[o.q]+'"></span>'
}
let loot=null
const pendingDrops=journeyKey&&Array.isArray(s.pendingDrops)?s.pendingDrops:[]
if(journeyKey){
 if(pendingDrops.length)refreshDrops()
 if(save()&&['recovered','partial'].includes(journeyState))say(journeyState==='recovered'?'Останній запис пошкоджено. Відновлено попередній':'Частину черги здобичі не вдалося прочитати')
 globalThis.addEventListener?.('pagehide',()=>{save(true);shelf.rescue?.()})
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden)save(true)})
}
function refreshDrops(){
  dropTargets.length=0
  const button=$('drops')
  button.hidden=!pendingDrops.length
  $('dropCount').textContent='Здобич · '+pendingDrops.length
}
function collectDrop(enemy){
  const found=[...lootFrom(enemy),...fortuneFrom(enemy),...exclusiveFrom(enemy)].filter(Boolean)
  potionFrom(enemy)
  tallyLoot(found)
  if(!found.length)return
  found.forEach((o,i)=>{pendingDrops.push(o);markDrop(o,i?{x:enemy.x+[0,28,-28][i%3],y:enemy.y+9*(i>>1)}:enemy)})
  if(journeyKey)save()
  refreshDrops()
  if(!stillAir)$('pouch').animate?.([
    {transform:'rotate(0)'},{transform:'translateY(-5px) rotate(-16deg)'},
    {transform:'rotate(12deg)'},{transform:'rotate(-6deg)'},{transform:'rotate(0)'}
  ],{duration:560,easing:'ease-out'})
  dropNotices.push(...found)
  if(dropNotices.length===found.length)showDropNotice()
}
const dropNotices=[]
let noticeUntil=0
function showDropNotice(){
  const notice=$('dropNotice'),o=dropNotices[0]
  notice.hidden=!o
  if(!o)return
  $('dropTier').textContent='['+tiers[o.q]+']'
  $('dropName').textContent=title(o)
  $('noticeArt').innerHTML=gearArt(o,36)
  notice.style.setProperty('--rarity',colors[o.q])
  noticeUntil=time+2.4
}
function advanceDrops(){
  if(dropNotices.length&&time>=noticeUntil){
    dropNotices.shift()
    showDropNotice()
  }
}
function reviewDrops(){
  if(!pendingDrops.length||hero.dead)return
  dropNotices.length=0;showDropNotice()
  loot=null
  const count=Math.min(36-s.bag.length,pendingDrops.length)
  openPanel('Здобич · '+pendingDrops.length,
    '<small>Рюкзак '+s.bag.length+'/36 · '+(journeyKey?'Зберігається з героєм':'До виходу з тестової локації')+'</small><p>'+
    '<button onclick="packDrops()" '+(count?'':'disabled')+'>'+(count?'Взяти · '+count:'Рюкзак повний')+'</button>'+
    '<button class="sub" onclick="bag()">Рюкзак</button></p>'+
    pendingDrops.map((o,i)=>'<button class="sub" style="width:100%;text-align:left;color:'+colors[o.q]+'" onclick="inspectDrop('+i+')">'+gearArt(o,34)+' '+title(o)+' +'+o.n+'</button>').join(''))
}
function inspectDrop(index){
  loot=pendingDrops[index]
  if(loot)item(-1)
}
function packDrops(){
  const taken=pendingDrops.splice(0,Math.max(0,36-s.bag.length))
  for(const o of taken)groundDrops.delete(o)
  s.bag.push(...taken)
  refreshDrops()
  save()
  pendingDrops.length?reviewDrops():hide()
}

function drop(enemy){loot=enemyReward(enemy);item(-1)}
const colors=['#d2e2e4','#75e6b0','#80c6ff','#ce9fff','#91eb67','#ffc165'],names=['Сокира ловця','Куртка слідопита','Круглий щит','Чоботи гончака','Око бурі','Шолом варти'],labels=['Здоров’я','Шкода','Пробиття %','Захист %','Атак/с','Швидкість','Крит %','Сила криту %','Блок %','Відновлення/с','Вампіризм %','Ухилення %']
function compare(a,b,all=false){return Object.keys(a).map((k,i)=>!all&&a[k]===b[k]?'':'<div class="row"><small>'+labels[i]+'</small><span>'+Number(a[k].toFixed(2))+(a[k]===b[k]?'':' → <b style="color:'+ (b[k]>a[k]?colors[1]:'#ffa591')+'">'+Number(b[k].toFixed(2))+'</b>')+'</span></div>').join('')}
function item(idx,worn=false){if(crossing?.queue)return showItemCard(idx,worn);let o=worn?s.eq[idx]:idx<0?loot:s.bag[idx],j=o.j,e=s.eq.slice();e[j]=worn?null:o
openPanel(worn?'Споряджено':idx<0?'Здобич':'У рюкзаку',`<p style="color:${colors[o.q]}"><span class="icon">${gearArt(o,48)}</span><strong style="color:inherit">${title(o)} +${o.n}</strong><br>${tiers[o.q]} якість · ${slots[j]}</p><p>${['Загартоване вістря посилює удари.','Товсте хутро збільшує запас здоров’я.','Блок зменшує шкоду удару вдвічі.','Пришвидшують рух.','Підвищує шанс критичного удару.','Зменшує вхідну шкоду.'][j]}</p>${details(o)}${protectionButton(idx,worn,o)}<br><small>${worn?'Після зняття':'Зараз → після заміни · '+(s.eq[j]?title(s.eq[j])+' +'+s.eq[j].n:'вільна комірка')}</small>${compare(calc(),calc(e))||'<p>Характеристики однакові</p>'}<p>${worn?`<button onclick="take(${idx})" ${s.bag.length>=36?'disabled':''}>Зняти</button>`:`<button onclick="act(${idx},0)" ${!allows(o)||idx<0&&s.eq[j]&&s.bag.length>=36?'disabled':''}>Спорядити</button>${idx<0?'<button class="sub" onclick="act(-1,1)" '+(s.bag.length>=36?'disabled':'')+'>Взяти</button>':''}${discardButton(idx,o)}`}</p>${s.bag.length>=36?'<small>Рюкзак повний</small>':''}${idx>=0?'<button class="sub" onclick="returnToGear()">← Назад</button>':crossing?.queue?'<button class="sub" onclick="reviewDrops()">← Здобич</button>':''}`,idx>=0||crossing?.queue)}
function take(i){if(!s.eq[i]||s.bag.length>=36)return;const no=i===6&&beltRefusal(null);if(no)return say(survivalReasons[no]);s.bag.push(s.eq[i]);s.eq[i]=null;if(i===6)fitCells();update()}
function update(){hero.hp=Math.min(hero.hp,calc().hp);save();returnToGear()}
function act(i,t){
if(t===2||t===1&&s.bag.length>=36)return
const target=i<0?loot:s.bag[i]
if(!target||(target.protected&&(t===2||t===3)))return
if(!t&&target.j===6&&beltRefusal(target))return say(survivalReasons[beltRefusal(target)])
if(i<0&&crossing?.queue){
  const index=pendingDrops.indexOf(loot)
  if(index<0||(!t&&!allows(loot)))return
  if(s.bag.length>=36&&(t===1||(!t&&s.eq[loot.j])))return
  groundDrops.delete(loot)
  pendingDrops.splice(index,1)
  refreshDrops()
}
if(!t&&!allows(i<0?loot:s.bag[i]))return;let o=i<0?loot:s.bag.splice(i,1)[0];if(!t){if(s.eq[o.j])s.bag.push(s.eq[o.j]);s.eq[o.j]=o;if(o.j===6)fitCells()}if(t===1)s.bag.push(o);hero.hp=Math.min(hero.hp,calc().hp);loot=null;if(i<0&&t===3&&crossing?.queue&&pendingDrops.length){save();return reviewDrops()}i<0?hide():update()}
let draft
function stats(a=s.a.slice()){if(crossing?.queue)return openCharacter();if(hero.dead)return;draft=a;let left=s.points-a.reduce((n,x,i)=>n+x-s.a[i],0);openPanel('Буревій · рівень '+s.lv,`<small>${s.xp}/${need()} XP · Перемог ${s.k} · Загибелей ${s.deaths}</small><p><b>Доступно очок · ${left}</b> · Розподіл незворотний</p>${a.map((x,i)=>`<div class="row stat"><div>${attr[i]} · <b>${x}</b><br><small>${desc[i]}</small></div><button onclick="draft[${i}]++;stats(draft)" ${left?'':'disabled'}>＋</button>${left>=10?`<button class="sub" onclick="draft[${i}]+=10;stats(draft)">＋10</button>`:''}</div>`).join('')}<p><button onclick="commit(${left})" ${left===s.points?'disabled':''}>Підтвердити</button><button class="sub" onclick="stats()">Скасувати</button></p>${compare(calc(),calc(s.eq,a),true)}`)}
function commit(n){s.points=n;s.a=draft;hide()}
// Health a second: all of it in peace, only a part of it in a fight.
function recovery(a){
 const B=rules.battle,own=Math.min(a.regen,a.raw.natural)
 return hero.strife>0?own*B.natural+(a.regen-own)*B.gained:a.regen
}
function need(){return experience(s.lv)}
function gain(xp){
if(s.lv>=rules.cap){s.xp=0;return}
s.xp+=xp
let grown=false
while(s.lv<rules.cap&&s.xp>=need()){s.xp-=need();s.lv++;s.points+=3;grown=true}
if(s.lv>=rules.cap)s.xp=0
if(grown){gameSound?.cue('level',.14);for(let u of mobs)fitFoe(u);clearRubble();if(westernLand&&bookReady())say('Коваль Данило хоче з тобою поговорити')}
}
function miss(a,b){a.swing=.4;a.dir=b.x<a.x?-1:1;a.angle=Math.atan2(b.y-a.y,b.x-a.x)
fx.push({x:b.x+rand()*24-12,y:b.y-60,t:.8,txt:'Ухилення',col:'#c9e6ff'})}
function hit(a,b,n,crit=false,blocked=false){a.swing=.4;a.dir=b.x<a.x?-1:1;a.angle=Math.atan2(b.y-a.y,b.x-a.x);b.heavyHit=crit;b.flash=.15;impact=.075;const had=b.hp;b.hp=Math.max(0,b.hp-n);tallyBlow(b,had-b.hp)
gameSound?.strike(b,crit,blocked,a)
if(crossing?.queue&&b===hero){
 if(n>0&&(s.eq[1]?.relic==="silverhide"||s.eq[5]?.relic==="bellvow"))markWard(a,had)
 if(n>0)wearGear(n)
 if(!b.hp){fury.value=0;fury.queued=null}
 else if(n>0)fury.value=Math.min(100,fury.value+5)
}
fx.push({x:b.x+rand()*24-12,y:b.y-60,t:.8,contact:meleeContact(a,b,crit,blocked),txt:(blocked?'Блок ':crit?'✦ ':'')+'−'+n,col:blocked?'#99e6ff':crit?'#ffc059':b===hero?'#ff9683':'#ffe397'})
if(!b.hp){b.wind=0;b.dead=b===hero?3:b.delay;if(!crossing?.queue||b===hero)stop();else if(goal===b)goal=null;if(b===hero){s.deaths++;a.hp=a.max;for(let o of mobs)o.wind=0;alertPack=false;save()}else if(b.raised){afterKill();save()}else{afterKill();if(b.bell&&!west.bell.silent){
 west.bell.silent=true
 say('Дзвін стих. Перевір журнал.')
}
if(b.silver&&!west.tracking.won){
 west.tracking.won=true
 say('Сиволап упав. Повернись до скрині мисливця.')
}
if(b.crowned)hunt.won=true;s.k++;tallyVictory(b);slayQuarry(b);s.boss+=b.leader?1:b.i;if(crossing?.queue){const purse=coinsFrom(b);s.gold+=purse;tallyGold('in.coins',purse);fx.push({x:b.x,y:b.y-84,t:1.1,txt:'+'+purse+' зол.',col:'#ffd873'})}gain(victoryXp(b));markDown(b);if(crossing?.queue)collectDrop(b);else b.reward=.85;save()}}}
function tick(dt){time+=dt;stepStats(dt);stepHunts(dt);if(crossing?.queue)advanceDrops();let a=calc();stepPotions(dt,a.hp);stepFortune(dt);fx=fx.filter(f=>(f.t-=dt)>0)
rally(dt)
for(let u of [hero,...timed()]){const t=u.clockLag||dt;for(let k of ['flash','swing','spawn','stun'])u[k]=Math.max(0,(u[k]||0)-t*(k==='swing'&&u.pace||1))
if(u.reward>0&&(u.reward-=t)<=0){drop(u);return}
if(u.dead&&(u.dead-=t)<=0){if(u.bell||u.silver){u.dead=1;continue}if(u!==hero&&keepsVigil(u)){u.dead=.01;continue}u.dead=0;u.raised=false;if(u.lake)lakeSpawn(u);u.spawn=.8;u.fury=0;if(u===hero)u.hp=a.hp;else fitFoe(u,true);if(u.pack){let i=mobs.filter(m=>m.pack).indexOf(u);u.x=world.pack.x+[0,-52,52][i];u.y=world.pack.y+(i?47:0);u.walk=false;u.wind=u.swing=0}else if(u.home){[u.x,u.y]=u.home;if(u.western){resetPatrol(u);u.wind=u.swing=u.cd=0;u.stride=0}}if(u===hero){vx=vy=0;const wild=crossing&&!crossing.journey&&crossing.view!=='free'&&!world.id;hero.x=wild?0:world.home[0];cx=hero.x*.94;cam=hero.y=wild?-610:world.home[1];stop();say('Ти повернувся до вогню')}}}
if(hero.dead || timed().some(o=>o.reward>0)){for(let u of [hero,...timed()])cooldown(u,u.clockLag||dt);for(let u of acting()){u.walk=false;u.gait=0};return}
musterBodies()
pursue(dt)
chant(dt)
if(west)westernPatrol(dt)
if(goal?.line&&D(goal.x-hero.x,goal.y-hero.y)<57){interact(goal);return}
let x=0,y=0;if(joy){x=joy.dx;y=joy.dy}else if(goal){x=goal.x-hero.x;y=goal.y-hero.y;if(D(x,y)<(goal.max?49:goal.next?4:5)){goal=goal.next||null;x=y=0}}else{x=+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0);y=+(keys.KeyS||keys.ArrowDown||0)-(keys.KeyW||keys.ArrowUp||0)}
let len=D(x,y),speed=a.speed*surging(a)*(joy?Math.min(1,len/37):1)
if(len){hero.heading=Math.atan2(x,y/.8);hero.dir=Math.sign(x)||hero.dir}
let ease=1-Math.exp(-dt*(len?19:35))
vx+=((len?x/len*speed:0)-vx)*ease;vy+=((len?y/len*speed:0)-vy)*ease
hero.walk=D(vx,vy)>5
let oldX=hero.x,oldY=hero.y;hero.x=clamp(hero.x+vx*dt,worldLeft(oldY),worldRight(oldY));hero.y=clamp(hero.y+vy*dt,worldTop(hero.x),365);if(hero.x<worldLeft(hero.y))hero.y=oldY
stayDry(oldY,oldX)
for(let [px,py,r] of solidsIn(hero.x-space.cell,hero.y-space.cell,hero.x+space.cell,hero.y+space.cell)){
let dx=hero.x-px,dy=hero.y-py,l=D(dx,dy)
if(l<r){hero.x=px+dx*r/(l||1);hero.y=py+dy*r/(l||1);if(goal&&!goal.max&&!goal.line)goal=goal.next||null}}
stayDry(oldY,oldX)
// Mob contact may block a step, never displace the player.
if(hero.x!==oldX||hero.y!==oldY)for(const u of bodiesNear(hero.x,hero.y,46)){
 if(!u.dead&&blocksStep(hero,oldX,oldY,u,u)){
  // He slips past a body in his way, but only by his own step.
  const dx=hero.x-oldX,dy=hero.y-oldY
  const shut=()=>bodiesNear(hero.x,hero.y,46).some(o=>!o.dead&&blocksStep(hero,oldX,oldY,o,o))||blocked(hero.x,hero.y)
  const slips=len&&glide(hero,oldX,oldY,dx,dy,D(dx,dy),u,shut)
  if(len)pressOut(dx,dy,dt)
  if(slips)break
  hero.x=oldX;hero.y=oldY
  if(goal&&!goal.max&&!goal.line)goal=goal.next||null
  break
 }
}
stayInside(hero,oldX,oldY)
gameSound?.move(D(hero.x-oldX,(hero.y-oldY)/.8))
let nearby=bodiesNear(hero.x,hero.y,pursuit.range).filter(o=>!o.dead&&contact(o))
let m=nearby[0]
if(!m)fury.queued=null
hero.strife=m?hinder(rules.battle.calm,a):Math.max(0,(hero.strife||0)-dt)
{const was=hero.hp;hero.hp=Math.min(a.hp,was+dt*recovery(a));tallyHeal('regen',hero.hp-was)}
for(let u of [hero,...timed()])if(!m||u!==hero&&!nearby.includes(u))disengage(u,u.clockLag||dt)
if(m){
if(strike(hero,a.raw.wind,1/a.rate,dt)){
hero.pace=.4/(1/a.rate-a.raw.wind) // the follow-through fills the rest of the interval
barbarianStrike(m,a)}
for(let foe of nearby){
if(foe.dead)continue // the others keep their pace when a companion falls
if(foe.stun>0){foe.wind=0;continue}
let calm=(foe.fury||0)<=rules.fury.after
foe.fury=(foe.fury||0)+dt
if(calm&&foe.fury>rules.fury.after)say(foe.name+' лютішає!')
const preparing=foe.wind
const landed=strike(foe,foeWindup(foe),foeInterval(foe),dt)
if(!preparing&&(foe.wind||landed))gameSound?.enemy(foe)
if(!landed)continue
if(rand()*100<evasion(a,foe)){miss(foe,hero);continue}
let blocked=rand()*100<a.block
hit(foe,hero,Math.round(takenDamage(a,foe,blocked)*rage(foe.fury)),false,blocked);if(hero.dead)break}}
cam+=(hero.y-cam)*Math.min(1,dt*6);cx+=(hero.x*(west?1:.94)-cx)*Math.min(1,dt*6)}
function pos(e){return [(e.clientX-W/2)/Z+cx,(e.clientY-H*.53)/Z+cam]}
// Keep native selection and the long-press magnifier off the movement surface only.
cv.addEventListener?.("touchstart",e=>{if(e.cancelable)e.preventDefault()},{passive:false})
cv.oncontextmenu=e=>e.preventDefault()
cv.onpointerdown=e=>{if(crossing?.menuOpen||modal||hero.dead)return;if(crossing)crossing.paused=false;cv.setPointerCapture(e.pointerId);let [x,y]=pos(e);joy={x:e.clientX,y:e.clientY,dx:0,dy:0,target:findTarget(x,y),drop:crossing?.queue&&groundHit(e.clientX,e.clientY)};goal=null}
cv.onpointermove=e=>{if(joy){let x=e.clientX-joy.x,y=e.clientY-joy.y;if(D(x,y)>6||joy.drag)Object.assign(joy,{dx:x,dy:y,drag:true})}}
cv.onpointerup=()=>{
 const tap=joy
 joy=null
 if(!tap||tap.drag||modal||hero.dead)return
 const index=tap.drop?pendingDrops.indexOf(tap.drop):-1
 if(index>=0&&dropTargets.some(b=>b.item===tap.drop)&&!mobs.includes(tap.target)){
   dropNotices.length=0;showDropNotice();inspectDrop(index)
 }else walkTo(tap.target)
};cv.onpointercancel=stop;onblur=stop
onkeydown=e=>{if(crossing?.journey&&crossing.menuOpen)return
if(modal){if(e.code==='Escape'&&(!loot||crossing?.queue))hide();return}if(crossing?.queue&&(e.code==='KeyQ'||e.code==='KeyR')){
 if(!e.repeat)chooseStrike(e.code==='KeyQ'?'cleave':'whirl')
 return
}
if(e.code==='KeyE'&&west&&storyHint())followStory();else if(e.code==='KeyL'&&crossing?.queue)reviewDrops();else if(e.code==='KeyJ'&&west)fieldJournal();else if(e.code==='KeyM')showMap();else if(e.code==='KeyI')bag();else if(e.code==='KeyC')stats();else{if(crossing)crossing.paused=false;keys[e.code]=1;goal=null}}
onkeyup=e=>delete keys[e.code]
function poly(col,...p){c.fillStyle=col;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()}
function oval(x,y,w,h,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill()}
function line(col,w,...p){c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()}
function label(str,x,y,size=13,col='white'){c.textAlign='center';c.font='bold '+size+'px system-ui';c.lineWidth=4;c.strokeStyle='#142835';c.strokeText(str,x,y);c.fillStyle=col;c.fillText(str,x,y)}
let seed=317;function R(){seed=seed*16807%2147483647;return seed/2147483647}
function rock(x,y,r){c.save();c.translate(x,y);c.scale(r,r);poly('#3b5269',-1,0,-.8,-.8,.22,-1.4,1,-.4,.9,0,0,.28);poly('#6d899c',-1,0,-.8,-.8,.22,-1.4,-.24,.04);poly('#e4f5f3',-.86,-.7,-.7,-1,.2,-1.45,.72,-1,.38,-.68,-.26,-.51);c.restore()}
function pine(x,y,r){c.save();c.translate(x,y);c.scale(r,r);poly('#557d9366',-26,3,108,-33,23,10);line('#42373b',9,0,1,0,-40)
for(let i=0;i<3;i++){let w=37-i*7,h=-15-i*25;poly('#123541',-w,h,0,h-56,w,h,6,h+12);poly('#226068',-w,h,0,h-56,-5,h+6);poly('#a4c6d4',-w,h-5,0,h-61,w,h-6,12,h-11,6,h-2,-8,h-9,-24+i*5,h);poly('#edf9f5',-w,h-5,0,h-61,7,h-21,-7,h-26,-13,h-13)}c.restore()}
const bg=document.createElement('canvas');bg.width=2400;bg.height=3000
function terrain(){let g=bg.getContext('2d');g.scale(2,2);g.translate(600,960);g.fillStyle='#6493a4';g.fillRect(-600,-960,1200,1500)
for(let i=0;i<600;i++){let x=R()*1200-600,y=R()*1500-960;g.fillStyle='#b6dee22b';g.fillRect(x,y,8+R()*70,1+R()*2)}
g.beginPath();for(let i=0;i<=48;i++){let t=i*Math.PI/24;g.lineTo(Math.sin(t)*(295+R()*60),-175+Math.cos(t)*(445+R()*45))}g.closePath();g.fillStyle='#43637a';g.lineWidth=22;g.strokeStyle='#36516a';g.stroke();g.clip();g.fillStyle='#c2dce5';g.fillRect(-400,-710,800,1110)
for(let i=0;i<850;i++){let x=R()*800-400,y=R()*1100-700;g.fillStyle=['#d3e9ef','#b4d1df','#e0f0ee','#aacada'][i%4];g.beginPath();g.moveTo(x,y);g.lineTo(x+100*R(),y-50*R());g.lineTo(x+170*R(),y+R()*28);g.fill()}
for(let y=200;y>-550;y-=4){let x=Math.sin(y/80)*49;g.fillStyle='#9fbcca';g.fillRect(x-39-R()*10,y,85+R()*10,6);g.fillStyle='#cedfe4';g.fillRect(x-22-R()*16,y,60+R()*10,6)}
for(let i=0;i<1600;i++){let x=R()*600-300,y=R()*930-645;g.fillStyle=i%2?'#7499ab88':'#f8fffe';g.fillRect(x,y,R()*7+1,R()*3+1)}
}terrain()
let trees=[];for(let y=-660;y<320;y+=32)for(let side of [-1,1])for(let i=0;i<3;i++){let x=side*(172+R()*46+i*47);if((x/345)**2+((y+165)/480)**2<1)trees.push([x,y,R()>.26?pine:rock,R()])}
for(let x=-155;x<175;x+=30)trees.push([x,-565+R()*38,pine,R()],[x,275+R()*24,pine,R()])
function camp(){c.save();c.translate(-92,96);poly('#754641',-47,4,-12,-53,23,-56,49,-4,2,12);poly('#c06840',-47,4,-12,-53,6,10);poly('#412e32',-34,6,-13,-38,-5,8);poly('#faf0da',-17,-49,23,-58,37,-33,14,-39,-6,-27);line('#513a35',4,-18,-64,8,12)
c.translate(48,4);oval(0,0,28,12,'#ddad71');for(let i=0;i<7;i++)rock(17*Math.cos(i*.9),8*Math.sin(i*.9),5)
for(let i=0;i<5;i++){let x=Math.sin(i*4)*9;poly(i%2?'#ffdf64':'#ff712b',x-6,0,x+3,-19-8*Math.sin(time*9+i),x+7,0);oval(x,-(time*26+i*8)%42,1,2,'#ffad32')}c.restore()}
// Local XY, counter-clockwise for the software renderer as well as WebGL.
function bossWindScale(u){
 if(!(u.wind>0&&u.duration>0)||u.dead||u.stun>0||u.spawn>0)return 0
 return stillAir?1:.79+.56*Math.min(1,u.wind/u.duration)
}
function bossSealFaces(warning=false){
 const faces=[],red=0xe52321,hot=0xff5432,deep=0xa20f24
 const point=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r]
 function tri(color,p,q,r){
  if((q[0]-p[0])*(r[1]-p[1])<(q[1]-p[1])*(r[0]-p[0]))[q,r]=[r,q]
  faces.push([color,p,q,r])
 }
 function arc(a,b,r,w,color){
  for(let i=0;i<8;i++){
   const t=a+(b-a)*i/8,u=a+(b-a)*(i+1)/8
   tri(color,point(t,r),point(u,r),point(t,r+w))
   tri(color,point(u,r),point(u,r+w),point(t,r+w))
  }
 }
 const step=Math.PI/3
 for(let i=0;i<6;i++){
  const a=i*step
  if(warning){
   const mid=a+step/2
   for(const side of [-1,1]){
    const wing=point(mid+side*.145,1)
    tri(0xb94d17,point(mid,.59),wing,point(mid,.88))
    tri(side>0?0xffc34c:0xffedab,point(mid,.62),wing,point(mid,.81))
   }
   arc(mid-.11,mid+.11,1.04,.035,0xffd576)
   continue
  }
  arc(a+.09,a+step-.09,.70,.04,red)
  arc(a+.18,a+step-.18,.74,.019,deep)
  arc(a-.39,a+.39,.48,.028,red)
  for(const s of [-1,1]){
   tri(s>0?red:hot,point(a,.56),point(a+s*.096,.76),point(a,1))
   tri(red,point(a+s*.06,.71),point(a+s*.21,.85),point(a+s*.11,.70))
   tri(hot,point(a+s*.027+step/2,.74),point(a+step/2,.85),point(a+step/2,.74))
  }
 }
 return faces
}
function hasBossSeal(u){
 return u!==hero&&!u.dead&&bossIds.includes(foeKeys[u.name])
}
function actor(u){let h=u===hero,b=u.i,sz=b?1.42:1,t=u.dead?Math.min(1,((u.delay||3)-u.dead)*1.4):0
c.save();c.translate(u.x,u.y)
if(u.spawn){c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.ellipse(0,0,48*u.spawn,20*u.spawn,0,0,7);c.stroke()}
if(t===1){if(!h)label('↻ '+Math.ceil(u.dead)+' с',0,0);c.restore();return}
oval(3,1,22*sz,8*sz,'#28445e60');c.save();c.scale(sz,sz);c.globalAlpha=1-t;c.rotate(t*1.55)
let swing=Math.sin(Math.PI*u.swing/.4)||0,step=h&&hero.walk?Math.sin(time*16)*4:0
c.translate(swing*u.dir*7,-Math.abs(step)*.55+Math.sin(time*3)*1.3)
if(h||b){
for(let side of [-1,1]){let x=side*9;line('#263042',10,x,-18,x+side*step,side*step);line('#533c37',7,x-5,side*step,x+5,side*step)}
poly(b?'#384f75':'#883b2e',-16,-39,-28,-5,-5,-12,13,-6,19,-38)
poly('#233442',-18,-39,0,-48,19,-36,13,-12,-12,-12)
poly(b?'#628bab':'#406071',-17,-36,0,-39,13,-32,0,-18,-13,-23)
line('#553a32',5,-13,-17,13,-17);line('#edb157',5,-3,-17,3,-17)
for(let side of [-1,1]){let x=side*19;line('#233448',10,x,-34,x+side*(3+swing*6),-17-swing*8);rock(x,-31,b?13:9)}
if(b){for(let i=-2;i<=2;i++){let x=i*9;poly('#68cbd6',x-7,-40,x*1.5,-67+Math.abs(i)*5,x+8,-43);poly('#d1ffff',x,-42,x*1.5,-67+Math.abs(i)*5,x+8,-43)}rock(0,-38,14);line('#8ffeff',4,-7,-42,7,-42)}
else{poly('#e68b33',-15,-40,-10,-56,2,-61,13,-53,15,-37,1,-32);poly('#ffca69',-15,-40,-10,-56,2,-61,0,-47);poly('#202e37',-8,-43,2,-51,10,-43,6,-36,-6,-36);line('#9de8ef',2,-4,-43,6,-43);poly('#f7ae3f',-13,-38,14,-36,0,-30,-23,-31,-35,-25+step,-28,-36)
c.save();c.translate(u.dir*20,-20);c.rotate(u.swing?u.angle+1.7-3.4*u.swing/.4:u.dir>0?-.9:4);line('#372e2b',5,-6,0,26+swing*12,0);c.translate(26+swing*12,0);poly('#233448',-5,4,-9,-13,10,-15,5,6);line('#e8fcff',3,-9,-13,10,-15);c.restore()}}
else if(u.kind==='bear'){
 oval(0,-23,30,23,'#593932')
 for(let i of [-1,1]){
   oval(i*15,-9,8,11,'#392826')
   oval(i*13,-44,6,6,'#352329')
 }
 oval(0,-34,18,15,'#774832');oval(0,-27,10,7,'#b58256');oval(0,-29,5,4,'#241c23')
}
else if(['goblin','troll','mage'].includes(u.kind))caveDweller(u)
else if(u.crowned){
 poly('#433965',-19,-28,0,-48,19,-28,11,-6,0,-15,-12,-4)
 poly('#ffd076',-18,-50,-8,-41,0,-54,8,-41,18,-50,12,-35,-12,-35)
 line('#86edff',4,-7,-29,7,-29)
}
else{c.scale(u.dir,1);for(let i of [-14,11])line('#323542',6,i,-14,i+3,0);poly('#4a4152',-36,-30,-19,-22,7,-30,23,-14,12,-6,-17,-7);poly('#956451',-20,-22,5,-32,21,-13,-6,-17);poly('#443846',2,-27,4,-44,16,-33,27,-41,29,-21,20,-11);poly('#eee0cb',6,-26,21,-20,32,-23,22,-12);line('#ff623e',3,13,-27,19,-26)}
if(u.flash)oval(0,-25,19,19,'#fff9');c.restore()
if(u.swing){c.strokeStyle=b?'#ff785a':'#fff3af';c.lineWidth=4;c.beginPath();c.arc(0,-21,44*sz,u.angle-1.2,u.angle+1.2);c.stroke()}
if(!u.dead){let y=b?-111:h?-75:-60;oval(0,y,0,0,'white');c.fillStyle='#1d2d39';c.fillRect(-31,y,62,7);c.fillStyle=h?'#52deb6':'#ed6551';c.fillRect(-29,y+2,58*u.hp/(u.max||calc().hp),3);label(h?Math.ceil(u.hp):u.name+' · '+Math.ceil(u.hp),0,y-5,12,b?'#ffb593':'white')}
c.restore()}
let render3d,impact=0,vx=0,vy=0
try{if(world.plan&&!world.halls)throw 'Location '+(world.id+1)+' has no scene yet';render3d=createScene()}catch(e){console.warn(e);$('scene').hidden=true}
function draw(dt){atlas($("radar"))
const a=calc()
if(render3d){
render3d(dt,hero.hp>0&&hero.hp*4<=a.hp);c.clearRect(0,0,W,H);c.save();c.translate(W/2,H*.53);c.scale(Z,Z);c.translate(-cx,-cam)
if(west)haunting(c,performance.now()/1000)
if(!world.halls&&crossing?.light)drawAir(c,performance.now()/1000)
if(!world.halls&&crossing?.pass&&Math.abs(cam-riverY)<H/Z*.55+150)riverGlints(c,performance.now()/1000)
if(!world.halls)tracks();if(goal){c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.ellipse(goal.x,goal.y,16,12,0,0,7);c.stroke()}
for(let u of [hero,...mobs]){
let h=u===hero,y=u.y-(h?68:u.raiser||u.kind==='troll'?78:u.kind==='bear'?82:u.i?94:53);if(!world.halls&&!h&&crossing?.mode==="snow"&&!u.wind&&u!==goal&&D(u.x-hero.x,u.y-hero.y)>165)continue
if(h&&mobs.some(m=>!m.dead&&D(m.x-u.x,m.y-u.y)<88))y=u.y+32
if(u.dead){if(!h&&!crossing?.combat)label('↻ '+Math.ceil(u.dead)+' с',u.x,u.y);continue}
if(u.wind&&!h){c.beginPath();c.ellipse(u.x,u.y,70,70,0,0,Math.PI*2);c.fillStyle='#b233192c';c.fill();c.strokeStyle='#da432a';c.lineWidth=3;c.beginPath();c.arc(u.x,u.y,70,-1.57,6.283*(1-u.wind/u.duration)-1.57);c.stroke()}
if(h&&u.trail?.length>1){
 c.save();c.lineCap='round'
 for(let i=1;i<u.trail.length;i++){
  let a=u.trail[i-1],p=u.trail[i],fade=clamp(1-(time-a.t)/.09,0,1)
  c.globalAlpha=.78*fade
  line('#ffe6aa',1+3*fade,a.x,a.y,p.x,p.y)
 }
 c.restore()
}
if(!h&&u.swing>.14){let f=(.4-u.swing)/.26;c.beginPath();c.arc(u.x,u.y-19,48,u.angle-1.6+f*2,u.angle+.1+f*2);c.lineWidth=4;c.strokeStyle=h?'#fff4b6':'#ff542a';c.stroke()}
if(crossing?.combat)continue
c.fillStyle='#142735';c.fillRect(u.x-31,y,62,7);c.fillStyle=h?'#4edda2':'#ff614c';c.fillRect(u.x-29,y+2,58*u.hp/(u.max||calc().hp),3)
label(h?Math.ceil(u.hp):u.name+' · '+Math.ceil(u.hp),u.x,y-5,12)
}
}else{
c.fillStyle='#6493a4';c.fillRect(0,0,W,H);c.save();c.translate(W/2,H*.53);c.scale(Z,Z);c.translate(-cx,-cam);if(world.plan)drawPlan();else{c.drawImage(bg,-600,-960,1200,1500)
for(let [x,y,f,r] of trees)if(Math.abs(y-cam)<H/Z*.7+150)f(x,y,f===pine?.6+r*.66:12+r*24)
for(let x of [-110,110]){rock(x,-345,25);line('#473638',5,x,-345,x,-417);poly('#a54336',x,-415,x+28,-408,x+20,-397,x+26,-389,x,-392)}
}
if(!world.halls)tracks();if(goal){c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.ellipse(goal.x,goal.y,19,9,0,0,7);c.stroke()}
for(const u of mobs)if(hasBossSeal(u)){
 c.save();c.translate(u.x,u.y);c.scale(54,43);if(!stillAir)c.rotate(-time*.12)
 const warning=bossWindScale(u)
 for(let layer=0;layer<=(warning?1:0);layer++){
 if(layer)c.scale(warning,warning)
 const faces=layer?(draw.windFaces??=bossSealFaces(true)):(draw.sealFaces??=bossSealFaces())
 for(const [color,p,q,r] of faces){
  c.fillStyle='#'+color.toString(16);c.beginPath();c.moveTo(...p);c.lineTo(...q);c.lineTo(...r);c.fill()
 }
 }
 c.restore()
}
for(let u of [...mobs,hero].sort((a,b)=>a.y-b.y))actor(u)
}drawHuntSigns();drawHealing();drawStrike();landmarks();drawCamp();if(west)storyMarker(c);if(!crossing?.combat||!render3d)for(let f of fx)label(f.txt,f.x,f.y-64*(.8-f.t),17,f.col)
c.restore()
if(render3d&&crossing?.combat)combatOverlay()
else if(crossing?.queue)drawGroundDrops(crossing.reserved?.slice()||[],x=>W/2+(x-cx)*Z,y=>H*.53+(y-cam)*Z,mobs.some(u=>!u.dead&&D(u.x-hero.x,u.y-hero.y)<70))
if(!crossing)for(let i=0;i<90;i++)oval((i*137+time*14)%W,(i*79+time*(18+i%16))%H,1+i%2,.95,'#ffffffaa')
if(joy?.drag){let l=D(joy.dx,joy.dy),r=Math.min(42/l,1);oval(joy.x,joy.y,49,49,'#10233355');oval(joy.x+joy.dx*r,joy.y+joy.dy*r,22,22,'#fff9')}
if(crossing?.queue)syncSets()
let h=$('hud'),v=crossing?.compact?compactVitals(s,hero.hp,a.hp,need(),crossing.queue?fury.value:0):`<div class="row"><b>Буревій · ${s.lv}</b><small>${world.name.toUpperCase()} · ${preview?"ТЕСТ":render3d?"3D":"2D"}</small></div><i><em style="width:${hero.hp/a.hp}%"></em></i><div class="row"><small>♥ ${Math.ceil(hero.hp)} / ${a.hp}</small><small>${s.xp} / ${need()} XP</small><small>${coinArt()} ${s.gold}</small></div>`
if(crossing?.queue)caption('bagCount',s.bag.length+'/36')
if(h.lastHUD!==v){h.innerHTML=v;h.lastHUD=v}
if(west?.valley)announceRegion(dt)
let hint=crossing?.paused?'Торкнись землі або рушай клавішами':hero.dead?'Ви загинули · повернення за '+Math.ceil(hero.dead)+' с':until>time?msg:mobs.some(m=>!m.dead&&D(hero.x-m.x,hero.y-m.y)<70)?'Автобій · відійди, щоб відступити':locationHint()?locationHint():hero.y>0?'Табір Вільних · торкнись мешканця чи скрині':hero.y< -875?'Крижана брама · небезпека':alertPack?'Зграя переслідує тебе':hero.y< -280?'Вовча улоговина':'Північна стежка · Іклан'
const prompt=west&&!mobs.some(u=>!u.dead&&D(u.x-hero.x,u.y-hero.y)<70)?storyHint():''
const hintNode=$("hint")
if(crossing?.queue)hintNode.hidden=showTechniques()
if(huntMessages.length&&!hintNode.hidden&&!hero.dead&&!prompt&&!crossing?.paused&&time>=until){hint=huntMessages.shift();say(hint)}
const nextHint=prompt?"quest:"+prompt:hint
if(hintNode.lastHint!==nextHint){
 hintNode.lastHint=nextHint
 hintNode.innerHTML=prompt?'<button onclick="followStory()">➤ '+prompt+'</button>':'<span>'+hint+'</span>'
}
if(hero.dead&&hero.dead<2.5){c.save();c.globalAlpha*=clamp((2.5-hero.dead)/.38,0,1);c.fillStyle='#30172775';c.fillRect(0,0,W,H);label('ВИ ЗАГИНУЛИ',W/2,H*.4,26,'#ffac94');c.restore()}
function caption(id,str){let el=$(id);if(el.textContent!==str)el.textContent=str}
caption('statBtn','Герой'+(s.points?' +'+s.points:''))
caption('bagBtn','Рюкзак '+s.bag.length+'/36')
caption('hunt','➤ Маршрут')}
if(crossing?.queue)$('gearButton').hidden=false
if(refunded){try{draw(0)}catch{}
openPanel('Нові правила бою','<p>Твій рівень і речі збережено. Очки характеристик повернуто: <b>'+refunded+'</b>. Розподіли їх заново.</p><p><small>Темп атак, швидкість і вампіризм тепер дають лише речі. Вороги ростуть разом із тобою.</small></p><button onclick="hide();stats()">Розподілити</button><button class="sub" onclick="hide()">Пізніше</button>',false);save()}
if(crossing&&document.querySelector)crossingMenu()
if(document.querySelector)gameSound=installSound(document.querySelector("#fieldMenu")||document.querySelector(crossing?"body > nav":"body > footer"))
if(crossing?.journey&&document.querySelector)installFlasks()
// Three registers its restore handler when creating the renderer. Verify a
// fresh frame after that handler, without advancing the simulation.
function guardDisplay(canvas){
 let panel,message,resume,reload,ready=false
 function visibility(){
  loop.hidden=document.hidden
  last=null
  if(loop.hidden)stop()
  else if(loop.blocked&&!ready)probe()
 }
 document.addEventListener('visibilitychange',visibility)
 loop.hidden=document.hidden
 function probe(){
  if(loop.hidden||!loop.blocked)return
  try{
   const gl=canvas.getContext('webgl2')
   if(!gl||gl.isContextLost())return
   if(render3d)render3d(0)
   else draw(0)
   if(gl.isContextLost())return
   ready=true
   message.textContent='Зображення відновлено. Гра на паузі.'
   resume.hidden=false
   reload.hidden=true
   resume.focus()
  }catch{
   message.textContent='Не вдалося відновити зображення. Гра на паузі.'
  }
 }
 function lost(e){
  e.preventDefault()
  ready=false
  loop.blocked=true
  stop()
  gameSound?.refresh()
  if(!panel){
   panel=document.createElement('dialog')
   panel.id='displayPause'
   panel.setAttribute('aria-label','Гра на паузі')
   panel.innerHTML='<h2>Гра на паузі</h2><p role="status"></p><button>Продовжити</button><button>Перезавантажити гру</button>'
   document.body.append(panel)
   message=panel.querySelector('p')
   ;[resume,reload]=panel.querySelectorAll('button')
   panel.oncancel=e=>e.preventDefault()
   resume.onclick=()=>{
    if(!ready||loop.hidden)return
    panel.close()
    loop.blocked=false
    last=null
    gameSound?.refresh()
   }
   reload.onclick=()=>{
    if(journeyKey&&!save()){message.textContent=saveIssue;return}
    location.reload()
   }
  }
  resume.hidden=true
  reload.hidden=false
  message.textContent='Зникло зображення. Чекаємо на відновлення…'
  if(!panel.open)panel.showModal()
  if(journeyKey&&!save())message.textContent=saveIssue
 }
 canvas.addEventListener('webglcontextlost',lost)
 canvas.addEventListener('webglcontextrestored',probe)
 window.addEventListener('keydown',e=>{
  if(loop.blocked)e.stopPropagation()
 },true)
}
if(document.body&&$('scene')?.addEventListener)guardDisplay($('scene'))
// Slow frames are played in short steps, so the clock of the fight does not depend on the frame rate.
function loop(t){
 if(loop.blocked||loop.hidden){last=null;requestAnimationFrame(loop);return}
 let dt=last===null?0:Math.min(.2,(t-last)/1000);last=t;if(!modal&&!crossing?.menuOpen){if(impact>0){let slow=Math.min(dt,impact);impact-=slow;dt-=slow*.69}if(!crossing?.paused)for(let n=Math.ceil(dt/.034-1e-6),k=n;k>0&&!modal&&!crossing?.menuOpen;k--)tick(dt/n);draw(dt);if(!modal)crossing?.sample?.(t)}requestAnimationFrame(loop)}
requestAnimationFrame(loop)

// Direct links for reviewing each live sheet in the disposable camp.
if(crossing?.queue&&crossing.view==='free'){
 const sheet=new URLSearchParams(location.search).get('sheet')
 if(['hero','gear','smith','shop','vault','compare'].includes(sheet))draw(.016)
 if(sheet==='loot'){
   const samples=[{j:0,q:3,n:9},{j:4,q:5,n:12,storm:true},{j:3,q:1,n:5}]
   samples.forEach((o,i)=>{
     pendingDrops.push(o)
     markDrop(o,{x:hero.x+[-90,83,0][i],y:hero.y+[-168,-152,142][i]})
   })
   refreshDrops();crossing.paused=false
 }
 if(sheet==='compare')compareExample()
 if(sheet==='smith'&&new URLSearchParams(location.search).get('demo')==='forge'){s.gold=80;s.eq[0]={j:0,q:2,n:6,plus:1};s.eq[1]={j:1,q:1,n:5,wear:35}}
 if(sheet==='smith')smith()
 if(sheet==='shop'&&new URLSearchParams(location.search).get('demo')==='trade')s.gold=80
 if(sheet==='shop')shop()
 if(sheet==='vault'&&new URLSearchParams(location.search).get('demo')==='vault'){
   s.bag=[{j:0,q:4,n:9},{j:2,q:2,n:7},{j:3,q:1,n:6}]
   s.storage=Array.from({length:15},(_,i)=>({...stock[i%stock.length],q:i%4,n:4+i%6}))
 }
 if(sheet==='vault')vault()
 if(sheet==='hero')openCharacter()
 if(sheet==='gear'&&new URLSearchParams(location.search).get('demo')==='protect'){
   s.bag=[{j:0,q:3,n:9,protected:true},{j:0,q:3,n:9},{j:3,q:1,n:5}]
   openInventory(false)
 }else if(sheet==='gear')openInventory(true)
}
