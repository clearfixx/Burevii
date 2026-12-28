// WORLD-01A. Same movement coordinates for bounds, encounters and atlas.
const west=crossing?.west?{
  left:-1010,top:-1390,bottom:-405,bridge:-740,center:-328,
  trail:[[-170,-556],[-395,-535],[-563,-605],[-740,-626],[-740,-890],[-570,-955],[-382,-916],[-210,-917]],
  ridge:[[-740,-890],[-702,-1100],[-877,-1230],[-740,-1310],[-539,-1260],[-406,-1138],[-382,-916]],
  cache:[-943,-958]
}:null
function worldTop(x){return west&&x< -354?west.top:-1180}
function worldLeft(y){
 return west&&y>=west.top&&y<=west.bottom?west.left:-354
}
function bridgeAt(x){
 return west&&x<west.bridge/2?west.bridge:0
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
 woodlandStands.push([-441,-636,134],[-610,-455,153],[-858,-519,143],[-960,-677,156],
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
 if(crossing.tempest){
   const lake=mobs.find(m=>m.kind==='spirit'&&!m.western)
   lake.lake=true
   lakeSpawn(lake,Math.random,crossing.view==='watch')
 }
}
// Sleep distant patrols. Death and respawn are handled by the shared clock.
function westernPatrol(dt){
 for(const u of mobs){
   if(!u.western||u.dead)continue
   const [x,y]=u.home
   const distance=D(hero.x-u.x,hero.y-u.y)
   if(distance>380&&!u.walk)continue
   const bear=u.kind==='bear'
   if(bear&&(u.wind||u.swing>0)){u.walk=false;continue}
   const chase=distance<(bear?128:157)&&D(hero.x-x,hero.y-y)<(bear?155:194)&&
     (hero.y+755)*(y+755)>0&&Math.abs(hero.y+755)>35
   const dx=(chase?hero.x:x)-u.x,dy=(chase?hero.y:y)-u.y
   const length=D(dx,dy),step=Math.min(Math.max(0,length-(chase?(bear?62:50):0)),dt*(bear?54:76))
   u.walk=step>.01
   if(!u.walk)continue
   const ox=u.x,oy=u.y
   const nx=u.x+dx*step/length,ny=u.y+dy*step/length
   if(!blocked(nx,u.y))u.x=nx
   if(!blocked(u.x,ny))u.y=ny
   u.heading=Math.atan2(dx,dy/.8)
   const moved=D(u.x-ox,(u.y-oy)/.8)
   u.walk=moved>.01
   u.stride=(u.stride||0)+(bear?moved*Math.PI/22:step*.1)
   u.gait=1
 }
}
