// CORE-04. Locations: borders, river, camp, enemies, gates. Combat numbers live in rules.js.
// Every location shares the outer frame x ±354, y −1180…365, so maps and paths work the same way.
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
  boxes:[{id:0,name:'Моя скриня',x:95,y:215},{id:4,x:-322,y:-318},{id:5,x:325,y:-600},{id:6,x:318,y:-1035}],
  solids:[[0,158,24],[-120,150,42],[-20,-215,34],[190,-265,38],[-325,-120,40],[-40,-545,30],[290,-760,36],[-110,-820,40],[60,-900,34],[-290,-960,46],[150,-1110,40]],
  routes:[['Стоянка','Вогнище · скриня · брама',[0,120]],['Галявина','Рись · легкий бій',0],['Барліг','Ведмідь',5],
   ['Брід','Переправа до зграї та Мари',[-70,-400]],['Колода','Переправа до сторожа',[262,-400]],
   ['Мокра балка','Мара',6],['Вовче урочище','Сіроманець і двоє вовкулак',2],['Кам’яне коло','Кам’яний сторож',7],['Серце лісу','Полісун · смертельна загроза',1]],
  spots:[['Барліг',-215,-235,110],['Брід',-70,-400,60],['Колода',262,-400,60],['Мокра балка',-165,-605,105],['Вовче урочище',110,-690,170],['Кам’яне коло',225,-915,120],['Серце лісу',-70,-1075,150]]}
]
if(west)worlds[0].river.crossings.push([west.bridge,40])
const river={half:35,bank:37}
// ?preview=2&lv=15 — a disposable hero in a location that has no scene yet. The real save is never read or written.
const preview=crossing?null:(q=>worlds[q.get('preview')-1]?{place:q.get('preview')-1,lv:Math.min(rules.cap,Math.max(1,Math.round(+q.get('lv'))||15))}:null)(new URLSearchParams(globalThis.location?.search||''))
const saveKey=preview?'bur1_preview':'bur1'
let world=worlds[0]
const isOpen=g=>preview||g.open&&!crossing
const gates=()=>world.gates.filter(isOpen)

function previewHero(){
 const lv=preview.lv,points=3*(lv-1),n=Math.floor(points/3)
 return {a:[n,n,0,0,points-2*n,0],eq:lv<2?Array(6).fill(null):[0,1,2,3,4,5].map(j=>({j,q:2,n:Math.round(itemPower(lv)*rules.item.quality[2]),level:lv,pre:[4,3,3,4,0,3][j],post:[4,1,1,1,0,1][j]})),
  bag:[],lv,xp:0,points:0,gold:0,k:0,deaths:0,boss:0,v:2,place:preview.place}
}
// Called once, right after the save is read.
function enterWorld(){
 const next=worlds[s.place||0]
 // A shut or unknown location sends the hero to the pass.
 world=!crossing&&next&&(preview||!next.id||worlds[0].gates.some(g=>g.to===next.id&&g.open))?next:worlds[0]
 if(crossing)return
 s.place=world.id
}
function settle(){
 const p=world.pack
 mobs=world.foes.map(o=>({x:p.x,y:p.y,i:0,cd:0,dir:1,...o}))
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
const downKey=u=>world.id+':'+mobs.indexOf(u)
function markDown(u){
 const now=Date.now()
 s.down=Object.fromEntries(Object.entries(s.down||{}).filter(([,t])=>t>now))
 s.down[downKey(u)]=now+u.delay*1000
}
function restoreDown(){
 for(const u of mobs){
  const left=((s.down||{})[downKey(u)]-Date.now())/1000
  if(left>0){u.dead=Math.min(left,u.delay);u.hp=0}
 }
}

// River and gates.
const wet=(x,y)=>Math.abs(y-world.river.y)<river.half&&!world.river.crossings.some(([a,w])=>Math.abs(x-a)<=w)
function stayDry(oldY){
 if(!wet(hero.x,hero.y))return
 if(Math.abs(oldY-world.river.y)>=river.half){hero.y=oldY;return}
 const [a,w]=world.river.crossings.reduce((p,q)=>Math.abs(q[0]-hero.x)-q[1]<Math.abs(p[0]-hero.x)-p[1]?q:p)
 hero.x=clamp(hero.x,a-w,a+w)
}
function gatePanel(g){
 const next=worlds[g.to],level=rules.zones[g.to].min,weak=s.lv<level
 openPanel(g.name,'<p>За брамою — <b>'+next.name+'</b>.</p>'+(weak?'<p style="color:#ffa591">Там вороги '+level+' рівня, а в тебе '+s.lv+'. Один удар може стати останнім.</p>':'<p>Вороги твого рівня.</p>')+
  '<button onclick="passGate('+g.to+')">'+(weak?'Усе одно йти':'Увійти')+'</button><button class="sub" onclick="hide()">Лишитися</button>')
}
function passGate(to){
 if(hero.dead||!gates().some(g=>g.to===to&&D(g.x-hero.x,g.y-hero.y)<75))return
 s.arrival={from:world.id,hp:hero.hp};s.place=to;save()
 globalThis.location.reload()
}
function drawGates(){for(const g of gates())label('◇ '+g.name,g.x,g.y-30,12,'#ffe098')}
function worldHint(){
 const spot=(world.spots||[]).find(([,x,y,r])=>D(hero.x-x,hero.y-y)<r)
 return spot?spot[0]:hero.y>pursuit.camp?'Стоянка · торкнись скрині чи брами':alertPack?'Зграя переслідує тебе':world.name
}

// Flat plan shown until the location gets its scene. Not final art.
function drawPlan(){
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
 g.fillStyle='#2c463b';g.fillRect(X(-354),Y(-1180),708*z,1545*z)
 g.fillStyle='#4b5a3f';g.fillRect(X(-354),Y(pursuit.camp),708*z,(365-pursuit.camp)*z)
 g.fillStyle='#2f6a83';g.fillRect(X(-354),Y(world.river.y-river.half),708*z,river.half*2*z)
 for(const [x,w] of world.river.crossings){g.fillStyle='#c39b66';g.fillRect(X(x-w),Y(world.river.y-river.half),w*2*z,river.half*2*z)}
 for(const [x,y,r] of world.solids){g.beginPath();g.arc(X(x),Y(y),r*z,0,7);g.fillStyle='#53605a';g.fill()}
}
