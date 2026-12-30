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
if(west?.ford&&!crossing.journey&&['2','3'].includes(new URLSearchParams(location.search).get('march'))){
 west.top=-2550
 west.north={
  walls:[[-1580,-2260,18],[-1545,-2260,18],[-1510,-2260,18],[-1475,-2260,18],[-1580,-2225,18],[-1580,-2190,18],[-1475,-2225,18]],
  trails:[
   [[-740,-1310],[-740,-1560],[-620,-1760],[-690,-1970],[-610,-2140],[-760,-2320],[-1160,-2260],[-1550,-2140]],
   [[-740,-1560],[-1000,-1660],[-1310,-1720],[-1570,-1830],[-1550,-2140],[-1920,-2240],[-2180,-2260],[-2490,-2200],[-2620,-1920],[-2530,-1700],[-2210,-1640],[-1960,-1520],[-1975,-1160]],
   [[-1570,-1830],[-1710,-1620],[-1960,-1520]]
  ]
 }
}
if(west?.north&&new URLSearchParams(location.search).get('march')==='3'){
 west.bottom=365
 west.south={
  trails:[
   [[0,218],[-152,166],[-225,108],[-235,17],[-438,68],[-620,22],[-885,105],[-1060,46],[-1270,135]],
   [[-1270,135],[-1510,198],[-1780,110],[-1950,160],[-2170,42],[-2270,-105],[-2490,-210],[-2490,-503],[-2510,-635]],
   [[-1270,135],[-1160,45],[-1126,-25],[-1110,-93],[-930,-172],[-740,-280],[-708,-520],[-724,-536],[-724,-552],[-740,-626]],
   [[-2270,-105],[-2010,-180],[-1720,-264],[-1450,-191],[-1110,-93]],
   [[-2010,-180],[-1880,-348],[-1960,-620]]
  ],
  mill:[-1270,5],kilns:[[-2360,-30],[-2440,30],[-2320,72]],
  logs:[[-1410,44],[-1430,105],[-1190,-24],[-567,-77]]
 }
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
 if(west.north)openNorth()
 if(west.south)openTimberRoad()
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

// WORLD-01 · The northern loop is a disposable field study until playtesting.
function openNorth(){
 const n=west.north
 const groves=[[-520,-1480],[-995,-1540],[-1230,-1475],[-1830,-1470],[-2290,-1550],[-2680,-1470],
 [-440,-1820],[-880,-1850],[-1220,-1890],[-1500,-1640],[-1770,-1830],[-1970,-1680],[-2450,-1830],
 [-2740,-2010],[-2270,-2130],[-2030,-1940],[-1690,-2120],[-1470,-1950],[-1070,-2140],[-670,-2130],
 [-470,-2380],[-1050,-2470],[-1450,-2400],[-1820,-2480],[-2060,-2370],[-2620,-2410]]
 groves.forEach(([x,y],i)=>woodlandStands.push([x,y,100+(i*31)%71]))
 woodlandRocks.push([-930,-1490,32],[-1300,-1580,25],[-1390,-1800,48],[-1440,-1850,29],
  [-1820,-2040,46],[-1880,-2060,25],[-2180,-1890,33],[-2400,-2030,38],[-840,-2070,41],[-790,-2025,24],
  [-1250,-2390,37],[-2470,-2410,42],[-2420,-2380,22],[-2460,-1590,33],[-540,-1980,25])
 for(const [x,y,r] of n.walls)solids.push([x,y,r])
 for(const [x,y] of [[-720,-2350],[-1510,-2205],[-2640,-1780]]){
  boxes.push({x,y,id:boxes.length,line:true,gold:65})
  solids.push([x,y,20])
 }
 const homes=[[-815,-1480],[-1160,-1690],[-900,-1710],[-665,-1875],[-630,-2210],[-770,-2290],
  [-1030,-2320],[-1270,-2150],[-1480,-2115],[-1620,-2240],[-1820,-2260],[-2100,-2200],
  [-2310,-2300],[-2540,-2160],[-2560,-1920],[-2600,-1630],[-2340,-1700],[-2130,-1550],
  [-1920,-1570],[-1710,-1640],[-1490,-1470],[-1250,-2010],[-2180,-2020],[-1670,-2400]]
 homes.forEach(([x,y],i)=>{
   const kind=['boar','spirit','knight','bear','knight','spirit'][i%6]
   const base=mobs.find(u=>u.western&&u.kind===kind)
   mobs.push({...base,x,y,home:[x,y],might:1.2})
 })
}

// Keep the northern encounters and caches in their original order.
function openTimberRoad(){
 const {mill,kilns,logs}=west.south
 const trees=[[-457,-187],[-530,216],[-709,254],[-834,-104],[-1000,245],[-1110,-291],[-1190,314],
  [-1420,-302],[-1530,-42],[-1680,287],[-1830,-80],[-2030,272],[-2210,-323],[-2500,241],
  [-2630,-310],[-2670,30],[-1570,-342],[-972,-354],[-610,-251],[-2550,-76]]
 trees.forEach(([x,y],i)=>woodlandStands.push([x,y,88+(29*i)%74]))
 woodlandRocks.push([-492,-24,30],[-650,170,27],[-997,-53,34],[-1360,295,26],[-1490,-116,29],
  [-1690,-102,36],[-1725,-74,23],[-1940,22,31],[-2110,-284,23],[-2180,217,41],[-2670,240,36],[-2640,206,24])
 for(const dx of [-56,0,56])solids.push([mill[0]+dx,mill[1],49])
 for(const p of kilns)solids.push([...p,33])
 for(const [x,y] of logs)for(const dx of [-27,0,27])solids.push([x+dx,y,18])
 for(const [x,y] of [[-575,-132],[-1370,14],[-2480,107]]){
   boxes.push({x,y,id:boxes.length,line:true,gold:65});solids.push([x,y,20])
 }
 const groups=[
  ['boar',[[-560,58],[-770,87],[-882,40],[-913,-236],[-1520,232],[-2070,76],[-2640,-197]]],
  ['knight',[[-1120,104],[-1350,130],[-1400,-122],[-1850,140],[-2470,-123]]],
  ['spirit',[[-1260,-191],[-1600,-200],[-1980,-207],[-2340,-181],[-2240,145]]],
  ['bear',[[-678,-327],[-1720,52],[-2580,131]]]
 ]
 for(const [kind,points] of groups){
   const base=mobs.find(u=>u.western&&u.kind===kind)
   for(const [x,y] of points)mobs.push({...base,x,y,home:[x,y],might:x< -2100?1.2:1})
 }
}
