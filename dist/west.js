// WORLD-01A. Same movement coordinates for bounds, encounters and atlas.
let west=crossing?.west?{
  left:-1010,top:-1390,bottom:-405,bridge:-740,center:-328,
  trail:[[-170,-556],[-395,-535],[-563,-605],[-740,-626],[-740,-890],[-570,-955],[-382,-916],[-210,-917]],
  ridge:[[-740,-890],[-702,-1100],[-877,-1230],[-740,-1310],[-539,-1260],[-406,-1138],[-382,-916]],
  cache:[-943,-958]
}:null
// Only journeys and the explicit field study use the extended bounds.
if(west&&(crossing.journey||new URLSearchParams(location.search).has('march'))){
 Object.assign(west,{left:-2810,center:-1228,ford:-1960,
  march:[[-864,-570],[-1170,-535],[-1430,-622],[-1690,-548],[-1960,-620],[-1960,-903],
    [-2180,-1035],[-2460,-956],[-2670,-1160],[-2370,-1240],[-1975,-1160],[-1620,-1250],[-1330,-1050],[-960,-960]],
  spur:[[-1960,-620],[-2250,-520],[-2510,-635],[-2690,-526]]})
}
const westernLand=west // an interior switches west off until the hero comes back
// The outer frame of the place where the hero stands. An interior brings its own.
function worldRight(y){return world.frame?world.frame[2]:y< -1180?-355:354}
function worldTop(x){return world.frame?world.frame[1]:west&&x< -354?west.top:-1180}
function worldLeft(y){
 if(world.frame)return world.frame[0]
 return west&&y>=west.top&&y<=west.bottom?west.left:-354
}
// Only the lake spirit rolls on spawn. Western copies stay ordinary.
function lakeSpawn(u,random=Math.random,preview=false){
 const crowned=preview||random()<.2
 Object.assign(u,crowned?
   {crowned,name:'Вінець Бурі',max:145,atk:11,armor:3,delay:38}:
   {crowned,name:'Крижаний дух',max:134,atk:17,armor:4,delay:16})
 u.hp=u.max
}
function westernPass(){
 registerRemains()
 registerGate()
 woodlandStands.push([-441,-610,134],[-610,-455,153],[-858,-519,143],[-960,-677,156],
   [-462,-1035,162],[-547,-835,117],[-827,-1058,142],[-959,-836,126])
 woodlandRocks.push([-517,-487,32],[-675,-676,23],[-866,-616,32],[-648,-1034,36],[-833,-871,26])
 woodlandStands.push([-927,-1135,120],[-587,-1146,139],[-834,-1365,128],[-442,-1337,144])
 woodlandRocks.push([-744,-1204,39],[-648,-1214,30],[-913,-1327,27],[-462,-1200,20])
 solids.push([-682,-1255,23])
 for(const [x,y] of [west.cache,[-966,-1265]]){
 boxes.push({x,y,id:boxes.length,line:true})
 solids.push([x,y,20])
 }
 for(const [kind,x,y] of [['boar',-476,-559],['boar',-590,-652],['spirit',-879,-459],
   ['spirit',-589,-960],['knight',-863,-963],['boar',-429,-858],
   ['spirit',-491,-1264],['knight',-719,-1315]]){
   const base=mobs.find(m=>m.kind===kind)
   mobs.push({...base,x,y,home:[x,y],western:true})
 }
 // One territorial opponent replaces the boar at the western bend.
 mobs.push({kind:'bear',name:'Бурий ведмідь',x:-880,y:-1210,home:[-880,-1210],
   western:true,max:162,hp:162,atk:23,armor:3,delay:35,i:0,cd:0,dir:1})
 if(west.ford)expandMarch()
 if(crossing.tempest){
   const lake=mobs.find(m=>m.kind==='spirit'&&!m.western)
   lake.lake=true
   lakeSpawn(lake,Math.random,crossing.view==='watch')
 }
}
// Short excursions alternate with a return to the same territorial anchor.
const patrolStyle={
 boar:{radius:45,speed:27,pause:1.6},
 knight:{radius:54,speed:22,pause:2.4},
 spirit:{radius:42,speed:19,pause:.65},
 bear:{radius:32,speed:15,pause:3.1}
}
function resetPatrol(u){
 u.intent='rest'
 u.wait=.4+Math.abs(u.home[0]%23)*.1
 u.routeIndex=0
 u.waypoint=null
 u.walk=false
 u.gait=0
 u.pivot=0
 u.heading=0
}
function excursion(u,style){
 const [x,y]=u.home
 for(let i=0;i<8;i++){
   const angle=x*.37+y*.19+u.routeIndex++*(u.kind==='knight'?Math.PI:2.4)+i*.61
   const dx=Math.cos(angle)*style.radius,dy=Math.sin(angle)*style.radius*.8
   let clear=true
   for(let n=1;n<=12;n++){
     const px=x+dx*n/12,py=y+dy*n/12
     if(blocked(px,py)){clear=false;break}
   }
   if(clear)return [x+dx,y+dy]
 }
 return null
}
function westernPatrol(span){
 for(const u of acting()){
   const dt=u.lag||span
   if(!u.western||u.dead)continue
   const [x,y]=u.home
   const distance=D(hero.x-u.x,hero.y-u.y)
   if(!u.intent)resetPatrol(u)
   if(distance>380&&u.intent==='rest'&&!u.waypoint)continue
   const bear=u.kind==='bear',style=patrolStyle[u.kind]
   if(u.wind||u.swing>0){u.walk=false;u.pivot=0;continue}
   const bank=sectionAt(hero.x)
   const chase=!hero.dead&&distance<(bear?128:157)&&D(hero.x-x,hero.y-y)<(bear?155:194)&&
     (hero.y-bank.y)*(y-sectionAt(x).y)>0&&Math.abs(hero.y-bank.y)>bank.half
   const departing=u.intent==='rest'
   if(chase){
     u.intent='chase'
     u.waypoint=null
   }else if(u.intent==='chase'||distance>380){
     u.intent='retreat'
     u.waypoint=null
   }else if(u.intent==='rest'){
     if((u.wait-=dt)>0)continue
     if(u.waypoint){
       u.waypoint=null
       u.intent='return'
     }else{
       u.waypoint=excursion(u,style)
       if(!u.waypoint){u.wait=style.pause;continue}
       u.intent='patrol'
     }
   }
   const dest=u.waypoint||u.home
   const dx=(chase?hero.x:dest[0])-u.x,dy=(chase?hero.y:dest[1])-u.y
   // Turn on the spot before leaving a rest stop. A chase interrupts this immediately.
   const cruising=u.intent==='patrol'||u.intent==='return'
   if(!cruising)u.pivot=0
   if(cruising&&departing){
     const heading=Math.atan2(dx,dy/.8),delta=heading-u.heading
     u.pivot=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))/(bear?5:7)
     u.heading=heading
   }
   if(u.pivot>0){
     u.pivot=Math.max(0,u.pivot-dt)
     u.walk=false
     continue
   }
   const speed=chase||u.intent==='retreat'?(bear?54:76):style.speed
   const length=D(dx,dy),step=Math.min(Math.max(0,length-(chase?(bear?62:50):0)),dt*speed)
   const ox=u.x,oy=u.y
   if(step>.001){
     const nx=u.x+dx*step/length,ny=u.y+dy*step/length
     if(!blocked(nx,ny)){u.x=nx;u.y=ny}
     else if(!blocked(nx,u.y))u.x=nx
     else if(!blocked(u.x,ny))u.y=ny
   }
   keepApart(u,ox,oy)
   if(blocksStep(u,ox,oy,hero,u)){u.x=ox;u.y=oy}
   const moved=D(u.x-ox,(u.y-oy)/.8)
   u.walk=moved>.001
   if(u.walk){
     u.heading=Math.atan2(u.x-ox,(u.y-oy)/.8)
     u.stride=(u.stride||0)+moved*(bear?Math.PI/22:.1)
   }else if(!chase){
     u.intent='rest'
     u.wait=style.pause
   }
   // Distance already controls cadence. Do not shorten the step again at low speed.
   u.gait=u.walk?1:0
 }
}

// Append after existing encounters to preserve respawn and cache IDs.
function expandMarch(){
 const groves=[[-1100,-640],[-1230,-448],[-1510,-492],[-1740,-652],[-2100,-449],[-2260,-590],
  [-2470,-457],[-2710,-682],[-1150,-910],[-1250,-1270],[-1475,-945],[-1650,-1085],
  [-1850,-1340],[-2090,-880],[-2300,-1140],[-2430,-1340],[-2600,-900],[-2710,-1300]]
 groves.forEach(([x,y],i)=>woodlandStands.push([x,y,93+(i*43)%68]))
 woodlandRocks.push([-1380,-700,25],[-1850,-470,37],[-2400,-560,22],[-2600,-1060,36],
  [-2530,-1105,27],[-2440,-1090,19],[-1800,-990,37],[-1350,-1180,22],[-2690,-1220,32])
 for(const [x,y] of [[-2710,-500],[-2700,-1130],[-1510,-1330]]){
   boxes.push({x,y,id:boxes.length,line:true,gold:65});solids.push([x,y,20])
 }
 for(const [i,[x,y]] of [[-1140,-550],[-1380,-590],[-1660,-510],[-1880,-625],[-2120,-580],
   [-2380,-620],[-2630,-537],[-1130,-1060],[-1330,-970],[-1490,-1250],[-1710,-1210],
   [-1900,-950],[-2070,-1100],[-2210,-980],[-2390,-1230],[-2520,-955],[-2640,-1170]].entries()){
   const kind=['boar','spirit','knight','bear'][i===16?3:i%4]
   const base=mobs.find(m=>m.kind===kind&&m.western)
   mobs.push({...base,x,y,home:[x,y],might:x< -2300?1.2:1})
 }
}
