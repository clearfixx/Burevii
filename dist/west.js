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
if(west?.ford&&!crossing.journey&&['2','3','4'].includes(new URLSearchParams(location.search).get('march'))){
 west.top=-2550
 west.north={
  walls:[[-1580,-2260,18],[-1545,-2260,18],[-1510,-2260,18],[-1475,-2260,18],[-1580,-2225,18],[-1580,-2190,18],[-1475,-2225,18]],
  trails:[
   [[-740,-1310],[-740,-1560],[-620,-1760],[-690,-1970],[-610,-2140],[-760,-2320],[-1160,-2260],[-1550,-2140]],
   [[-740,-1560],[-1000,-1660],[-1310,-1720],[-1490,-1750],[-1570,-1830],[-1550,-2140],[-1920,-2240],[-2180,-2260],[-2490,-2200],[-2620,-1920],[-2530,-1700],[-2210,-1640],[-1960,-1520],[-1975,-1160]],
   [[-1570,-1830],[-1710,-1620],[-1960,-1520]]
  ]
 }
}
if(west?.north&&['3','4'].includes(new URLSearchParams(location.search).get('march'))){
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
if(west?.south&&new URLSearchParams(location.search).get('march')==='4'){
 west.top=-4500
 west.valley={
  chapel:[-1530,-4130],
  graves:[],walls:[],relics:[],
  trails:[
   [[-1550,-2140],[-1660,-2220],[-1630,-2420],[-1510,-2690],[-1450,-2970],[-1540,-3250],[-1540,-3500],[-1460,-3750],[-1530,-3990]],
   [[-1630,-2420],[-1980,-2610],[-2280,-2900],[-2430,-3220],[-2230,-3550],[-2220,-3860],[-1940,-4080],[-1720,-3970],[-1530,-3990]],
   [[-1530,-3990],[-1170,-4200],[-860,-3980],[-610,-3720],[-750,-3380],[-620,-3010],[-850,-2720],[-760,-2320]],
   [[0,-1100],[-125,-1390],[62,-1680],[-104,-2070],[116,-2460],[-85,-2860],[105,-3260],[-85,-3700],[125,-4040],[-185,-4290],[-860,-3980]],
   [[-620,-1760],[-350,-1740],[62,-1680]],
   [[-760,-2320],[-445,-2300],[116,-2460]],
   [[-750,-3380],[-280,-3170],[105,-3260]],
   [[-2430,-3220],[-1980,-3110],[-1540,-3250],[-1100,-3170],[-750,-3380]]
  ]
 }
}
const westernLand=west // an interior switches west off until the hero comes back
// The outer frame of the place where the hero stands. An interior brings its own.
function worldRight(y){return world.frame?world.frame[2]:!west?.valley&&y< -1180?-355:354}
function worldTop(x){return world.frame?world.frame[1]:west&&(west.valley||x< -354)?west.top:-1180}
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
 if(west.valley){
   openValley()
   west.posts=roadPosts()
   west.homeLights=[[-58,-30],[58,-30],[-50,-181],[61,-268],[-347,30]]
   for(const [x,y] of west.homeLights.slice(2))solids.push([x,y,9])
   for(const x of [-210,-187,-164,-141])solids.push([x,97,12])
   west.brooks=[
     [[-1210,-1870],[-1160,-1810],[-1174,-1755],[-1090,-1700],[-1100,-1630],[-1000,-1595],[-948,-1497]],
     [[-1700,-3010],[-1660,-3058],[-1570,-3050],[-1540,-3096],[-1440,-3110],[-1380,-3170],[-1342,-3155]]
   ]
   west.snags=[[-1042,-1773,.39],[-1179,-1567,-.2],[-1610,-3158,-.6],[-1330,-2990,.26],[-2060,-260,.43],[-570,141,-.34]]
   for(const [x,y,a] of west.snags)for(const d of [-31,-10,11,32])
     solids.push([x+d*Math.cos(a),y-.8*d*Math.sin(a),10])
   for(const p of west.posts)solids.push([p.x,p.y,10])
   solids.push([-1730,-2410,19],[-1350,219,19],[-1315,219,18])
   west.caravan={paid:false,sites:[
     {key:'cart',x:-22,y:-2540,name:'Розбитий віз',line:true},
     {key:'guard',x:-121,y:-2508,name:'Старший варти',line:true},
     {key:'trader',x:-219,y:-2610,name:'Купець Северин',line:true}
   ]}
   for(const x of [-50,-22,6])solids.push([x,-2540,30])
   solids.push([-219,-2610,14])
   const den=[-2680,-2310],cache=boxes.find(b=>b.x===-2640&&b.y===-1780)
   cache.hunterCache=true
   west.tracking={cache,won:false,paid:false,
     trail:[[-2675,-1794],[-2670,-1865],[-2620,-1945],[-2555,-2000],[-2570,-2080],[-2650,-2180],den]}
   for(const x of [-2750,-2718,-2686])solids.push([x,-1730,24])
   mobs.push({...mobs.find(u=>u.kind==='bear'&&u.western),name:'Сиволап',silver:true,
     x:den[0],y:den[1],home:den,might:undefined})
   west.coal={seen:false,step:0,ovens:west.south.kilns.map(([x,y],i)=>({
     x,y,line:true,kiln:true,rank:[1,0,2][i],name:['Сосна','Сокира','Сани'][i]
   }))}
   const keeper=mobs.find(u=>u.x===-1410&&u.y===-4200)
   Object.assign(keeper,{bell:true,name:'Дзвонар',might:undefined})
   west.bell={keeper,silent:false,paid:false};restorePass()
   for(const [x,y,key] of [[-1370,14,'mill'],[-1510,-2205,'watch'],[-1620,-4090,'chapel']])
     boxes.find(b=>b.x===x&&b.y===y).folio=key
 }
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

// WORLD-01C. All landmarks and obstacles share movement-plane coordinates.
function openValley(){
 const v=west.valley
 const groves=[[-490,-2630],[-1120,-2650],[-1880,-2850],[-2540,-2630],[-2700,-3000],
  [-1040,-2980],[-455,-3220],[-860,-3590],[-1180,-3710],[-1890,-3660],
  [-2560,-3660],[-2700,-3980],[-2420,-4270],[-1980,-4370],[-1280,-4410],
  [-680,-4350],[-470,-4070],[-980,-3920],[-2050,-3370],[-790,-3150],
  [-1230,-2790],[-1600,-4310],[-2610,-3490],[-1250,-3990],[-1780,-2690],
  [154,-1320],[-260,-1580],[246,-1930],[-315,-2150],[210,-2240],[-180,-2660],
  [228,-2850],[-275,-2980],[239,-3480],[-298,-3620],[180,-3820],[-132,-4050],[240,-4340]]
 groves.forEach(([x,y],i)=>woodlandStands.push([x,y,88+37*i%82]))
 woodlandRocks.push([-710,-2580,42],[-645,-2620,27],[-1070,-2840,39],[-1140,-2880,21],
  [-1680,-2990,47],[-1760,-3030,36],[-2110,-2810,32],[-2680,-2780,44],[-2120,-3240,33],
  [-1960,-3910,55],[-1860,-3860,30],[-1700,-3670,23],[-1340,-3560,40],[-2470,-4010,38],
  [-660,-3950,41],[-490,-3470,52],[-965,-4290,40],[-2170,-4230,46],[-1380,-4350,35],
  [202,-1430,34],[-228,-1970,29],[215,-2130,46],[165,-2680,31],[-225,-2830,45],
  [-130,-3380,46],[-186,-3400,23],[230,-3670,39],[-245,-3960,40],[95,-4260,51])
 for(const sign of [-1,1])for(let i=0;i<11;i++){
   if(i===6||i===9)continue
   const x=-1540+sign*(78+i*36),y=-3430+Math.round(16*Math.sin(i*.72+sign))
   v.walls.push([x,y,i===0?6:1+(i*7+(sign+1))%4])
   solids.push([x,y,19])
 }
 for(const [x,y] of [[-2350,-3630],[-2110,-3770],[-2420,-3840],[-2120,-3570]]){
   for(let i=0;i<5;i++){
     const p=[x+i%3*43+(i>2?13:0),y-Math.floor(i/3)*61+i%3*5]
     v.graves.push(p);solids.push([...p,10])
   }
 }
 const [cx,cy]=v.chapel
 for(const dx of [-49,0,49])for(const dy of [-42,8,48])solids.push([cx+dx,cy+dy,33])
 for(let i=0;i<32;i++){
   const x=-1540+(i%2?1:-1)*(67+i*53%361),y=-3140-(i*79%605)
   v.relics.push([x,y])
 }
 for(const [x,y] of [[-1620,-4090],[-2440,-3720],[-1130,-3500],[-545,-2720],[-2640,-3250]]){
   boxes.push({x,y,id:boxes.length,line:true,gold:65});solids.push([x,y,20])
 }
 const groups=[
  ['knight',[[-1590,-3370],[-1490,-3400],[-1540,-3490],[-1660,-3520],[-1530,-2970],[-1400,-3030],
   [-1700,-3980],[-1380,-4000],[-1130,-3370],[-1050,-3430],[-960,-3130],[-2010,-3120]]],
  ['spirit',[[-1630,-3640],[-1440,-3720],[-1810,-3360],[-1290,-3300],[-2140,-3680],[-2250,-3930],
   [-2570,-3810],[-1410,-4200],[-1760,-4220],[-1110,-4150],[-2230,-3070],[-890,-3880]]],
  ['boar',[[-1530,-2660],[-1360,-2740],[-1920,-2630],[-2130,-2930],[-2510,-3150],[-590,-2850],
   [-800,-2730],[-720,-3320],[-660,-3790],[-2410,-4090]]],
  ['bear',[[-2610,-2910],[-2340,-3420],[-640,-3050],[-750,-4080],[-2230,-4370],[-520,-3680]]],
  ['boar',[[85,-1440],[-80,-1570],[142,-1810],[-256,-2300],[42,-2350],[185,-2540]]],
  ['bear',[[-242,-1700],[112,-2980],[-178,-3830]]],
  ['spirit',[[-145,-2750],[-40,-3010],[12,-3510],[84,-3610],[-15,-4140]]],
  ['knight',[[-175,-3110],[190,-3210],[145,-3940],[-210,-4190]]]
 ]
 for(const [kind,points] of groups){
   const base=mobs.find(u=>u.western&&u.kind===kind)
   for(const [x,y] of points)mobs.push({...base,x,y,home:[x,y],might:1.2})
 }
}

// The frozen shore is walkable. Use the same contour on the atlas and in the scene.
function tishaShore(a,r=1){
 const c=Math.cos(a),s=Math.sin(a)
 // Original 151 × 184 scene radii, projected into movement coordinates.
 const k=r*(1-.055*Math.sin(4*a)**2*(1+.45*Math.sin(3*a)))
 return [226+151*c*k,-500+184*.8*s*k]
}
function tishaBand(ctx,X,Y,r,color){
 ctx.beginPath()
 for(let i=0;i<=96;i++){
   const [x,y]=tishaShore(i*Math.PI/48,r)
   ctx.lineTo(X(x),Y(y))
 }
 ctx.fillStyle=color
 ctx.fill()
}

// A field-study story. The journal derives all three discoveries from the chests.
const bellLetters={
 mill:['Зарубки на одвірку','Щовечора батько бив у дзвін, а я рахувала сани. За останніми він мав спуститися сам. Сани прийшли порожні. На Білій Варті досі лежить список тих, хто спустився.'],
 watch:['Книга варти','З перевалу виведено сорок сім душ. Останню дівчинку знайшли в заметілі. Вона йшла на звук дзвона. Дзвонар лишився в каплиці. Послали йому звістку, та гонець не пройшов Пролом.'],
 chapel:['На звороті образка','Доню, я дав слово дзвонити, доки всіх не буде внизу. Коли останній перейде міст, зав’яжи на наших воротях червону стрічку. Звідси я її побачу.']
}
function bellEntry(){
 const {silent,paid,keeper}=west.bell
 const page=key=>boxes.find(b=>b.folio===key)
 const entry=(...args)=>['Останній передзвін',90,...args]
 if(paid)return entry('Виконано','На воротях лісопильні майорить стрічка. Усі сорок сім повернулися додому.',null)
 for(const [key,line] of [
   ['mill','На покинутій лісопильні шукай скриню з червоною стрічкою.'],
   ['watch','Перевір книгу варти біля північної вежі Білої Варти.'],
   ['chapel','За Проломом знайди останній лист біля каплиці.']
 ])if(!s.found.includes(page(key).id))return entry('Сліди минулого',line,page(key))
 if(!silent)return entry('Неспокійний дух','Здолай Дзвонаря за каплицею, щоб він почув звістку.',keeper)
 return entry('Повернення','Повернися до скрині на лісопильні й зав’яжи стрічку.',page('mill'))
}
function readFolio(b){
 const [title,text]=bellLetters[b.folio],fresh=!s.found.includes(b.id)
 if(fresh){
   s.found.push(b.id)
   s.gold+=boxGold(b)
   save()
   gameSound?.cue('chest')
 }
 const [,,,line,target]=bellEntry()
 const finish=target===b&&bellReady()
 return openPanel(title,'<p>«'+text+'»</p>'+(fresh?'<p>+'+boxGold(b)+' '+coinArt()+'</p>':'')+
   '<p><b>Останній передзвін</b> · '+line+'</p>'+
   (finish?'<button onclick="tieRibbon()">Зав’язати стрічку</button>':'<button onclick="fieldJournal(true)">Журнал</button>')+
   '<button class="sub" onclick="hide()">Закрити</button>',false)
}
function bellReady(){
 return west.bell.silent&&!west.bell.paid&&boxes.every(b=>!b.folio||s.found.includes(b.id))
}
function tieRibbon(){
 if(!west?.bell||!bellReady())return
 const [,gold,,,b]=bellEntry()
 if(!b||D(hero.x-b.x,hero.y-b.y)>=57)return
 west.bell.paid=true
 s.gold+=gold;save()
 gameSound?.cue('coin')
 openPanel('Останній передзвін','<p>Ти затягуєш вузол. З півночі долинає один короткий удар. Десь на схилі з ялини осипається сніг. Потім стає тихо.</p><b>+'+gold+' '+coinArt()+'</b><button onclick="hide()">Закрити</button>',false)
}

// The charcoal burners marked the vents with signs their children could read.
function coalEntry(){
 const {step,ovens}=west.coal
 const clue='«Спершу те, чим рубають. Потім те, що рубають. Насамкінець те, на чому везуть».'
 return ['Жар під снігом',75,step===3?'Виконано':'Старі вуглярні · '+step+'/3',
   step===3?'Три стовпи диму показують дорогу до теплого прихистку.':clue,
   step===3?null:ovens.find(p=>p.rank===1)]
}
function inspectKiln(p,open=false){
 const coal=west?.coal
 if(!coal?.ovens.includes(p)||hero.dead||D(hero.x-p.x,hero.y-p.y)>=57)return
 coal.seen=true
 let line='На заслінці видряпано знак. Під попелом ще жевріє вугілля.'
 if(open&&p.rank===coal.step){
   coal.step++
   gameSound?.cue('chest')
   line=['У щілині засвітилося вугілля. З димаря потягло димом.',
     'За заслінкою лежить дитяча рукавичка. На манжеті вишито три димарі.',
     'З-під заслінки випадає гаманець і клаптик берести. «Хто розпалить усі три, тому й плата. У завірюху наші діти по диму дорогу додому знаходять».'][p.rank]
   if(coal.step===3){
     s.gold+=coalEntry()[1]
     gameSound?.cue('coin')
     line+='<br><b>+'+coalEntry()[1]+' '+coinArt()+'</b>'
   }
 }else if(p.rank<coal.step)line='У печі тихо потріскує жар.'
 else if(open)line='Заслінка не піддається. Поглянь на знаки інших печей.'
 save()
 const [title,,state,clue]=coalEntry()
 openPanel('Піч «'+p.name+'»','<p>'+line+'</p><p><b>'+title+' · '+state+'</b></p><p>'+clue+'</p>'+
   (p.rank>=coal.step&&!open?'<button onclick="inspectKiln(west.coal.ovens['+coal.ovens.indexOf(p)+'],true)">Відкрити заслінку</button>':'')+
   '<button class="sub" onclick="hide()">Відійти</button>',false)
}

function trackingEntry(){
 const {paid,won,cache}=west.tracking
 return ['Слід Сиволапа',85,paid?'Виконано':won?'Повернення':'Полювання',
   paid?'Стежка до прихистку знову безпечна.':won?'Відкрий скриню мисливця в Глухому бору.':
   'Від прихистку йди за відбитками лап на північ. Шукай ведмедя зі срібним загривком.',paid?null:cache]
}
function readHunterCache(){
 const t=west.tracking,b=t.cache
 if(hero.dead||D(hero.x-b.x,hero.y-b.y)>=57)return
 let gold=0
 if(!s.found.includes(b.id)){s.found.push(b.id);gold=boxGold(b)}
 if(t.won&&!t.paid){gold+=trackingEntry()[1];t.paid=true}
 if(gold){s.gold+=gold;save();gameSound?.cue('coin')}
 const line=t.paid?'Під подвійним дном лежить гаманець мисливця. На шкіряному ремінці вибито ведмежу лапу.':
   '«Уночі знову прийшов Сиволап. Продер дах і витяг солонину. Досі бачу ту білу лапу над головою. Хто вполює звіра, забирайте мій гаманець під дном скрині».'
 openPanel('Слід Сиволапа','<p>'+line+'</p><p>'+trackingEntry()[3]+'</p>'+
   (gold?'<b>+'+gold+' '+coinArt()+'</b>':'')+'<button onclick="hide()">Закрити</button>',false)
}

function caravanEntry(){
 const {sites:[cart,guard,trader],paid}=west.caravan
 const entry=(...args)=>['Чужа печатка',80,...args]
 if(paid)return entry('Виконано','Северин упізнав підробку. Ліки не потрапили до рук самозванців.',null)
 if(!cart.seen)return entry('Огляд','Знайди дорожню книгу на розбитому возі.',cart)
 if(!guard.seen)return entry('Огляд','Оглянь старшого варти на захід від воза.',guard)
 return entry('Свідок',trader.seen?'Покажи Северинові обидві печатки.':'Шукай купця під ялинами на північний захід від воза.',trader)
}
function examineCaravan(p){
 const c=west?.caravan
 if(!c?.sites.includes(p)||hero.dead||D(hero.x-p.x,hero.y-p.y)>=57)return
 p.seen=true
 const [title,gold,,,target]=caravanEntry()
 let text={
   cart:'Мішки з сіллю розпанахано. Гаманець цілий. У дорожній книзі записано «Ліки для Табору Вільних. Видати лише Руті». Під записом відбиток сосни з трьома гілками.',
   guard:'Вартовий стискає наказ про вилучення ліків. На звороті його рукою виведено «Не віддавати». У сургучі видно сосну з чотирма гілками.',
   trader:'«Вони назвалися людьми Рути. Вартові загинули, поки я ховав ліки під корінням. Знайди книгу й наказ. Хочу знати, за що хлопці віддали життя».'
 }[p.key]
 let reward=''
 if(p.key==='trader'&&c.paid)text='«Поки не стихне вітер, перечекаю тут. А тоді сам віднесу ліки Руті».'
 else if(p.key==='trader'&&target===p){
   c.paid=true
   s.gold+=gold
   gameSound?.cue('coin')
   text='«Четверта гілка… Торік я сам зрізав її з печатки, коли вкрали стару. Хлопці помітили те, що я прогледів. Завдяки їм у таборі буде чим лікувати гарячку».'
   reward='<b>+'+gold+' '+coinArt()+'</b>'
 }
 save()
 openPanel(p.name,'<p>'+text+'</p><p><b>'+title+'</b> · '+caravanEntry()[3]+'</p>'+reward+
   (c.paid?'':'<button onclick="fieldJournal(true)">Журнал</button>')+'<button class="sub" onclick="hide()">Відійти</button>',false)
}

// Destinations are walkable trail junctions, separate from the physical signs.
function roadPosts(){
 const stops=[
   ['Табір Вільних',0,218],['Лісопильня',-1270,135],['Переправа',-740,-626],
   ['Хребет Вітрів',-740,-1560],['Біла Варта',-1550,-2140],['Долина полеглих',-1630,-2420],
   ['Східний увал',62,-1680],['Вовчий брід',-1960,-620],['Старі вуглярні',-2270,-105],
   ['Глухий бір',-2530,-1700],['Могильники',-2220,-3860],['Пролом',-1540,-3250],
   ['Каплиця',-1530,-3990],['Вороняча круча',-760,-2320],['Старий міст',0,-610]
 ]
 return [
   [-262,-20,'За табором',1,14,0],[-1272,180,'Дорога лісорубів',8,2,0],
   [-793,-655,'Західна переправа',7,3,1],[-704,-1526,'Хребет Вітрів',4,6,2],
   [-1674,-2460,'Кам’яна святиня',10,11,4],[103,-1652,'Східний увал',3,13,14],
   [-2002,-655,'Вовчий брід',9,8,2],[-786,-3430,'Верхня стежка',11,12,13]
 ].map(([x,y,name,...ids],index)=>({x,y,name,index,line:true,roads:ids.map(id=>{
   const [title,tx,ty]=stops[id]
   const angle=Math.round(Math.atan2(ty-y,tx-x)*4/Math.PI)
   return {title,x:tx,y:ty,arrow:'→↘↓↙←↖↑↗'[(angle+8)%8]}
 })}))
}
function readPost(p){
 if(hero.dead||D(hero.x-p.x,hero.y-p.y)>=57)return
 openPanel(p.name,'<p>Обери напрямок</p>'+p.roads.map((r,i)=>
   '<button class="sub" onclick="followPost('+p.index+','+i+')">'+r.arrow+'　'+r.title+regionBadge(regionInfo(r.x,r.y))+'</button>'
 ).join('')+'<button onclick="hide()">Залишитися</button>',false)
}
function followPost(index,i){
 const p=west?.posts?.[index],r=p?.roads[i]
 if(!r||!modal||hero.dead||D(hero.x-p.x,hero.y-p.y)>=57)return
 hide()
 crossing.paused=false
 walkTo({x:r.x,y:r.y})
}

// Scene references stay in memory. Persist only progress, alongside the book.
function rememberPass(){
 const {bell,tracking,coal,caravan}=west
 const q=s.quests??={}
 q.bell={silent:bell.silent,paid:bell.paid}
 q.silver={won:tracking.won,paid:tracking.paid}
 q.coal=coal.step
 q.coalSeen=coal.seen
 q.caravan={seen:caravan.sites.filter(p=>p.seen).map(p=>p.key),paid:caravan.paid}
}
function restorePass(){
 const {bell,tracking,coal,caravan}=west,q=s.quests||{}
 bell.paid=q.bell?.paid===true
 bell.silent=bell.paid||q.bell?.silent===true
 tracking.paid=q.silver?.paid===true
 tracking.won=tracking.paid||q.silver?.won===true
 coal.step=[1,2,3].includes(q.coal)?q.coal:0
 coal.seen=coal.step>0||q.coalSeen===true
 caravan.paid=q.caravan?.paid===true
 for(const p of caravan.sites)p.seen=caravan.paid||Array.isArray(q.caravan?.seen)&&q.caravan.seen.includes(p.key)
}
