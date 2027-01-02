// CORE-04. Locations: borders, river, camp, enemies, gates. Combat numbers live in rules.js.
// The usual outer frame is x ±354, y −1180…365. An interior may widen it with frame: x0,y0,x1,y1.
// How much stronger the mage's guard is than the same enemies in the corridors.
const squad=1.35
// Patrols walk these loops point by point; every leg is a clear straight line.
const pondWalk=[[-530,-310],[-775,-310],[-775,-430],[-700,-535],[-640,-535],[-640,-860],[-640,-535],[-530,-460]]
const boneWalk=[[550,-280],[815,-280],[815,-565],[670,-565],[670,-880],[670,-565],[540,-565]]
const worlds=[
 {id:0,name:'Крижаний перевал',home:[0,80],
  river:{y:-755,crossings:[[0,40]]},pack:{x:-95,y:-565,rx:120,ry:60},
  // The north gate stays shut until location 2 has its own scene: set open to true.
  gates:[{x:-50,y:-1145,line:true,to:1,open:false,name:'Брама до Чорнолісу'}]},
 {id:1,name:'Чорноліс',plan:true,home:[0,235],
  river:{y:-400,crossings:[[-70,42],[262,46]]},pack:{x:110,y:-690,rx:75,ry:45},
  gates:[{x:0,y:325,line:true,to:0,open:true,name:'Брама до перевалу'}],
  foes:[
   {name:'Рись',x:105,y:-115},
   {name:'Полісун',x:-70,y:-1075,i:1},
   {name:'Сіроманець',pack:true,leader:true},{name:'Вовкулака',pack:true},{name:'Вовкулака',pack:true},
   {name:'Ведмідь',x:-215,y:-235,kind:'boar'},
   {name:'Мара',x:-165,y:-605,kind:'spirit'},
   {name:'Кам’яний сторож',x:225,y:-915,kind:'knight'}],
  boxes:[{id:0,name:'Моя скриня',x:95,y:215},{id:27,gold:100,x:-322,y:-318},{id:28,gold:125,x:325,y:-600},{id:29,gold:150,x:318,y:-1035}],
  solids:[[0,158,24],[-120,150,42],[-20,-215,34],[190,-265,38],[-325,-120,40],[-40,-545,30],[290,-760,36],[-110,-820,40],[60,-900,34],[-290,-960,46],[150,-1110,40]],
  routes:[['Стоянка','Вогнище · скриня · брама',[0,120]],['Галявина','Рись · легкий бій',0],['Барліг','Ведмідь',5],
   ['Брід','Переправа до зграї та Мари',[-70,-400]],['Колода','Переправа до сторожа',[262,-400]],
   ['Мокра балка','Мара',6],['Вовче урочище','Сіроманець і двоє вовкулак',2],['Кам’яне коло','Кам’яний сторож',7],['Серце лісу','Полісун · смертельна загроза',1]],
  spots:[['Барліг',-215,-235,110],['Брід',-70,-400,60],['Колода',262,-400,60],['Мокра балка',-165,-605,105],['Вовче урочище',110,-690,170],['Кам’яне коло',225,-915,120],['Серце лісу',-70,-1075,150]]},
 // An interior: reached without a page reload, walls instead of a river, no camp. Halls are x0,y0,x1,y1.
 {id:2,name:'Гоблінські нори',plan:true,zone:4,home:[0,250],frame:[-880,-1180,880,365],
  halls:[[-110,150,110,335],[-52,-330,52,170],[-160,-440,160,-300],
   [-330,-428,-140,-322],[-330,-740,-226,-330],[-345,-915,-190,-725],
   [140,-428,330,-322],[226,-330,330,-60],[180,-90,345,95],
   [-52,-860,52,-430],[-85,-1165,330,-845],
   // West ring: crossroads, mushroom pond, kennels, back door of the thieves' den.
   [-470,-428,-310,-322],[-820,-560,-450,-250],[-690,-820,-590,-540],[-800,-1130,-470,-800],[-490,-905,-325,-810],
   // East ring: crossroads, bone hall, sentry post, old store. North of it the mine and the side door of the throne hall.
   [310,-428,520,-322],[500,-600,860,-230],[640,-250,740,-90],[540,-110,800,130],[325,-60,560,40],
   [620,-860,720,-580],[540,-1100,840,-840],[310,-1000,560,-900],
   // A quiet nook off the main corridor.
   [-300,-130,-32,-30],[-440,-170,-270,40]],
  gates:[{x:0,y:312,line:true,to:0,when:()=>true,name:'Вихід на перевал'}],
  foes:[
   {name:'Гоблін',kind:'goblin',x:5,y:-75},{name:'Гоблін',kind:'goblin',x:-15,y:-235},
   {name:'Гоблін',kind:'goblin',x:-278,y:-520},
   {name:'Гоблін-злодій',kind:'goblin',thief:true,loot:2,band:'thieves',x:-262,y:-800},{name:'Гоблін',kind:'goblin',band:'thieves',x:-300,y:-765},
   {name:'Троль',kind:'troll',x:278,y:-25},
   // The mage goes first: whoever reaches him strikes him, not his guard.
   {name:'Троль-маг',kind:'mage',raiser:true,still:true,loot:1,band:'trolls',might:squad,rest:300,x:150,y:-1115},
   {name:'Гоблін',kind:'goblin',raisable:true,band:'trolls',might:squad,rest:300,x:20,y:-925},{name:'Гоблін',kind:'goblin',raisable:true,band:'trolls',might:squad,rest:300,x:95,y:-905},{name:'Гоблін',kind:'goblin',raisable:true,band:'trolls',might:squad,rest:300,x:180,y:-925},
   {name:'Троль',kind:'troll',band:'trolls',might:squad,rest:300,x:70,y:-1015},{name:'Троль',kind:'troll',band:'trolls',might:squad,rest:300,x:215,y:-1015},
   // New enemies only after the first twelve: their place in the list is their name in the respawn clock.
   {name:'Гоблін',kind:'goblin',band:'pond',x:-530,y:-310,route:pondWalk},{name:'Гоблін',kind:'goblin',band:'pond',x:-506,y:-286,offset:[24,24],route:pondWalk},
   {name:'Троль',kind:'troll',band:'kennel',x:-690,y:-1040},{name:'Гоблін',kind:'goblin',band:'gate',x:-540,y:-870},
   {name:'Гоблін',kind:'goblin',band:'bones',x:550,y:-280,route:boneWalk},{name:'Гоблін',kind:'goblin',band:'bones',x:574,y:-256,offset:[24,24],route:boneWalk},
   {name:'Троль',kind:'troll',band:'mine',x:770,y:-930},{name:'Гоблін',kind:'goblin',band:'post',x:690,y:20},{name:'Гоблін',kind:'goblin',band:'nook',x:-360,y:-85}],
  boxes:[{id:21,gold:120,x:320,y:70},{id:22,gold:400,x:295,y:-1140},
   {id:23,gold:80,x:-770,y:-1095},{id:24,gold:100,x:810,y:-1065},{id:25,gold:80,x:770,y:98},{id:26,gold:60,x:-410,y:8}],
  solids:[[-60,-372,16],[75,-400,18],[-640,-405,72,'pond'],[-762,-508,18],[-508,-508,18],[-545,-1000,22],
   ...[-500,-415,-330].flatMap(y=>[[590,y,14,'rib'],[770,y,14,'rib']]),[590,-1050,22,'cart']],
  routes:[['Вихід','Назад на перевал',[0,280]],['Роздоріжжя','Три коридори',[0,-360]],['Західний коридор','Лігво злодіїв',[-268,-690]],['Східний коридор','Самотній троль і скриня',[278,-130]],['Північний коридор','Рев. Дуже небезпечно',[0,-790]],
   ['Грибний став','Обхід до лігва злодіїв',[-530,-330]],['Псарня','Троль і скриня',[-640,-880]],['Зала кісток','Гоблінський патруль',[680,-270]],['Стара копальня','Бічний хід до тронного залу',[670,-880]],['Вартівня','Кільцевий обхід через комору',[600,0]],['Закапелок','Тиха схованка',[-300,-80]]],
  spots:[['Вихід',0,312,70],['Роздоріжжя',0,-370,120],['Лігво злодіїв',-268,-820,110],['Стара комора',265,10,110],['Тронний зал',120,-1010,240],
   ['Грибний став',-640,-405,185],['Псарня',-640,-965,170],['Зала кісток',680,-415,190],['Копальня',690,-970,155],['Вартівня',670,10,135],['Закапелок',-355,-65,105]]}
]
// The dungeon door on the pass exists where Codex's sealed gate stands.
if(west)worlds[0].gates.push({x:sealedGate[0],y:sealedGate[1]+30,line:true,to:2,when:()=>!!west&&dungeonOpen(),name:'Вхід у підземелля'})
if(west)worlds[0].river.crossings.push([west.bridge,40])
if(west?.ford)worlds[0].river.crossings.push([west.ford,40])
const river={half:35,bank:37}
if(crossing?.pass)worlds[0].river.section=riverSection
const sectionAt=x=>world.river.section?.(x)||{y:world.river.y,half:river.half}
// ?preview=2&lv=15 — a disposable hero in a location that has no scene yet. The real save is never read or written.
const preview=crossing?null:(q=>worlds[q.get('preview')-1]?{place:q.get('preview')-1,lv:Math.min(rules.cap,Math.max(1,Math.round(+q.get('lv'))||15))}:null)(new URLSearchParams(globalThis.location?.search||''))
const saveKey=preview?'bur1_preview':'bur1'
let world=worlds[0]
const zoneOf=id=>worlds[id].zone??id
const isOpen=g=>g.when?g.when():preview||g.open&&!crossing
const gates=()=>world.gates.filter(isOpen)

function previewHero(lv=preview.lv,place=preview.place){
 const points=3*(lv-1),n=Math.floor(points/3)
 return {a:[n,n,0,0,points-2*n,0],eq:lv<2?Array(6).fill(null):[0,1,2,3,4,5].map(j=>({j,q:2,n:Math.round(itemPower(lv)*rules.item.quality[2]),level:lv,pre:[4,3,3,4,0,3][j],post:[4,1,1,1,0,1][j]})),
  bag:[],lv,xp:0,points:0,gold:0,k:0,deaths:0,boss:0,v:2,place,...(place===2?{quests:{book:2}}:{})}
}
// Called once, right after the save is read.
function enterWorld(){
 const next=worlds[s.place||0]
 // A shut or unknown location sends the hero to the pass.
 world=!crossing&&next&&(preview||!next.id||worlds[0].gates.some(g=>g.to===next.id&&g.open))?next:worlds[0]
 ;[atlasY,atlasScale]=atlasView(world.frame)
 if(crossing)return
 s.place=world.id
}
function settle(){
 const p=world.pack||{x:0,y:0}
 mobs=world.foes.map(o=>({...p,i:0,cd:0,dir:1,...o}))
 mobs.filter(o=>o.pack).forEach((o,i)=>{o.x=p.x+[0,-52,52][i];o.y=p.y+(i?47:0)})
 people.length=tents.length=0
 boxes.splice(0,boxes.length,...world.boxes.map(b=>({...b,line:true})))
 solids.splice(0,solids.length,...world.solids,...boxes.map(b=>[b.x,b.y,20]))
}
// Hero in the camp, or at the gate he came through, with the health he had there.
function placeHero(){
 ;[hero.x,hero.y]=world.home
 const from=s.arrival;delete s.arrival
 if(from){
  const g=world.gates.find(g=>g.to===from.from)
  if(g){hero.x=g.x;hero.y=g.y+(g.y>0?-45:45)}
  hero.hp=clamp(from.hp||1,1,calc().hp)
 }
 cx=hero.x*.94;cam=hero.y
 if(from)save() // the crossing counts once
}

// The respawn clock keeps running while the page is closed or the hero is in another location.
// An enemy is known by his kind and his home: a new one in the list does not take his place. Records before CORE-15 gave the number in the list.
// Those who have no home written are remembered where they first stood: restoreDown() looks before anybody has moved.
const lairs=new WeakMap,lairOf=u=>{if(!lairs.has(u))lairs.set(u,(u.home||[u.x,u.y]).map(Math.round).join());return lairs.get(u)}
const downKey=u=>world.id+':'+foeKeys[u.name]+'@'+lairOf(u),oldDownKey=u=>world.id+':'+mobs.indexOf(u)
function markDown(u){
 if(u.bell||u.silver)return
 const now=Date.now()
 s.down=Object.fromEntries(Object.entries(s.down||{}).filter(([,t])=>t>now))
 s.down[downKey(u)]=now+u.delay*1000
}
function restoreDown(){
 mobs.forEach(lairOf)
 for(const u of mobs){
  if(u.bell||u.silver){
    const won=u.bell?west.bell.silent:west.tracking.won
    if(won&&s.hunts?.[quarryOf(u)]?.left===0){riseQuarry(u);u.spawn=0}
    else{u.dead=won?1:0;u.hp=won?0:u.max}
    continue
  }
  const left=((s.down?.[downKey(u)]??s.down?.[oldDownKey(u)])-Date.now())/1000
  if(left>0){u.dead=Math.min(left,u.delay);u.hp=0}
 }
}

// River and gates.
function wet(x,y){
 if(!world.river)return false
 const bank=sectionAt(x)
 return Math.abs(y-bank.y)<bank.half&&!world.river.crossings.some(([a,w])=>Math.abs(x-a)<=w)
}
function stayDry(oldY,oldX=hero.x){
 if(!wet(hero.x,hero.y))return
 if(!wet(hero.x,oldY)){hero.y=oldY;return}
 if(!wet(oldX,hero.y)){hero.x=oldX;return}
 hero.x=oldX;hero.y=oldY
}
function gatePanel(g){
 const next=worlds[g.to],level=rules.zones[zoneOf(g.to)].min,weak=s.lv<level
 openPanel(g.name,'<p>За брамою — <b>'+next.name+'</b>.</p>'+(g.to===2?'<p>З темряви тягне димом і сирою шкірою. Десь у глибині щось реве.</p>':weak?'<p style="color:#ffa591">Там вороги '+level+' рівня, а в тебе '+s.lv+'. Один удар може стати останнім.</p>':'<p>Вороги твого рівня.</p>')+
  '<button onclick="passGate('+g.to+')">'+(weak?'Усе одно йти':'Увійти')+'</button><button class="sub" onclick="hide()">Лишитися</button>')
}
function passGate(to){
 if(hero.dead||!gates().some(g=>g.to===to&&D(g.x-hero.x,g.y-hero.y)<75))return
 if(to===2||outside)return passInside(to)
 s.arrival={from:world.id,hp:hero.hp};s.place=to;save()
 globalThis.location.reload()
}
function drawGates(){for(const g of gates())label('➤ '+g.name,g.x,g.y-30,12,'#ffe098')}
function worldHint(){
 const spot=(world.spots||[]).find(([,x,y,r])=>D(hero.x-x,hero.y-y)<r)
 return spot?spot[0]:hero.y>campLine()?'Стоянка · торкнись скрині чи брами':alertPack?'Зграя переслідує тебе':world.name
}

// Flat plan shown until the location gets its scene. Not final art.
function drawPlan(){
 if(world.halls)return drawHalls()
 c.fillStyle='#1b2a26';c.fillRect(-1500,-2200,3000,3600)
 c.fillStyle='#2c463b';c.fillRect(-354,-1180,708,1545)
 c.fillStyle='#4b5a3f';c.fillRect(-354,pursuit.camp,708,365-pursuit.camp)
 c.fillStyle='#2f6a83';c.fillRect(-354,world.river.y-river.half,708,river.half*2)
 for(const [x,w] of world.river.crossings){c.fillStyle='#a58358';c.fillRect(x-w,world.river.y-river.half-4,w*2,river.half*2+8)}
 for(const [x,y,r] of world.solids)oval(x,y,r,r,'#53605a')
 oval(0,158,13,10,'#ff9a3c')
 for(const b of boxes){c.fillStyle='#b98a4b';c.fillRect(b.x-13,b.y-10,26,20)}
 for(const g of world.gates){c.fillStyle='#d9c48c';c.fillRect(g.x-26,g.y-8,52,14)}
}
function planMap(g,X,Y,z){
 if(world.halls){
  g.fillStyle='#4a4650';for(const [a,b,x,y] of world.halls)g.fillRect(X(a),Y(b),(x-a)*z,(y-b)*z)
  for(const [x,y,r,kind] of world.solids){g.beginPath();g.arc(X(x),Y(y),r*z,0,7);g.fillStyle=kind==='pond'?'#2c7f8c':'#2b2733';g.fill()}
  return
 }
 g.fillStyle='#2c463b';g.fillRect(X(-354),Y(-1180),708*z,1545*z)
 g.fillStyle='#4b5a3f';g.fillRect(X(-354),Y(pursuit.camp),708*z,(365-pursuit.camp)*z)
 g.fillStyle='#2f6a83';g.fillRect(X(-354),Y(world.river.y-river.half),708*z,river.half*2*z)
 for(const [x,w] of world.river.crossings){g.fillStyle='#c39b66';g.fillRect(X(x-w),Y(world.river.y-river.half),w*2*z,river.half*2*z)}
 for(const [x,y,r] of world.solids){g.beginPath();g.arc(X(x),Y(y),r*z,0,7);g.fillStyle='#53605a';g.fill()}
}

// Interiors. The outer world waits in memory, so nothing outside is rebuilt or lost.
let outside=null
const campLine=()=>world.halls?Infinity:pursuit.camp
const onFloor=(x,y)=>world.halls.some(([a,b,p,q])=>x>=a&&x<=p&&y>=b&&y<=q)
// The body must fit from every side; joined halls count as one floor, so a doorway is never a seam.
const inHalls=(x,y,m=14)=>!world.halls||onFloor(x,y)&&(!m||[[m,0],[-m,0],[0,m],[0,-m]].every(([i,j])=>onFloor(x+i,y+j)))
function clearSight(x0,y0,x1,y1){
 for(let i=1;i<10;i++)if(!inHalls(x0+(x1-x0)*i/10,y0+(y1-y0)*i/10,0))return false
 return true
}
function stayInside(u,x0,y0){
 if(inHalls(u.x,u.y))return
 const {x,y}=u
 if(inHalls(x,y0)){u.y=y0;return}
 if(inHalls(x0,y)){u.x=x0;return}
 if(inHalls(x0,y0)){u.x=x0;u.y=y0}
}
function passInside(to){
 hide();stop()
 if(outside)comeOut();else goIn(to)
 vx=vy=0;fx=[];fury.pulse=null;prints=[];hero.wind=0;alertPack=false
 cx=hero.x*(west?1:.94);cam=hero.y
 ;[atlasY,atlasScale]=atlasView(world.frame);terrainCache=null
 $('scene').hidden=!render3d
 gameSound?.transition()
 save();say(world.name)
}
function goIn(to){
 outside={world,west,mobs,render3d,time,x:hero.x,y:hero.y,lists:[people,tents,boxes,solids].map(l=>[...l])}
 world=worlds[to];west=null;render3d=null
 settle()
 for(const u of mobs)fitFoe(u,true)
 restoreDown()
 if(outside.render3d?.renderer?.info){
   try{render3d=createScene(outside.render3d.renderer)}
   catch(e){console.warn(e)}
 }
 ;[hero.x,hero.y]=world.home
}
function comeOut(){
 render3d?.dispose?.()
 const o=outside;outside=null
 ;({world,west,mobs,render3d}=o)
 ;[people,tents,boxes,solids].forEach((l,i)=>l.splice(0,l.length,...o.lists[i]))
 for(const u of mobs){fitFoe(u);if(u.dead)u.dead=Math.max(.01,u.dead-(time-o.time))}
 hero.x=sealedGate[0];hero.y=sealedGate[1]+95
}
// The troll mage. While he lives, one fallen goblin of his band stands up every ten seconds.
function chant(span){
 for(const m of acting()){
  if(!m.raiser||m.dead){if(m.raiser)m.chant=0;continue}
  const dt=m.lag||span,fallen=ofBand(m.band).filter(o=>o.raisable&&o.dead)
  if(!fallen.length){m.chant=0;continue}
  m.chant=(m.chant||0)+dt
  if(m.chant<rules.raise)continue
  m.chant=0;m.swing=.4
  // The one who has been down the longest.
  const u=fallen.sort((a,b)=>a.dead-b.dead)[0]
  Object.assign(u,{dead:0,hp:u.max,raised:true,spawn:.8,fury:0,wind:0,cd:.6,reward:0,state:'idle'})
  standClear(u)
  // His respawn mark stays: leaving and returning must not turn a raised goblin into a fresh one.
  fx.push({x:u.x,y:u.y-60,t:.8,txt:'Повстань!',col:'#d7a6ff'})
 }
}

function drawHalls(){
 c.fillStyle='#100f16';c.fillRect(-1500,-2200,3000,3600)
 for(const [a,b,x,y] of world.halls){c.fillStyle='#2b2733';c.fillRect(a-9,b-9,x-a+18,y-b+18)}
 for(const [a,b,x,y] of world.halls){c.fillStyle='#4a4650';c.fillRect(a,b,x-a,y-b)}
 for(const [x,y,r,kind] of world.solids)oval(x,y,r,r,kind==='pond'?'#2c7f8c':kind==='rib'?'#cbbfa2':'#6a6470')
 for(const b of boxes){c.fillStyle='#b98a4b';c.fillRect(b.x-13,b.y-10,26,20)}
 for(const g of world.gates){c.fillStyle='#d9c48c';c.fillRect(g.x-26,g.y-8,52,14)}
}
// Placeholder figures for the flat plan.
function caveDweller(u){
 const big=u.kind!=='goblin',k=big?1.35:.85
 c.scale(k,k)
 const skin=u.kind==='goblin'?'#7f9a4c':u.kind==='mage'?'#7b6a9c':'#6f7d78'
 for(const i of [-1,1])oval(i*7,-6,5,8,'#2c2a2c')
 oval(0,-22,big?17:12,17,skin);oval(0,-42,10,9,skin)
 if(!big)for(const i of [-1,1])poly(skin,i*8,-44,i*21,-50,i*9,-38)
 for(const i of [-1,1])oval(i*4,-43,1.8,1.8,u.thief?'#ff6a4a':'#ffd86a')
 if(u.kind==='mage'){line('#8a6a45',4,20,-2,20,-62);oval(20,-66,6,6,'#c78bff')}
 else if(big)line('#5b4634',8,18,-14,30,-46)
}
