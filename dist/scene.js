// Only witnessed kills leave a trace. Restoring a cooldown never creates a body.
function battlefield(limit){
 const bodies=new Map(),scars=[]
 function record(u){
  bodies.delete(u)
  if(u.kind!=='spirit'){
   if(bodies.size>=limit)bodies.delete(bodies.keys().next().value)
   bodies.set(u,{at:time,turn:u.heading??Math.atan2(hero.x-u.x,(hero.y-u.y)/.8)})
  }
  if(Math.abs(u.y+755)<72||Math.hypot((u.x-226)/156,(u.y+500)/152)<1)return
  if(scars.length>=limit*3)scars.shift()
  scars.push({x:u.x,z:u.y/.8,at:time,angle:Math.atan2(u.x-hero.x,(u.y-hero.y)/.8),ice:u.kind==='spirit'})
 }
 function expire(){
  for(const [u,p] of bodies)if(!u.dead||time-p.at>=12)bodies.delete(u)
  const life=crossing.mode==='snow'?24:90
  while(scars.length&&time-scars[0].at>=life)scars.shift()
 }
 return {record,expire,bodies,scars}
}
function createScene(shared){
let sealGeometry,sealMaterial,windGeometry
const T=THREE,renderer=shared||(document.createElement('canvas').getContext('webgl2')?new T.WebGLRenderer({canvas:$('scene'),antialias:true}):software(T)),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,3000)
const cave=!!world.halls,day=!cave&&crossing?.day,lit=!cave&&crossing?.light
if(crossing)crossing.backend=renderer.info?'WebGL':'Canvas'
const surface=day?paintCrossing():null
const inStudy=z=>day&&z*.8>(west?-1500:-1140)&&z*.8< -380
const painted=z=>inStudy(z)||(crossing?.forest&&z*.8>=-380&&z*.8<450)
const quality=globalThis.bureviiPrefs?.quality
renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='low'?1:quality==='high'?2:1.6))
scene.background=new T.Color(lit?atmosphere.air:0x7faabf)
if(lit)scene.fog=new T.Fog(atmosphere.air,atmosphere.near,atmosphere.far)
scene.add(new T.HemisphereLight(lit?atmosphere.sky:day?winter.sky:0xe1f0ff,lit?atmosphere.bounce:day?winter.bounce:0x6785ae,lit?atmosphere.fill:day?1.26:1.49))
let sun=new T.DirectionalLight(lit?atmosphere.sun:day?winter.sun:0xffe1b0,lit?atmosphere.direct:day?2.06:2.25)
sun.position.set(-360,620,270);scene.add(sun)
const stone=new T.DodecahedronGeometry(1),box=new T.BoxGeometry(1,1,1),tip=new T.ConeGeometry(1,1,7),pipe=new T.CylinderGeometry(1,1,1,8),mat=new Map()
function group(p,x=0,y=0,z=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
function mesh(p,shape,color,x,y,z,w,h,d){if(!mat.has(color))mat.set(color,new T.MeshStandardMaterial({color,flatShading:true}));let o=new T.Mesh(shape,mat.get(color));p.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o}
function gem(p,k,...v){return mesh(p,stone,k,...v)}
const snow=0xe2f3fa,iron=0x233149,ice=0x57e8fc,gold=0xffb439,red=0xbf3b22
const field=!cave&&west?.valley?battlefield(quality==='low'?4:8):null
const vapor=field&&renderer.info&&!stillAir?winterBreath(T,scene,quality==='low'?18:48):null
if(cave)return buildBurrows({T,renderer,scene,camera,sun,model,group,mesh,gem,stone,box,pipe,tip})
let land=group(scene)
mesh(land,box,0x689db2,0,-28,0,4000,10,4000)
mesh(land,box,0xb4d1e3,0,-12,-510,870,24,2130)
if(west)mesh(land,box,0xc1d3e1,-895,-15,-900,1080,24,2240)
for(let i=0;i<1470;i++){
let x=R()*1030-515,z=R()*2350-1685
if(x>68&&Math.abs(z+625)<190&&x<381)continue
if(Math.abs(x)>400||z< -1540||z>555){
// Preserve the placement stream for trees, camp objects and encounters.
if(crossing?.pass){R();R();if(R()<.49)R();continue}
let start=land.children.length,r=22+R()*45,y=R()*26
gem(land,0x536980,x,-11,z,r,y+17,r);gem(land,snow,x,y*.65,z,r,13,r)
if(R()<.49){
if(crossing?.forest){R();if(west&&x< -395&&inStudy(z))land.children.length=start;continue}
let t=group(land,x,y,z);t.scale.setScalar(.55+R()*.88)
mesh(t,pipe,0x463332,0,29,0,6,60,6)
for(let j=0;j<3;j++){let w=41-8*j
mesh(t,tip,0x154553,0,52+j*29,0,w,72,w)
mesh(t,tip,0xcce8f5,0,61+j*29,0,w*.94,70,w*.94)}
}
if(west&&x< -395&&inStudy(z))land.children.length=start
}
else {
 // Consume the original samples even where the baked surface replaces them.
 const tint=R()<.5?0xc6dfec:0xd4eaf4,w=16+R()*39,h=4+R()*2,d=14+R()*22
 if(!painted(z))gem(land,tint,x,-3,z,w,h,d)
}
}
for(let i=0;i<780;i++){
 let z=R()*1880-1450,x=46*Math.sin(z/69)+R()*45-22
 if(Math.abs(z+944)<55)continue
 const w=10+R()*17,d=15+R()*8
 if(painted(z)){if(i%4===0)R();continue}
 gem(land,i%3?0xa6becb:0xb3c9d4,x,1.8,z,w,1.45,d)
 if(i%4===0)gem(land,0x778e9c,x+(i%8?28:-28),3,z,2+R()*4,2,3)
}
for(let i=0;i<305;i++){let x=(R()<.5?-1:1)*(108+R()*275),z=R()*1900-1460
if(x>70&&Math.abs(z+625)<190||Math.abs(x)<200&&z> -75)continue;
if(crossing&&(Math.abs(z+944)<44||crossing.forest&&painted(z))){R();R();R();continue}
gem(land,0x587589,x,2,z,5,4,5);for(let j=-1;j<2;j++)mesh(land,tip,0x8c6948,x+j*3,6,z,2,8+R()*16,2).rotation.z=-j*.38}
for(let side of [-1,1]){
let x=side*108;gem(land,iron,x,8,-426,23,20,25)
mesh(land,pipe,0x503325,x,51,-426,3,102,3)
mesh(land,box,red,x-side*15,81,-426,30,36,2)
mesh(land,box,gold,x-side*15,83,-424,10,10,2).rotation.z=.785}
const wood=day?winter.wood:0x663827,oak=0xb46b3e
function crate(p,x,y,z){
 mesh(p,box,oak,x,y,z,21,20,21)
 for(let i of [-1,1])mesh(p,box,wood,x+8*i,y,z,3,22,23)
 mesh(p,box,wood,x,y,z+11,25,3,2).rotation.z=.72
 if(crossing?.pass){
   for(const offset of [-4,3])mesh(p,box,0x553426,x,y+10.2,z+offset,13,.5,.65)
   mesh(p,box,0x68432e,x,y+10.6,z,17,1.1,2.6).rotation.y=.67
   if(y<20)gem(p,snow,x-4,y+11,z-4,7,1.7,5)
 }
}
for(let [x,y,angle] of tents){
 let tent=group(land,x,3,y/.8);tent.rotation.y=angle
 if(crossing?.forest)winterTent(T,tent,mesh,box,pipe,wood,y>200?2:x>0?1:0)
 else{
 for(let i of [-1,1]){
 mesh(tent,box,y>200?0x226269:x>0?0xa33827:0xce7130,i*22,30,0,5,79,75).rotation.z=i*.63
 for(let z of [-37,37])mesh(tent,box,wood,i*22,30,z,4,84,5).rotation.z=i*.63
 mesh(tent,box,0xf5c480,i*22,33,25,5,81,4).rotation.z=i*.63
 }
 mesh(tent,pipe,wood,0,62,0,3,91,3).rotation.x=1.57
 mesh(tent,tip,0x402c32,0,30,0,39,63,34)
 mesh(tent,box,snow,0,64,-7,11,4,62)
 }
 if(west?.homeLights&&y<200){
   // A slotted stove pipe exits the rear slope of the healer's tent.
   if(x<0){
     mesh(tent,pipe,iron,-16,60,-13,4,48,4)
     for(const h of [52,77])mesh(tent,pipe,0x614739,-16,h,-13,5,3,5)
     mesh(tent,tip,iron,-16,87,-13,8,6,8)
   }
   mesh(tent,box,iron,0,31,41,2,21,2)
   mesh(tent,box,0xffbf68,0,22,41,7,9,6)
   for(const h of [17,27])mesh(tent,box,iron,0,h,41,9,2,8)
 }
 crate(tent,50,10,18)
 if(crossing?.pass&&y<200){
   const stock=group(tent,-32,-2,23)
   homesteadSupplies(stock,group,mesh,gem,box,pipe,x<0?'wood':'barrel')
   if(x>0){
     gem(tent,0xaa8a61,-28,6,35,7,9,7)
     mesh(tent,pipe,wood,-28,14,35,3,2,3)
   }
 }
}
let cart=group(land,137,5,241/.8);cart.rotation.y=-.36
mesh(cart,box,wood,0,17,0,88,7,45)
for(let i of [-1,1]){
 for(let j=0;j<3;j++)mesh(cart,box,j%2?wood:oak,0,23+j*7,i*22,86,6,4)
 mesh(cart,box,wood,i*43,30,0,4,23,46)
 mesh(cart,box,wood,-68,12,i*15,55,4,5)
 for(let side of [-1,1]){
 let wheel=group(cart,i*28,15,side*26)
 let hoop=new T.Mesh(new T.TorusGeometry(15,3,5,12),mat.get(iron));wheel.add(hoop)
 for(let k=0;k<4;k++)mesh(wheel,box,oak,0,0,0,29,2,2).rotation.z=k*.785
 mesh(wheel,pipe,iron,0,0,0,5,10,5).rotation.x=1.57
 }}
crate(cart,-23,34,0);crate(cart,7,35,4);gem(cart,0xe8bf82,24,37,-8,14,18,14)
if(crossing?.forest){
 // Cart corner straps and a tied roll of canvas.
 for(const side of [-1,1]){
  for(const x of [-37,36])mesh(cart,box,iron,x,30,side*24,4,22,2)
  mesh(cart,pipe,wood,side*12,48,9,8,3,8).rotation.z=1.57
 }
 mesh(cart,pipe,0x824238,0,48,9,7,45,7).rotation.z=1.57
 // The workpiece sits exactly under the striking face at the bottom of the swing.
 const forge=group(land,-95,1,260/.8)
 forge.rotation.y=1.18
 mesh(forge,box,0xc94a1d,0,37,0,24,2,5)
 mesh(forge,box,0xffb446,0,38,0,10,1,5)
 fieldSmithy(land,group,mesh,gem,pipe,box,iron,wood)
 if(crossing.pass){
   const fuel=group(land,-155,1,292/.8)
   fuel.rotation.y=.75
   homesteadSupplies(fuel,group,mesh,gem,box,pipe,'wood')
 }
 mesh(forge,pipe,wood,0,10,0,12,20,12)
 mesh(forge,pipe,iron,0,16,0,12.5,3,12.5)
 mesh(forge,box,iron,0,22,0,19,4,13)
 mesh(forge,box,iron,0,27,0,12,8,10)
 mesh(forge,box,0x68727a,0,33,0,25,6,12)
 mesh(forge,tip,0x68727a,19,33,0,4,14,5).rotation.z=-1.57
 for(let j=0;j<5;j++)mesh(land,pipe,j%2?0x42241a:0x622e1c,0,7+j,198,4,42,4).rotation.set(1.57,0,j*1.25)
}
for(let i=0;i<14;i++)gem(land,iron,25*Math.sin(i*.45),6,198+25*Math.cos(i*.45),7,6,7)
for(let side of [-1,1]){
 mesh(land,pipe,wood,side*38,9,198,6,56,6).rotation.x=1.57
 for(let j=0;j<7;j++){
  const post=mesh(land,pipe,wood,side*(61+j*19),12,-35,5,25+j%3*6,5)
  if(crossing?.forest){
   post.rotation.z=.09*Math.sin(j*4+side)
   if(crossing.pass){
    const x=post.position.x
    post.position.y=post.scale.y/2
    if(j<6&&j%3!==1)mesh(land,box,snow,x+side*9,19,-33,14+j,2.5,5).rotation.z=.05*side
    if(j===1||j===4)mesh(land,box,0x664636,x+side*9,12,-31,23,3,3).rotation.z=side*(j===1?.5:-.5)
   }
   gem(land,snow,post.position.x,crossing.pass?post.scale.y:25+j%3*3,-35,5,2,5)
   if(j%3===0)mesh(land,pipe,0xb68e61,post.position.x,17,-35,6,4,6)
  }
 }
 if(crossing?.forest)mesh(land,box,wood,side*118,7,-35,130,4,4)
 mesh(land,box,oak,side*118,16,-35,130,5,4)
 mesh(land,pipe,wood,side*58,32,-37,3,64,3)
 mesh(land,box,crossing?.pass?0xffbc68:gold,side*58,64,-37,10,14,10)
 if(crossing?.pass){
   mesh(land,box,iron,side*58,56,-37,14,3,14)
   for(const dx of [-5,5])mesh(land,box,iron,side*58+dx,64,-32,1.7,15,2)
   gem(land,snow,side*58,80,-37,6,3,6)
 }
 mesh(land,tip,iron,side*58,76,-37,10,10,10)
}
const residents=[]
let campTime=0
for(let p of people){
 if(crossing?.forest&&['smith','shop','heal','guide'].includes(p.role)){
  residents.push(campResident(T,scene,land,p,group,mesh,gem,pipe,box))
  continue
 }
 let n=group(land,p.x,4,p.y/.8),left=p.x<0;n.rotation.y=left?.84:-.84
 for(let i of [-1,1]){mesh(n,box,iron,i*6,9,0,9,18,11);gem(n,wood,i*12,24,1,5,12,6)}
 mesh(n,pipe,p.role==='smith'?0x3a4758:p.role==='shop'?0x774887:left?0x22635e:0x83322a,0,23,0,12,23,11)
 mesh(n,pipe,wood,0,19,0,13,4,12);mesh(n,pipe,gold,0,34,0,12,5,12)
 gem(n,left?0x843427:iron,0,44,0,12,13,12);gem(n,0xdf9a70,0,43,6,9,9,8)
 for(let i of [-1,1])gem(n,iron,i*4,45,13,1.4,1.6,1)
 if(p.role==='hunter'){
   gem(n,0x304237,0,48,-2,14,14,13)
   gem(n,0x853f22,0,37,11,8,7,6)
   mesh(n,pipe,0x583829,-13,36,-9,6,31,6).rotation.z=.32
   for(let i=0;i<3;i++)mesh(n,pipe,0xe1b873,-15-i*3,52,-9,1,18+i*4,1).rotation.z=.32
 }else if(left||p.role==="shop")mesh(n,tip,0x225657,0,55,-1,14,15,14)
 else{gem(n,wood,0,38,10,9,8,6);mesh(n,pipe,wood,16,32,4,2,64,2);mesh(n,tip,snow,16,70,4,6,16,6)}
}
// Broken roof, log walls and boarded windows
let hut=group(land,-257,4,-400)
if(crossing?.pass){
 hut.rotation.y=-.11
 fieldstone(hut,mesh,box,true)
 mesh(hut,box,0x4e505e,0,1,0,112,9,86)
}
for(let j=0;j<7;j++){
 mesh(hut,box,j%2?wood:oak,0,j*8,0,110,8,85)
}
for(let side of [-1,1]){
 mesh(hut,box,iron,side*35,30,44,21,22,4)
 mesh(hut,box,oak,side*35,31,47,30,5,3).rotation.z=.4
 const slope=group(hut,side*32,68,0)
 slope.rotation.z=-side*.55
 mesh(slope,box,wood,crossing?.pass?side*38:0,0,0,77,7,106)
 if(crossing?.pass){
   slope.position.set(0,87,0)
   for(let j=0;j<10;j++){
     const z=-47+j*10.5
     const plank=mesh(slope,box,[0x54413b,0x735548,0x62483b][j%3],side*39,3,z,72+5*Math.cos(j*7),2,10)
     plank.userData.bakeOrder=160
   }
   roofDrift(slope,side,true,mesh)
   mesh(hut,box,0x392d29,side*49,25,43,6,51,5)
   mesh(hut,box,0x835b40,side*35,23,48,28,4,3).rotation.z=-.28
   for(let j=0;j<6;j++)mesh(hut,box,j%2?oak:wood,0,54+j*6,side*41,100-j*16,6,4)
 }else mesh(slope,box,snow,0,6,0,76,5,105)
 for(let z of [-51,51])mesh(slope,box,oak,crossing?.pass?side*38:0,-4,z,79,9,6)
}
const ridgeCap=mesh(hut,pipe,snow,0,92,0,6,107,6)
ridgeCap.rotation.x=Math.PI/2
if(crossing?.pass)ridgeCap.userData.bakeOrder=395
mesh(hut,box,iron,0,20,44,25,44,4)
mesh(hut,box,0x695765,-26,76,-19,18,60,18)
if(crossing?.pass){
 for(let j=0;j<5;j++)mesh(hut,box,j%2?0x51413b:0x684b3a,j*4.5-9,19,47,4,38,4)
 mesh(hut,box,oak,0,21,50,31,5,3).rotation.z=-.52
 for(let i=0;i<4;i++)
   mesh(hut,box,i%2?0x545466:0x625e68,-26,81+i*7,-19,18+i%2,7,18).userData.bakeOrder=510+i
 mesh(hut,box,iron,-26,107,-19,22,4,22).userData.bakeOrder=550
 mesh(hut,box,0x1d2028,-26,110,-19,13,2,12).userData.bakeOrder=560
 gem(hut,snow,-33,110,-19,4,2,9).userData.bakeOrder=570
}
if(crossing){
 if(!crossing.pass){
 const house=hut.clone()
 house.position.set(crossing.hut[0],4,crossing.hut[1]/.8)
 house.rotation.y=-.15
 land.add(house)
 }
 const [x,y]=crossing.fire
 for(let i=0;i<12;i++)gem(land,iron,x+21*Math.sin(i*.524),5,y/.8+21*Math.cos(i*.524),6,5,6)
 for(let i of [-1,1])mesh(land,pipe,wood,x,7,y/.8,4,43,4).rotation.set(1.57,0,i*.65)
}
// Ice with fractured highlights
if(west?.valley){
 // Preserve the placement stream consumed by the old highlights.
 for(let i=0;i<72;i++)R()
 const shore=group(land)
 for(let i=0;i<43;i++){
   const a=i*2.4,[x,y]=tishaShore(a,1.017)
   if(Math.sin(4*a)<.1)gem(shore,snow,x,1,y/.8,7+i%10,3+i%5,8+i%6)
 }
 for(const a of [.56,1.05,1.95,2.38,2.54,3.55,3.76,4.24,5.18,5.35]){
   for(let i=0;i<11;i++){
     const [x,y]=tishaShore(a+.084*Math.sin(i*8),.975+.043*Math.cos(i*7+a))
     const h=11+6*Math.sin(i*3.7+a)+i%5,lean=.32*Math.sin(i*5+a)
     const stalk=group(shore,x,1,y/.8)
     stalk.rotation.z=lean
     mesh(stalk,pipe,i%2?0xaa854f:0xc3a36c,0,h/2,0,.65,h,.65)
     if(i%3===0)mesh(stalk,pipe,0x67412d,0,h,0,1.35,6,1.35)
     mesh(stalk,tip,0x84794a,2,4,0,1.3,11,.65).rotation.z=-.44
   }
 }
}else{
let lake=group(land,226,5,-625)
for(let i=0;i<3;i++)mesh(lake,pipe,[0x6d99b8,0x78c8d9,0x9de0e8][i],0,i,0,151-i*15,2,184-i*16)
for(let i=0;i<36;i++){let r=R()*112;mesh(lake,box,0xd6fbfc,r*Math.sin(i),8,r*Math.cos(i),R()*37+9,1,2).rotation.y=i*.7}
for(let i=0;i<18;i++)gem(lake,snow,146*Math.sin(i),6,176*Math.cos(i),14,8,16)
}
if(crossing?.pass)buildPass(land,group,mesh,gem,box,pipe)
else {
// Stream and bridge
for(let i=-9;i<=9;i++){
 let x=i*46
 mesh(land,box,0x3f87a2,x,3,-944,47,5,86).userData.stream=true
 for(let side of [-1,1])if(Math.abs(i)>1)gem(land,snow,x,5,-944+side*46,28,9,12)
}
for(let i=-6;i<=6;i++)mesh(land,box,i%2?wood:oak,0,7,-944+i*10,95,5,9)
for(let side of [-1,1]){
 for(let j=-2;j<=2;j++)mesh(land,pipe,wood,46*side,19,-944+j*30,4,37,4)
 mesh(land,box,oak,46*side,35,-944,6,6,130)
}
// Watchtower ruins
for(let i=0;i<12;i++){
 let x=-222+107*Math.sin(i*.52),z=-1170+109*Math.cos(i*.52)
 if(i===0||i===3||i===7)continue
 let height=1+i%5
 for(let j=0;j<height;j++)mesh(land,box,j%2?0x52627b:0x71869a,x,j*16+10,z,33,15,33).rotation.y=i*.52
 mesh(land,box,snow,x,height*16+4,z,36,5,36).rotation.y=i*.52
}
}
if(west){
 const cairn=group(land,-682,0,-1255/.8)
 for(let i=0;i<5;i++){
   let r=28-i*4
   gem(cairn,i%2?0x515971:0x696878,Math.sin(i)*3,6+i*11,0,r,9,r*.84)
   gem(cairn,snow,Math.sin(i)*3,12+i*11,-2,r*.88,4,r*.74)
 }
 mesh(cairn,pipe,wood,0,74,0,2,67,2)
 for(let i=0;i<3;i++){
   mesh(cairn,box,0xa63827,14,100-i*9,0,30,6,2).rotation.z=-.13
   mesh(cairn,box,0xce593b,37-i*3,96-i*10,2,20-i*5,5,2).rotation.y=-.22
 }
}
for(let b of boxes){
 let chest=group(land,b.x,5,b.y/.8)
 mesh(chest,box,b.id?wood:0x214862,0,10,0,38,20,25)
 mesh(chest,box,oak,0,21,0,40,5,26)
 for(let i of [-1,1])mesh(chest,box,gold,i*13,12,0,4,25,27)
 if(b.folio){
   mesh(chest,box,0x932e28,0,25,0,10,3,27)
   mesh(chest,pipe,0xf3d59c,0,29,0,4,26,4).rotation.z=1.57
   mesh(chest,pipe,0x99382c,0,29,0,5,5,5).rotation.z=1.57
 }
 mesh(chest,box,gold,0,16,14,8,9,4)
}
let forge=group(land,-57,5,305)
mesh(forge,box,wood,0,10,0,23,18,22)
mesh(forge,box,iron,0,22,0,37,9,18)
mesh(forge,box,iron,0,16,0,13,10,12)

// Wind-shaped spruce stands, split branches and snow shelves.
for(let [x,z] of [[-218,80],[222,87],[-241,173],[251,216],[-245,310],[230,342],[-181,-176],[167,-151],[-335,-525],[65,-683],[-318,-842],[222,-1120],[-95,-1390]]){
 for(let a=0;a<3;a++){
 if(crossing?.forest&&painted(z)){for(let sample=0;sample<25;sample++)R();continue}
 let t=group(land,x+Math.sign(x)*a*34,1,z+Math.sin(a*7)*55)
 t.scale.setScalar(.63+R()*.46)
 mesh(t,pipe,0x47382f,0,50,0,5,100,5)
 for(let j=0;j<4;j++){
 let r=37-j*7
 mesh(t,tip,day?winter.pine:0x153e40,0,49+j*23,0,r,62,r)
 for(let k=0;k<6;k++){
 let limb=group(t,0,35+j*23,0);limb.rotation.y=k*1.047+j*.64
 let length=r*(.76+.3*R())
 mesh(limb,tip,j%2?0x204c4b:0x33625f,0,0,length*.55,r*.37,length*1.15,r*.32).rotation.x=2.11
 gem(limb,0xe1f2fd,0,6,length*.51,r*.34,5,length*.6).rotation.x=.47
 }}
 mesh(t,tip,snow,0,132,0,14,42,14)
 }}
for(let i=0;i<110;i++){
 let x=(i%2?1:-1)*(305+R()*90),z=R()*1840-1440
 if(z< -425&&z> -760&&x>0)continue
 let r=5+R()*20
 if(crossing?.forest&&inStudy(z))continue
 gem(land,day?winter.rock:0x4c6679,x,1,z,r,r*.78,r*.86)
 gem(land,snow,x-2,r*.54,z,r*.86,r*.43,r*.76)
}
for(let side of [-1,1]){
 for(let i=0;i<5;i++){
 let x=side*(68+18*i)
 mesh(land,box,snow,x,22,-35,16,4,9)
 }
 for(let z of [34,300]){
 let x=side*172
 mesh(land,pipe,wood,x,41,z,2,82,2)
 mesh(land,box,red,x-side*14,64,z,29,32,2)
 mesh(land,box,0xfdd583,x-side*14,65,z+2,11,11,3).rotation.z=.785
 }
}

const cloths=west?.valley&&lit&&renderer.info&&!stillAir&&quality!=='low'?[]:null
if(west?.valley)fallenField(land,group,mesh,gem,box,pipe,tip,west.valley,cloths)
if(west?.homeLights)campCraft(T,land,group,mesh,gem,box,pipe,tip,iron,snow)
if(west?.snags)fallenPines(land,group,mesh,gem,pipe,snow,west)
if(west?.posts)roadside(land,group,mesh,gem,box,pipe,iron,snow)
if(west?.caravan)wreckedCaravan(T,land,group,mesh,gem,box,pipe,iron,snow,west.caravan)
if(west?.tracking){
 const hut=group(land,-2718,0,-1730/.8)
 const plank=(color,...args)=>mesh(hut,box,color,...args)
 for(const x of [-42,42])for(const z of [-16,16])
   mesh(hut,pipe,0x52372b,x,z<0?21:33,z,4,z<0?42:66,4)
 for(let j=0;j<6;j++)plank(j%2?0x76503b:0x5d4133,0,5+j*7,-18,97,7,7)
 for(let j=0;j<9;j++){
   const x=(j-4)*12,h=54+Math.sin(j*4)
   plank(0x473328,x,h,0,12,6,64).rotation.x=-.5
   gem(hut,snow,x,h+5,-2,9,5+j%3,33).rotation.x=-.5
 }
 for(let j=0;j<5;j++)mesh(hut,pipe,0x664631,-25+j*7,5,11,4,30,4).rotation.x=1.57
 plank(0x402918,35,57,20,22,3,4)
 plank(0xe7a34e,29,49,20,9,12,9)
 for(const y of [42,56])plank(iron,29,y,20,12,3,12)
}
if(west?.south)timberYard(land,group,mesh,gem,box,pipe,tip,west.south)
if(west?.north){
 // Collapsed northern watchtower. A stepped breach faces the approach.
 const stoneColors=[0x536171,0x687582,0x485768,0x798590]
 west.north.walls.forEach(([x,y],i)=>{
   const rows=[6,5,3,4,4,2,1][i]
   for(let j=0;j<rows;j++){
     const o=mesh(land,box,stoneColors[(i+j*3)%4],x+Math.sin(i+j),7+j*14,y/.8,34,14,35)
     o.rotation.y=.06*Math.sin(i*7+j)
   }
   gem(land,snow,x,rows*14,y/.8,23,6,22)
   if(west.valley&&[1,2,3].includes(i)){
     // Snapped gallery projecting from the surviving masonry.
     const wall=group(land,x,rows*14-8,y/.8+19)
     mesh(wall,box,0x50362e,0,-5,6,6,6,27)
     mesh(wall,box,0x694b39,0,-14,8,5,25,5).rotation.x=.73
     for(let k=0;k<3;k++){
       const board=group(wall,0,k*.45,4+k*6)
       board.rotation.y=.08*Math.sin(i+k)
       mesh(board,box,0x856049,0,0,0,32-k*i,3,6)
       gem(board,snow,1,2,0,15-k,2,4)
     }
     if(i!==2)watchPennant(wall,mesh,box,0,-2,18,cloths)
   }
 })
 for(const x of [-1591,-1568])mesh(land,pipe,0x49342b,x,98,-2260/.8,4,53,4)
 for(let j=0;j<5;j++)mesh(land,box,j===2?0xc6a066:0x8d3429,-1580,119-j*7,-2260/.8+5,22-j,7,2)
}
const heap=west?buildGate(land,group,mesh,gem,box,scene):null
if(west)buildRemains(T,land,group,mesh,gem,box,pipe)
const flutter=cloths?clothMotion(T,scene,cloths):null
// Batch the unmoving scenery into a single geometry.
land.updateMatrixWorld(true)
const waterFaces=new Set()
const bakeOrder=crossing?.pass&&!renderer.info?new Map():null
let xyz=[],rgb=[],v=new T.Vector3()
land.traverse(o=>{if(!o.isMesh)return;let g=o.geometry,att=g.attributes.position
for(let i=0;i<(g.index?.count||att.count);i++){v.fromBufferAttribute(att,g.index?g.index.getX(i):i).applyMatrix4(o.matrixWorld);if(bakeOrder&&o.userData.bakeOrder&&i%3===0)bakeOrder.set(xyz.length/3,o.userData.bakeOrder);if(crossing&&o.userData.stream&&i%3===0)waterFaces.add(xyz.length/3);xyz.push(v.x,v.y,v.z);const pigment=g.attributes.color
if(pigment){
 const j=g.index?g.index.getX(i):i
 rgb.push(pigment.getX(j),pigment.getY(j),pigment.getZ(j))
}else{
 const k=o.material.color
 rgb.push(k.r,k.g,k.b)
}
}})
const wind=lit&&!stillAir&&quality!=='low'?{ranges:[],tips:[],clock:{value:new T.Vector2()}}:null
const recipes=west&&renderer.info&&crossing.sectors&&crossing.forest?[]:null
if(crossing?.forest)appendWoodland(T,xyz,rgb,wind,recipes)
if(lit)crossing.snowTips=wind?.tips
let bend=wind&&renderer.info?forestWeights(xyz,wind.ranges):null
if(wind)wind.ranges=null
scene.remove(land)
let terrainMesh,stream
if(west&&renderer.info&&crossing.sectors){
 const bins=partitionLand(xyz,rgb,atmosphere.towardSun,bend)
 if(recipes)bins.push(...forestSectors(recipes,atmosphere.towardSun))
 stream=streamLand(T,scene,renderer,bins,wind)
 crossing.landStats=stream.stats
}else{
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.computeVertexNormals()
 terrainMesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}))
if(bend){
 geo.setAttribute('treeBend',new T.BufferAttribute(bend,1,true))
 bindForestWind(terrainMesh.material,wind)
}
scene.add(terrainMesh)
if(bakeOrder)terrainMesh.userData.bakeOrder=bakeOrder
if(crossing)terrainMesh.userData.waterFaces=waterFaces
}
if(surface){
 const {canvas,left,top,width,height}=surface
 if(renderer.info){
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const floor=new T.Mesh(new T.PlaneGeometry(width,height/.8),
   new T.MeshStandardMaterial({map,roughness:1,metalness:0}))
  floor.rotation.x=-Math.PI/2
  floor.position.set(left+width/2,.35,(top+height/2)/.8)
  floor.receiveShadow=true
  scene.add(floor)
 }else {
  if(lit)bakeDayShadows(surface,terrainMesh.geometry.attributes.position.array)
  terrainMesh.userData.ground=surface
 }
}
if(renderer.shadowMap){
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 sun.position.set(-700,970,170);sun.target.position.set(0,0,-500);scene.add(sun.target)
 if(lit){
  sun.target.position.set(0,0,-840)
  sun.position.copy(sun.target.position).add(new T.Vector3(...atmosphere.towardSun))
 }
 Object.assign(sun.shadow.camera,{left:-1220,right:1220,top:1280,bottom:-1280,near:1,far:3200})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048)
 sun.shadow.normalBias=1.4;sun.shadow.bias=-.00025;sun.castShadow=true
 if(terrainMesh)terrainMesh.castShadow=terrainMesh.receiveShadow=true
}
land=null;xyz=rgb=bend=null
let fire=new T.PointLight(0xff7619,9500,165);fire.position.set(0,28,198);scene.add(fire)
const hearth=lit?new T.PointLight(0xff9a48,0,218,2):null
if(hearth){
 hearth.position.set(0,43,158/.8)
 scene.add(hearth)
}
let flames=Array.from({length:6},(_,i)=>mesh(scene,tip,i%2?gold:0xff5522,0+10*Math.sin(i),14,198+9*Math.cos(i),7,30,8))
if(crossing){
 const [x,y]=crossing.fire
 fire.position.set(x,28,y/.8)
 if(day)fire.color.setHex(lit?0xff943d:winter.ember)
 for(const f of [...flames]){
  const copy=f.clone();copy.position.x+=x;copy.position.z+=y/.8-198
  scene.add(copy);flames.push(copy)
 }
}
function sealShape(warning){
  const xyz=[],rgb=[]
  for(const [tint,...points] of bossSealFaces(warning)){
   const color=new T.Color(tint)
   for(const [x,y] of points){xyz.push(x,y,0);rgb.push(color.r,color.g,color.b)}
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  shape.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  return shape
}
function makeBossSeal(){
 if(!sealGeometry){
  sealGeometry=sealShape(false)
  windGeometry=sealShape(true)
  sealMaterial=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.86,depthWrite:false})
 }
 const seal=new T.Mesh(sealGeometry,sealMaterial)
 const wind=new T.Mesh(windGeometry,sealMaterial)
 wind.name='boss-windup'
 wind.position.z=-.08
 wind.renderOrder=seal.renderOrder+1
 seal.add(wind)
 seal.name='boss-seal'
 seal.position.z=-.65
 seal.scale.set(1.94,2.45,1)
 return seal
}
function model(u){
let seal
const look=cave||u===hero?0:appearances.get(u)||0
const stature=[1,.965,1.045,1.015][look]
let blade,rig,crown,beastPose,wolfPose,guardRig
const kit=[]
let h=u===hero,b=u.i,w=!h&&!b,root=group(scene),body=group(root),legs=[],arms=[]
let shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x143355,transparent:true,opacity:.29,depthWrite:false}));scene.add(shadow);shadow.rotation.x=-Math.PI/2
let coat=h?0x1a5667:b?0x40567c:0x70413b
if(cave&&!h){
   caveBody(u,body,legs,arms,{group,mesh,gem,box,pipe,tip})
}else if(u.kind==='spirit'||u.kind==='knight'){
 guardRig=passGuard(T,body,group,mesh,gem,pipe,box,tip,u.kind==='spirit',u.bell,u.lake,look)
 crown=guardRig.crown
}else if(u.kind==='bear'||u.kind==='boar'){
 const bear=u.kind==='bear'||u.name==='Ведмідь'
 beastPose=woodlandBeast(T,root,body,bear,group,gem,tip,mesh,u.silver,look)
}else if(u.pack){
 wolfPose=winterWolf(T,root,body,u,group,gem,tip,mesh,look)
}else if(w){


gem(body,coat,0,21,0,14,14,24);gem(body,u.leader?0xc8dbeb:0x9d5034,0,26,13,16,17,15)
gem(body,0x59323a,0,26,25,10,9,11);gem(body,iron,0,29,34,6,5,5)
for(let i of [-1,1]){mesh(body,tip,iron,i*10,42,16,6,17,6);gem(body,gold,i*8,32,25,3,2,2);mesh(body,tip,snow,i*6,20,31,2,10,2).rotation.x=3.14
for(let z of [-12,12]){let l=group(body,i*8,15,z);legs.push(l);mesh(l,box,iron,0,-6,0,7,15,8)}}
mesh(body,tip,coat,0,24,-24,6,27,6).rotation.x=-1.2
}else if(h&&(cave||crossing?.articulated)){
 rig=makeBarbarian(T,body,group,mesh,box,pipe,kit)
 blade=rig.blade
}else if(h){
 const skin=0xd68b60,hair=0x582e25,hide=0x643825
 gem(body,skin,0,33,0,17,17,12)
 mesh(body,pipe,hide,0,21,0,16,7,13)
 mesh(body,box,gold,0,21,13,8,6,3)
 for(let i of [-1,1]){
  gem(body,skin,i*9,39,6,12,10,10)
  gem(body,skin,i*9,39,-6,11,10,9)
  let l=group(body,8*i,18,0);legs.push(l)
  gem(l,iron,0,-4,0,9,11,9);mesh(l,pipe,hide,0,-12,1,8,11,9)
  gem(l,hide,0,-14,5,9,6,10)
  let a=group(body,21*i,41,0);arms.push(a)
  gem(a,skin,0,0,0,11,10,11)
  gem(a,skin,2*i,-9,2,9,11,9)
  mesh(a,pipe,hide,2*i,-15,5,8,9,8).rotation.x=-.45
  mesh(a,pipe,gold,2*i,-17,6,8.3,2,8.3).rotation.x=-.45
  gem(a,skin,2*i,-20,9,7,7,7)
  mesh(body,box,iron,5*i,56,13,6,2,3).rotation.z=i*.17
 }
 gem(body,skin,0,54,3,12,13,12)
 gem(body,hair,0,60,-2,13,10,13)
 gem(body,hair,0,62,-12,7,7,8)
 gem(body,hair,0,48,12,10,10,6)
 mesh(body,pipe,red,0,59,1,13,3,13)
 let axe=group(arms[1],2,-20,9)
 axe.rotation.z=-.95
 blade=group(axe,0,15,24)
 mesh(axe,pipe,hide,0,0,9,2.6,49,2.6).rotation.x=1.57
 mesh(axe,box,iron,0,0,27,8,21,10)
 mesh(axe,box,0xabc3cc,0,10,25,6,11,19).rotation.x=-.2
 mesh(axe,box,snow,0,16,24,3,3,21).rotation.x=-.2
}else{
gem(body,coat,0,30,0,19,19,14)
mesh(body,pipe,0x5a3528,0,21,0,16,6,13);mesh(body,box,gold,0,21,13,8,6,3)
for(let i of [-1,1]){
let l=group(body,8*i,17,0);legs.push(l);mesh(l,box,iron,0,-7,0,11,16,12);mesh(l,box,0x462f29,0,-13,3,12,8,17)
let a=group(body,18*i,40,0);arms.push(a);gem(a,b?0x537b98:iron,0,-10,3,8,14,9);gem(a,b?0x334962:0x573628,0,-19,6,8,8,8);gem(a,b?0x799ac2:0x527189,0,0,0,12,10,12)
if(b)mesh(a,tip,ice,i*5,10,0,6,28,6).rotation.z=-i*.45
}
gem(body,iron,0,53,0,15,16,14);gem(body,0x111f32,0,52,9,12,10,8)
mesh(body,box,ice,0,54,17,13,3,2)
for(let i=-2;i<=2;i++)mesh(body,tip,ice,i*6,64,-2,5,22+Math.abs(i)*5,5).rotation.z=-i*.27
}
// Articulated slot attachments
if(h&&!rig){
 const place=(slot,o)=>{kit.push([slot,o]);return o}
 place(0,mesh(arms[1],box,snow,10,-14,34,7,8,16)).rotation.x=-.2
 place(0,mesh(arms[1],pipe,gold,2,-20,26,5,8,5)).rotation.x=1.57
}

// Rotate the chest around the belt while the feet keep their stance.
let chest,turn=0,phase=0,patrolWeight=0,gait=0,lastX=u.x,lastY=u.y
if(rig)chest=rig.chest
else if(h){
 chest=group(body,0,21,0)
 for(const part of [...body.children]){
  if(part===chest||legs.includes(part)||part.position.y<=21)continue
  chest.add(part);part.position.y-=21
 }
}
let forward=1,lateral=0,rest=0,strain=0,guardSide=0
const winterPose=h&&rig&&lit&&west?.valley?new T.Vector3():null
function pose(dt){
 const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
 const dx=u.x-lastX,dz=(u.y-lastY)/.8,travel=D(dx,dz)
 if(travel>.001&&travel<30){
  const blend=gait<.05?1:1-Math.exp(-22*dt)
  forward+=((dx*Math.sin(turn)+dz*Math.cos(turn))/travel-forward)*blend
  lateral+=((dx*Math.cos(turn)-dz*Math.sin(turn))/travel-lateral)*blend
 }
 lastX=u.x;lastY=u.y
 const age=u.dead?3-u.dead:0,down=ease((age-.14)/.53)
  shadow.position.x-=Math.sin(turn)*down*27
 shadow.position.z-=Math.cos(turn)*down*27
 shadow.rotation.z=-turn
 shadow.scale.y+=down*19
 const rise=ease((u.spawn||0)/.8)
 const crouch=ease(age/.21)*(1-down)+rise
 const stride=travel<30&&!u.dead?travel:0
 // Keep support speed equal to travel even with a partial joystick deflection.
 const intensity=Math.min(1,stride/Math.max(.001,dt*98))
 const amplitude=rig&&stride?Math.max(.45,Math.sqrt(intensity)):intensity
 gait+=(amplitude-gait)*(1-Math.exp(-dt*17))
 const before=phase
 phase=(phase+stride*(rig?Math.PI/(26*Math.max(.45,gait)):.096))%(2*Math.PI)
 const cycle=Math.sin(phase)*gait,walk=cycle*forward,lift=-Math.cos(phase)*gait
 const hurt=u.wind||u.swing||u.flash||u.stun?0:strain*(1-.55*gait)
 const pant=Math.sin(time*5.4)
 const breath=Math.sin(time*2.65)*(1-hurt)+1.85*pant*hurt
 const wind=u.wind&&!u.dead?1-u.wind/u.duration:0
 // Hips lead the axe. Both arrive at contact when wind reaches 1.
 const load=ease(wind/.56),cut=ease((wind-.56)/.44)
 const armCut=ease((wind-.67)/.33)
 const elapsed=.4-(u.swing||0)
 const recovery=u.swing&&!u.dead?1-ease((elapsed-.065)/.335):0
 const strike=cut+recovery*(1-load),back=load-cut
 const follow=Math.sin(Math.PI*clamp(elapsed/.22,0,1))*recovery
 const armBack=load-armCut,reach=armCut+recovery*(1-load)
 // Wind-up uses the upcoming swing. At contact the hand converges on
 // the same cutting point, then the previous swing carries through.
 const variation=stillAir||!rig||weaponType(s.eq)!=='axe'?0:
   [0,1,-1][(swingPose.count-(wind?0:recovery?1:0)+3)%3]
 const power=!stillAir&&swingPose.heavy?follow*(1-load):0
 const arc=variation*armBack
 const carry=variation*follow*(1-load)
 const brace=Math.max(load,recovery)
 const upperWalk=walk*(1-.85*brace)
 const bob=2.1*lift*lift-.65*gait
 const shift=2.2*lift+2*back-2.4*strike+.9*arc-1.2*power
 const recoil=Math.sin(Math.PI*ease((u.flash||0)/.15))
 const dip=7*crouch+3*back+3.6*strike+1.5*follow+1.4*power
 body.position.set(shift,bob-dip+12*down, -10*down)
 body.rotation.x=-1.57*down+.09*Math.sin(Math.PI*ease((age-.67)/.19))
 chest.position.set(0,21+.55*breath,7*strike+2*follow-3*back-3*recoil)
 chest.rotation.set(.11*gait+.28*crouch-.18*back+.26*strike+.09*follow-.23*recoil+.018*breath,
  -.16*upperWalk+.68*back-.39*strike-.32*follow+.21*arc-.15*carry-.12*power,
  .045*upperWalk-.11*back+.13*recoil+.13*arc-.08*carry)
 if(rig){
  chest.rotation.x+=hurt*(.21+.038*pant)
  chest.rotation.z+=hurt*.095
  let glance=0
  if(winterPose&&!stillAir){
    const busy=u.dead||u.spawn||u.swing||u.wind||u.flash||u.pivot||u.walk||u.stun||travel>=30
    rest=busy||strain>.01||stride||dt>.25?0:rest+dt
    const look=Math.max(0,rest-6)%42
    glance=look<4?.42*Math.sin(look*Math.PI/2)*Math.sin(look*Math.PI/4)**2:0
    chest.rotation.y+=glance*.42
    chest.rotation.z+=glance*.09
    if(!busy&&crossing.mode==='snow'){
      const brace=.14*forestGust(performance.now()/1000)
      chest.rotation.x-=brace*Math.sin(turn)
      chest.rotation.z+=brace*Math.cos(turn)
    }
  }
  // The edge trails the wrist through recovery, with a smaller arc for the sword.
  const lag=follow*(weaponType(s.eq)==='sword'?.065:.16)
  rig.pose({dt,turn,rest,hurt,guardSide,reset:stillAir||u.dead||u.spawn||travel>=30,lag,glance,phase,gait,forward,lateral,walk:upperWalk,arc,carry,power,shift,dip,down,breath,back,strike,follow,
   armBack,reach,crouch,recoil})
  if(winterPose)winterContact(rig,winterPose,before,phase,stride,turn,travel)
  return
 }
 legs.forEach((leg,i)=>{
  let side=i?1:-1
  leg.position.y=18+Math.max(0,side*lift)*3.3+dip*.82-bob
  leg.position.x=side*8-shift
  leg.rotation.x=side*walk*.61-.54*crouch+side*.19*strike-.13*down
  leg.rotation.z=-side*cycle*lateral*.39+side*(.07+.22*crouch+.16*down)
 })
 arms[1].rotation.set(-.22+.37*walk-1.55*armBack-.31*reach+.35*follow-.48*down,
  -.14*armBack-.12*reach-.16*follow,.12+.57*armBack-.15*reach-.24*follow+.55*down)
 arms[0].rotation.set(-.28-.45*walk-.68*back+.34*strike-.38*recoil-.44*down,
  .08,-.15-.36*strike-.64*down)
}
let fresh=false
const stamp=beastPose&&!stillAir&&west?.valley?beastTracks():null
function update(dt){
if(cave&&!h&&(Math.abs(cx-u.x)>W/(2*Z)+110||Math.abs(cam-u.y)>H*.55/Z+145)){root.visible=shadow.visible=false;return}
for(let [j,o] of kit){let item=s.eq[j];o.visible=!!item
 if(item&&o.userData.item!==item){
 let tint=collections[family(item)]?.metal??[0x939da4,0x438776,0x4d8bc2,0x9866b3,0x709b56,0xe5a44c][item.q]
 if(!mat.has(tint))mat.set(tint,new T.MeshStandardMaterial({color:tint,flatShading:true,metalness:.31,roughness:.48}))
 o.material=mat.get(tint);o.userData.item=item}}
if(crown)crown.visible=u.crowned
let fall=u.dead?clamp(((u.delay||3)-u.dead)*1.55,0,1):0
if(h)fall=u.dead?clamp((1.55-u.dead)/.52,0,1):0
const remains=u.dead&&field?.bodies.get(u)
const age=remains?time-remains.at:0
if(remains)fall=clamp(age*1.55,0,1)
root.visible=shadow.visible=!!remains||fall<1;if(!root.visible)return
let scale=stature*(cave&&!h?(u.kind==="goblin"?.81:1.29):1)*(b?1.48:u.leader?1.42:1)*(remains?1:1-fall**4)*(1-(u.spawn||0)*.6)
root.scale.setScalar(scale);shadow.scale.set(24*scale,19*scale,1)
if(hasBossSeal(u)){
 if(!seal){seal=makeBossSeal();shadow.add(seal)}
 seal.visible=true
 const wind=seal.children[0],size=bossWindScale(u)
 wind.visible=size>0
 if(size)wind.scale.set(size,size,1)
 seal.rotation.z=stillAir?0:time*.12
}else if(seal)seal.visible=false
let target=h?mobs.find(m=>!m.dead&&D(m.x-u.x,m.y-u.y)<75):hero
let theta=(u.pack||u.western)&&u.walk?u.heading:target&&D(target.x-u.x,target.y-u.y)<90?Math.atan2(target.x-u.x,(target.y-u.y)/.8):u.heading||0
if(remains)turn=remains.turn
else if(fresh)turn=theta
if(!u.dead){
 const delta=Math.atan2(Math.sin(theta-turn),Math.cos(theta-turn))
 const limit=dt*(beastPose?.bear?5:7)
 turn+=u.pivot>0?clamp(delta,-limit,limit):delta*Math.min(1,dt*15)
}
if(u.western){
 const targetWeight=u.walk&&!u.dead?1:0
 patrolWeight+=(targetWeight-patrolWeight)*(1-Math.exp(-dt*18))
 if(u.dead||u.spawn>.74||patrolWeight<.001)patrolWeight=0
}
let prep=u.wind?1-u.wind/u.duration:0,slash=(u.swing||0)/.4,step=u.western?Math.sin(u.stride||0)*patrolWeight:!h&&u.walk&&!fall?u.pack?Math.sin(u.stride||0)*u.gait:Math.sin(phase+=dt*15):0
if(cave&&!h){
 const moved=D(u.x-lastX,(u.y-lastY)/.8)
 lastX=u.x;lastY=u.y
 if(moved<25&&!fall)gait+=moved*.094
 step=moved>.001&&moved<25&&!fall?Math.sin(gait):0
}
// Reach contact at the damage tick, then settle back into guard.
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const cut=smooth((prep-.65)/.35)
prep=smooth(prep/.65)-cut
slash=(cut+(slash?1-smooth((1-slash-.09)/.91):0))*(1-fall)
const reaction=1-clamp((u.flash||0)/.15,0,1)
const mass=(u.kind==='bear'||b)?.55:u.kind==='knight'?.78:1
const flinch=(reaction<.28?smooth(reaction/.28):1-smooth((reaction-.28)/.72))*
  (u.heavyHit?1.5:1)*mass*(1-fall)*(stillAir?.45:1)
let push=slash*13-prep*7-flinch*(b?3:6)
root.position.set(u.x,3,u.y/.8);shadow.position.set(u.x,3.3,u.y/.8);root.rotation.y=turn
if(h){
 if(rig){
  const deck=cave?0:smooth((61-Math.abs(u.y+755))/14)*smooth((59-bridgeDistance(u.x))/14)
  root.position.y=.55+9*deck
  shadow.position.y=root.position.y+.12
  shadow.scale.set(19*scale,14*scale,1)
 }
 if(u.spawn>.74)gait=0
 pose(dt)
 // Project the cutting edge using the orthographic camera's 3:4 tilt.
 const trail=u.trail??=[]
 while(trail.length&&time-trail[0].t>.09)trail.shift()
 if(u.dead||u.spawn)trail.length=0
 else if((u.wind&&u.wind/u.duration<.45)||u.swing>.32){
  const p=blade.getWorldPosition(new T.Vector3())
  trail.push({x:p.x,y:.8*p.z-.6*p.y,t:time})
 }
 return
}
const rest=fieldRest(u,time,D(hero.x-u.x,hero.y-u.y),stillAir)
const display=stillAir||u.dead||u.spawn||u.stun>0?0:1
if(guardRig){guardRig.pose(time,step,prep,slash,flinch,fall,(u.home?.[0]||0)*.1,u.western?Math.cos(u.stride||0)*patrolWeight:u.walk?Math.cos(phase):0,rest,display);return}
if(wolfPose){
 wolfPose(dt,time,fall,prep,slash,flinch,u,fresh,rest,display)
 return
}
if(beastPose){
 if(beastPose.bear)shadow.scale.set(32*scale,26*scale,1)
 stamp?.(u,fresh,beastPose.bear,time,printsWild)
 beastPose.animate(u,dt,time,fall,prep,slash,flinch,fresh,rest,display)
 return
}
if(crossing?.articulated&&legs.length===4){
 // Diagonal pairs share a stance.
 const stride=u.stride||0, weight=u.western?patrolWeight:u.walk&&!fall?u.gait||0:0
 const spring=Math.cos(stride)**2*weight
 body.position.set(0,12*fall+1.4*spring,push)
 body.rotation.set(fall*1.58-.12*flinch+(.22*slash-.18*prep),
  .11*(prep-slash)+.035*step,.1*flinch+.035*step)
 legs.forEach((leg,i)=>{
  const sign=i===0||i===3?1:-1
  leg.rotation.x=sign*step*.56
  leg.position.y=15-1.4*spring+Math.max(0,-sign*Math.cos(stride))*weight*4-13*(1-Math.cos(leg.rotation.x))
 })
 return
}
body.position.set(0,12*fall+Math.abs(step)*3+Math.sin(time*3)*(u.kind==="spirit"?5:.85),push)
body.rotation.set(fall*1.58-.16*flinch+slash*.3-prep*.23,(u.pack?.14:1)*(prep*.86-slash*.83),.14*flinch)
legs.forEach((l,i)=>l.rotation.x=(legs.length===4?(i===0||i===3?1:-1):i%2?1:-1)*step*.62)
arms.forEach((a,i)=>{a.rotation.x=(i?1:-1)*step*.46-(i||b?prep*2+slash*1.22:.3);a.rotation.z=i?prep*.81:-.2})
}
// Rotate around the ground contact, not the collision position. Each
// enemy in a whirl has its own outward axis in unprojected space.
const muzzle=rig?.head||body.getObjectByName(wolfPose?'wolf-head':'beast-head')
const axis=h?null:new T.Vector3()
function renderActor(dt,critical=false){
 if(h&&rig){
  const reset=stillAir||u.dead||u.spawn
  const blend=1-Math.exp(-Math.min(.1,Math.max(0,dt||0))*7)
  strain=reset?0:strain+((critical?1:0)-strain)*blend
  guardSide=reset||u.swing||u.wind||u.flash||u.stun?0:
   guardSide+((critical&&!u.walk?1:0)-guardSide)*blend
 }
 if(!h)root.rotation.set(0,0,0)
 update(dt)
 if(!h&&u.dead&&root.visible&&field){
  const p=field.bodies.get(u)
  if(p){
   const fade=clamp((time-p.at-10)/2,0,1)
   root.position.y-=fade*45*root.scale.x
   shadow.material.opacity=.29*(1-fade)
  }
 }else if(!h)shadow.material.opacity=.29
 if(vapor&&muzzle&&root.visible&&!u.dead&&!u.spawn){
  const bear=beastPose?.bear
  vapor.breathe(u,muzzle,h?3:wolfPose?-6:bear?-5:-9,h?9:wolfPose?22:bear?28:26,time,strain>.5||u.walk||u.swing||u.wind||u.flash,crossing.mode==='snow',bear)
 }
 if(h||!root.visible||u.dead||u.spawn||!(u.flash>0)||stillAir)return
 const dir=hitDirections.get(u)
 if(!dir)return
 const progress=clamp(1-u.flash/.15,0,1)
 const strength=(u.heavyHit?.19:.105)*(beastPose?.bear?.54:u.i?.68:1)
 root.rotateOnWorldAxis(axis.set(dir.x,0,dir.z),strength*Math.sin(Math.PI*progress)*(1-progress*.45))
}
if(h||cave)return renderActor
if(lit&&renderer.info)root.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
root.userData.fieldEnemy=true
root.userData.look=look
shadow.name='field-shadow'
return {
 release(){
  scene.remove(root,shadow)
  u=null
 },
 bind(next){
  u=next
  if(!root.parent)scene.add(root,shadow)
  phase=patrolWeight=gait=0
  fresh=true
 },
 draw(dt){renderActor(dt);fresh=false}
}
}
const dig=west?makeDigger(T,scene,group,mesh,gem,box,pipe):null
// Share the field scene's basic shapes. Keep the effects local to the yard.
const hearths=(west?.coal?.ovens||[]).map(p=>{
 const root=group(scene,p.x,0,p.y/.8)
 const mouth=group(root)
 mouth.rotation.y=p.x%7*.13
 mesh(mouth,box,0xff7926,0,7,39,13,8,2)
 mesh(mouth,box,0xffda77,0,5,41,9,4,2)
 const smoke=[0,1,2].map(()=>gem(root,0x89939f,0,50,0,1,1,1))
 for(const puff of smoke){
   puff.material=puff.material.clone()
   puff.material.transparent=true
   puff.material.depthWrite=false
 }
 return {p,root,smoke}
})
const printsWild=[]
const stag=west?.valley&&!stillAir?winterStag(T,scene,group,mesh,gem,pipe,printsWild):null
const hare=west?.valley&&!stillAir?snowHare(scene,group,gem,printsWild):null
const birds=west?.caravan?ravens(T,scene):null
const drawHero=model(hero)
const ribbon=west?.bell?group(scene,west.south.mill[0]-74,47,west.south.mill[1]/.8+38):null
if(ribbon){
 mesh(ribbon,box,0xb02021,0,0,0,13,9,13)
 for(const side of [-1,1])mesh(ribbon,box,0xc13327,side*6,-14,8,6,32,2).rotation.z=side*.32
}
let oldW,oldH,oldZ
// One pool per scene. Reuse only identical meshes and coat variants.
const active=new Map(),spares=new Map()
const appearances=passAppearances(west?.valley?mobs:[])
function drawField(dt,critical){
 field?.expire()
 drawHero(dt,critical)
 stag?.(time,hero,cx,cam,W/Z,H/Z)
 hare?.(time,hero,cx,cam,W/Z,H/Z)
 birds?.(time,hero,cx,cam,W/Z,H/Z)
 for(const {p,root,smoke} of hearths){
   root.visible=p.rank<west?.coal?.step&&Math.abs(cx-p.x)<W/(2*Z)+130&&Math.abs(cam-p.y)<H*.55/Z+160
   if(root.visible)smoke.forEach((o,i)=>{
     const t=(time*.37+p.rank*.18+i/3)%1
     o.position.set(32*t*t+4*Math.sin(time*2+i)*t,48+59*t,0)
     o.scale.setScalar(4+11*t)
     o.material.opacity=.34*(1-t)
   })
 }
 if(ribbon)ribbon.visible=!!west?.bell?.paid
 const xLimit=W/(2*Z)+110,yLimit=H*.55/Z+145
 const visible=u=>Math.abs(cx-u.x)<=xLimit&&Math.abs(cam-u.y)<=yLimit&&
  (!u.dead||field?.bodies.has(u)||(u.delay||3)-u.dead<1/1.55)
 for(const [u,actor] of active){
  if(visible(u))continue
  actor.release()
  actor.pool.push(actor)
  active.delete(u)
 }
 for(const u of mobs){
  if(!visible(u))continue
  let actor=active.get(u)
  if(!actor){
   const look=appearances.get(u)||0
   const key=[look,u.kind,!!u.i,!!u.pack,!!u.leader,!!u.lake,!!u.bell,!!u.silver,u.name==='Ведмідь'].join('/')
   if(!spares.has(key))spares.set(key,[])
   const pool=spares.get(key)
   actor=pool.pop()||model(u)
   actor.pool=pool
   actor.bind(u)
   active.set(u,actor)
  }
  actor.draw(dt)
 }
}
if(lit&&renderer.info){
 for(const obj of scene.children)if(obj.isGroup)obj.traverse(part=>{
  if(part.isMesh)part.receiveShadow=true
 })
}
const bootLayer=renderer.info&&lit&&west?.valley&&!cave&&crossing.articulated?bootDecals(T,scene,field?.scars):null
const powder=field&&renderer.info&&!stillAir?battleSnow(T,scene,recipes||[],quality==='low'?24:60):null
const drawPass=(dt,critical)=>{
if(oldW!==W||oldH!==H||oldZ!==Z){oldW=W;oldH=H;oldZ=Z;renderer.setSize(W,H,false)
Object.assign(camera,{left:-W/2/Z,right:W/2/Z,top:H*.53/Z,bottom:-H*.47/Z});camera.updateProjectionMatrix()}
camera.position.set(cx,800,cam/.8+600);camera.lookAt(cx,0,cam/.8)
if(hearth){
 const flicker=stillAir?1:1+.055*Math.sin(time*6.7)+.033*Math.sin(time*11.3)
 hearth.intensity=14800*atmosphere.fire*flicker
}
fire.intensity=(lit?atmosphere.fire:1)*(10800+1300*Math.sin(time*9)+600*Math.sin(time*22));drawField(dt,critical);flames.forEach((o,i)=>o.scale.y=27+Math.sin(time*11+i)*11)
campTime+=Math.min(dt||0,.05)
if(lit)crossing.forgeTime=campTime
for(const pose of residents){
 pose(campTime,cx,cam,W/Z,H/Z,stillAir)
 if(vapor)pose.exhale(vapor,time,crossing.mode==='snow')
}
vapor?.draw(time)
dig?.(dt)
heap?.()
if(wind){
 const seconds=performance.now()/1000
 wind.clock.value.set(seconds,forestGust(seconds))
 flutter?.(seconds,wind.clock.value.y,cx,cam,W/Z,H/Z)
}
// Keep the sun direction fixed and move the shadow volume in large steps.
if(west?.north&&renderer.shadowMap){
 const target=sun.target.position
 if(Math.abs(cx-target.x)>384||Math.abs(cam/.8-target.z)>384){
   target.set(Math.round(cx/512)*512,0,Math.round(cam/.8/512)*512)
   sun.position.copy(target).add(new T.Vector3(...atmosphere.towardSun))
   renderer.shadowMap.needsUpdate=true
 }
}
stream?.update(cx,cam,W/Z,H/Z)
bootLayer?.()
powder?.draw(time)
renderer.render(scene,camera)
if(crossing?.perf)crossing.calls=renderer.info?.render?.calls
}
drawPass.markBattle=field?.record
if(field&&!stillAir)drawPass.clash=(x,y,heavy)=>{
 birds?.startle(time,x,y,heavy?275:180)
 if(heavy)powder?.hit(time,x,y)
}
drawPass.wildTracks=printsWild
drawPass.bootLayer=!!bootLayer
drawPass.renderer=renderer
return drawPass
}
function software(T){
let el=$('scene'),g=el.getContext('2d'),map=document.createElement('canvas'),d=1
const bakeY=west?.valley?4950:west?.north?2950:1620,bakeHeight=bakeY+780
const origin=west?360-west.left:700
const bakeScale=west?.valley?.65:west?.ford?1:1.5
map.width=(origin+700)*bakeScale;map.height=bakeHeight*bakeScale
function paint(ctx,obj,dx,dy){
let tris=[],sun=new T.Vector3(-.36,.72,.59),normal=new T.Vector3(),edge=new T.Vector3(),col=new T.Color()
if(crossing?.light)sun.set(...atmosphere.towardSun).normalize()
obj.traverseVisible(o=>{
if(!o.isMesh||!o.scale.x)return
let geo=o.geometry,p=geo.attributes.position,k=geo.attributes.color,idx=geo.index
let a=new T.Vector3(),b=new T.Vector3(),f=new T.Vector3()
function vertex(v,i){return v.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld)}
for(let i=0;i<(idx?.count||p.count);i+=3){
vertex(a,i);vertex(b,i+1);vertex(f,i+2)
normal.subVectors(b,a).cross(edge.subVectors(f,a)).normalize()
if(normal.y*.8+normal.z*.6<=0)continue
if(k)col.fromBufferAttribute(k,idx?idx.getX(i):i);else col.copy(o.material.color)
let light=.43+.72*Math.max(0,normal.dot(sun))
let warmth=Math.max(0,1-Math.hypot(a.x,a.y-22,a.z-198)/(crossing?.light?169:118))
if(crossing){
 const [x,y]=crossing.fire
 warmth=Math.max(warmth,1-Math.hypot(a.x-x,a.y-22,a.z-y/.8)/110)
 if(crossing.light){
  const direct=Math.max(0,normal.dot(sun))
  col.r*=.34+direct*.92
  col.g*=.42+direct*.72
  col.b*=.58+direct*.39
  light=1
  warmth*=a.z>0?1.05:.78
 }else if(crossing.day){
  col.r*=.83+light*.22;col.g*=.91+light*.08;col.b*=1.16-light*.22
 }
}
col.multiplyScalar(light);col.r+=warmth*.54;col.g+=warmth*.15;col.b*=1-.46*warmth
let color=col.getStyle()
tris.push([obj.userData.waterFaces?.has(i)?-7000:Math.max(Math.abs(a.x),Math.abs(b.x),Math.abs(f.x))>(west?origin+30:1000)?-9000:Math.max(a.x,b.x,f.x)-Math.min(a.x,b.x,f.x)>400?-8000:(obj.userData.bakeOrder?.get(i)||0)+.8*(a.y+b.y+f.y)+.6*(a.z+b.z+f.z),color,a.x,a.z*.8-a.y*.6,b.x,b.z*.8-b.y*.6,f.x,f.z*.8-f.y*.6])
}})
ctx.save();ctx.translate(dx,dy);ctx.lineWidth=.55;if(crossing?.articulated)ctx.lineJoin="round"
// The software renderer bakes the painted plane between the foundation and props.
let ground=obj.userData.ground
for(let [depth,color,...pts] of tris.sort((a,b)=>a[0]-b[0])){
 if(ground&&depth> -8000){
  ctx.drawImage(ground.canvas,ground.left,ground.top,ground.width,ground.height)
  ground=null
 }
 ctx.fillStyle=ctx.strokeStyle=color;ctx.beginPath();for(let i=0;i<6;i+=2)ctx.lineTo(pts[i],pts[i+1]);ctx.closePath();ctx.fill();ctx.stroke()}ctx.restore()
}
let ready=false
return {setPixelRatio(v){d=v},setSize(w,h){el.width=w*d;el.height=h*d;g.setTransform(d,0,0,d,0,0)},render(scene){
scene.updateMatrixWorld(true);let staticMesh=scene.children.find(o=>o.geometry?.attributes.color)
if(!ready){let m=map.getContext('2d');m.scale(bakeScale,bakeScale);paint(m,staticMesh,origin,bakeY)
for(let [x,y,r] of [...solids,...people.map(p=>[p.x,p.y,13])]){
 m.fillStyle=crossing?.light?'#27396315':'#2437552e';m.beginPath();m.ellipse(origin+x+r*.61,bakeY+y-r*.24,r*1.18,r*.55,-.35,0,7);m.fill()
}
ready=true}
g.fillStyle='#739bb0';g.fillRect(0,0,W,H);g.save();g.translate(W/2,H*.53);g.scale(Z,Z);g.translate(-cx,-cam);g.drawImage(map,-origin,-bakeY,origin+700,bakeHeight)
if(crossing?.light)canvasAir(g,cx,cam,W/Z,H/Z)
staticMesh.visible=false
for(let o of scene.children)if(o.visible&&o.isMesh&&o.material.transparent){o.visible=false;g.fillStyle='#26384c48';g.beginPath();g.ellipse(o.position.x,o.position.z*.8,o.scale.x,o.scale.y*.8,0,0,7);g.fill()}
paint(g,scene,0,0);staticMesh.visible=true;g.restore()
}}
}

// A sewn flysheet, sampled once and folded into the static terrain batch.
function winterTent(T,tent,mesh,box,pipe,wood,variant){
 const palette=[
   [0x643324,0x96512e,0xb86638,0xd48a52],
   [0x482329,0x793331,0x994238,0xbd6650],
   [0x1b3339,0x285053,0x346469,0x508184]
 ][variant]
 const pos=[],colors=[]
 function face(a,b,d,tint,flip=false){
   const col=new T.Color(tint)
   if(flip)pos.push(...a,...d,...b)
   else pos.push(...a,...b,...d)
   for(let k=0;k<3;k++)colors.push(col.r,col.g,col.b)
 }
 function panel(a,b,d,e,tint,flip){
   face(a,b,d,tint,flip);face(a,d,e,tint,flip)
 }
 const peak=[63,66,61][variant]
 const trim=0xd4ad78
 for(const side of [-1,1]){
   const flip=side>0
   function cloth(u,z){
     const mid=1-(z/38)**2
     const fold=Math.sin(Math.PI*u)
     return [side*(43*u-fold*(2+2*mid)),peak*(1-u)-mid*(1-u)*5-fold*3,z]
   }
   // The snow and fabric share a boundary so the software painter never
   // sorts the roof above a separate snow decal.
   const rows=z=>[0,.15+.065*Math.sin(z*.13+variant+side)+.03*Math.cos(z*.31),.31,.64,.89,.94,1]
   const seams=[-38,-29,-12,5,21,24,38]
   for(let j=1;j<seams.length;j++){
     const l=seams[j-1],r=seams[j],left=rows(l),right=rows(r)
     for(let k=1;k<left.length;k++){
       const ink=k===1?(j%3?0xd2dce2:0xbfcfdc):
         k===5||j===5?trim:palette[k===6?0:k===2?3:j===2||j===4?1:2]
       panel(cloth(left[k-1],l),cloth(left[k],l),cloth(right[k],r),cloth(right[k-1],r),ink,flip)
     }
   }
   // Short guy lines, anchored just outside the cloth.
   for(const end of [-1,1]){
     const peg=side*52
     mesh(tent,pipe,wood,peg,4,end*31,1.6,10,1.6).rotation.z=-side*.22
     mesh(tent,pipe,trim,side*42,10,end*31,.7,24,.7).rotation.z=side*.99
   }
   const peakEnd=[0,peak,38],hem=[side*43,0,38]
   const knot=[side*15,20,39],foot=[side*9,0,38]
   face(peakEnd,knot,hem,palette[1],!flip)
   face(hem,knot,foot,palette[2],!flip)
   face(peakEnd,knot,[0,0,36],0x211e23,flip)
   face(knot,foot,[0,0,36],0x211e23,flip)
   face([0,peak,-38],[side*43,0,-38],[0,0,-38],palette[0],!flip)
   for(const z of [-39,39]){
     mesh(tent,pipe,wood,side*21.5,peak/2,z,1.7,Math.hypot(43,peak)+8,1.7).rotation.z=side*Math.atan2(43,peak)
   }
   mesh(tent,box,trim,side*16,20,40,7,2,2).rotation.z=side*.22
 }
 mesh(tent,pipe,wood,0,peak,0,2.1,91,2.1).rotation.x=Math.PI/2
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 mesh(tent,geo,0xffffff,0,0,0,1,1,1)
}

// VIS-02. Sections run from tail to nose. Paint the dorsal stripe, flanks
// and bib into the same geometry so coat markings need no extra draw calls.
// The spawn roster is append-only. Assign before visibility sorting and never roll game RNG.
function passAppearances(roster){
 const looks=new WeakMap(),counts=new Map()
 for(const u of roster){
   if(u.i||u.leader||u.silver||u.bell||u.lake)continue
   const kind=u.pack?'wolf':u.kind
   if(!['knight','bear','boar','wolf','spirit'].includes(kind))continue
   const n=counts.get(kind)||0
   looks.set(u,[1,2,3,0,2,0,1,3][n%8])
   counts.set(kind,n+1)
 }
 return looks
}
// Visual state belongs to a pooled rig, never to the save or combat actor.
function fieldRest(u,now,range,reduced){
 if(reduced||range<95||u.walk||u.dead||u.spawn||u.stun>0||u.wind||u.swing>0||u.flash>0)return 0
 if(u.western?u.intent!=='rest':u.state&&u.state!=='idle')return 0
 const phase=(u.home?.[0]??u.x)*.071+(u.home?.[1]??u.y)*.037
 const wave=Math.max(0,Math.sin(now*1.06+phase))
 return wave*wave*Math.min(1,(range-95)/55)
}
function beastTracks(){
 let x,y,side=1
 return (u,reset,bear,now,trail)=>{
  if(reset||!u.walk||u.dead||u.spawn||x==null){
   x=u.x;y=u.y;side=1;return
  }
  const dx=u.x-x,dy=(u.y-y)/.8,d=Math.hypot(dx,dy)
  if(d>64){x=u.x;y=u.y;return}
  const spacing=bear?23:18
  if(d<spacing)return
  const angle=Math.atan2(dx,dy)
  for(let i=spacing;i<=d;i+=spacing){
   x+=dx*spacing/d;y+=dy*.8*spacing/d
   const offset=side*(bear?10:6)
   side=-side
   const px=x+dy*offset/d,py=y-.8*dx*offset/d
   if(Math.hypot((px-226)/156,(py+500)/152)<1||Math.abs(py+755)<75)continue
   if(trail.length>=64)trail.shift()
   trail.push({x:px,y:py,t:now,angle,bear})
  }
 }
}
function winterWolf(T,root,body,u,group,gem,tip,mesh,look=0){
 root.name='winter-wolf'
 const pale=u.leader, dark=0x242731, cream=pale?0xe9e3d5:0xc2b6a0
 const guard=pale?0x66778b:[0x353a46,0x262831,0x684436,0x504846][look]
 const flank=pale?0xa7b5bc:[0x726860,0x484553,0xa57551,0x958778][look]
 const pelt=coatPainter(T)
 pelt(body,[[-23,23,3,5,guard,flank,flank],[-16,23,10,10,guard,flank,flank],
  [-6,24,8,8,pale?0x58697b:dark,flank,cream],[5,23,10,11,guard,flank,cream],
  [13,26,12,pale?16:14,pale?0xa7b5bc:guard,flank,cream],[18,30,10,12,pale?cream:guard,flank,cream],
  [24,31,6,7,guard,flank,cream]])
 const skull=group(body,0,33,22),brush=group(body,0,25,-19)
 skull.name='wolf-head'
 pelt(brush,[[-27,-16,1,1,dark,dark,dark],[-19,-13,4,5,guard,flank,cream],
  [-9,-5,5,6,guard,flank,flank],[1,0,3,4,guard,flank,flank]])
 pelt(skull,[[-5,0,6,7,guard,flank,cream],[2,0,10,9,guard,flank,cream],
  [8,-1,8,7,guard,flank,cream],[11,-3,5,4,flank,cream,cream],[19,-4,4,3,flank,cream,cream]])
 gem(skull,dark,0,-3,19,4,2.8,3)
 const jaw=group(skull,0,-6,7),ears=[]
 jaw.name='wolf-jaw'
 gem(jaw,cream,0,-1,5,4,2,7)
 const limbs=[]
 for(const side of [-1,1]){
  const ear=mesh(skull,tip,guard,side*6,10,1,4.6,14,4)
  ears.push(ear)
  ear.rotation.z=-side*(look===1&&side===-1?.68:.23);ear.rotation.x=-.22
  gem(skull,0xf4b351,side*5.6,1,9,1.6,1.1,1.3)
  mesh(skull,tip,cream,side*8,-2,1,4,12,4).rotation.x=-2.22
  for(const front of [false,true]){
   const upper=gem(root,flank,0,0,0,front?3.9:5,1,front?4.5:6)
   const lower=gem(root,guard,0,0,0,2.6,1,2.8)
   const foot=gem(root,cream,0,0,0,3,2.4,4.5)
   foot.name='wolf-paw'
   limbs.push({side,front,upper,lower,foot})
  }
 }
 function segment(part,x,y,z,toY,toZ){
  const dy=y-toY,dz=z-toZ
  part.position.set(x,(y+toY)/2,(z+toZ)/2)
  part.rotation.x=Math.atan2(dz,dy)
  part.scale.y=Math.hypot(dy,dz)*.59
 }
 let amount=0,phase=0
 return (dt,time,fall,prep,bite,hit,current,reset,rest=0,display=1)=>{
  if(current)u=current
  if(reset)amount=phase=0
  const walking=u.walk&&!u.dead&&!u.spawn
  amount+=((walking?1:0)-amount)*(1-Math.exp(-dt*21))
  if(amount<.001||u.dead||u.spawn)amount=0
  if(walking)phase=(u.stride||0)/(2*Math.PI)
  const cycle=Math.sin(phase*2*Math.PI)*amount
  const breath=Math.sin(time*2.5+u.x*.01)*(1-amount)*(1-fall)
  const crouch=prep*display*(1-fall)
  const lift=cycle*cycle*1.3+breath*.38-2*prep-3*crouch
  const reach=bite*7-prep*3-hit*2
  body.position.set(0,lift,reach)
  body.rotation.set(.12*bite-.09*prep+.23*crouch,.045*cycle,.05*cycle)
  skull.rotation.set(.09*prep-.14*bite+.035*breath-.23*hit,.06*breath+.13*hit,-.1*hit)
  const sniff=rest*(1-amount)
  body.rotation.x+=sniff*.21
  skull.rotation.x+=sniff*(.67+.065*Math.sin(time*10))
  skull.rotation.y+=sniff*.39*Math.sin(time*3.1)
  // The forequarters compress first. The muzzle stays aimed at the target.
  skull.rotation.x-=.19*crouch
  for(const ear of ears)ear.rotation.x=-.22-.93*crouch
  jaw.rotation.x=.34*prep+.12*bite+crouch*(.29+.06*Math.sin(time*39))
  brush.rotation.set(.18*amount+.07*breath+.33*crouch,.18*cycle+.1*breath,0)
  root.rotation.z=fall*1.52
  root.position.y+=fall*9*root.scale.x
  for(const {side,front,upper,lower,foot} of limbs){
   const t=(phase+(front===(side>0)?0:.5))%1
   // Constant backward speed on the ground, eased return through the air.
   const swing=Math.max(0,2*t-1),rise=Math.sin(Math.PI*swing)*amount
   const offset=(t<.5?.25-t:-.25+.5*swing*swing*(3-2*swing))*amount*(pale?49:50)
   const x=side*6.3,z=front?13:-14
   const pawZ=z+side*1.6+offset+(front?bite*8:0),pawY=2.4+rise*5
   const jointZ=z+side*.8+offset*.44+(front?-4:5)+reach*.5
   const jointY=14+lift*.5+rise*3-(front?2:0)*crouch
   segment(upper,x,24+lift-z*.14*crouch,z+reach,jointY,jointZ)
   segment(lower,x,jointY,jointZ,pawY,pawZ)
   foot.position.set(x,pawY,pawZ+1)
  }
 }
}

function coatPainter(T){
 const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
 function pelt(parent,sections){
  const vertices=[],colors=[],faces=[]
  for(let j=0;j<sections.length;j++){
   const [z,y,w,r,top,side,under]=sections[j]
   for(let i=0;i<10;i++){
    const angle=(i+.5)*Math.PI/5,h=Math.sin(angle)
    vertices.push(w*Math.cos(angle),y+r*h,z+(i===1||i===3?-w*.12:0))
    const col=new T.Color(h>.7?top:h<-.6?under:side)
    col.multiplyScalar(1+.065*Math.sin(j*3+i*7)).toArray(colors,colors.length)
    if(j){
     const a=(j-1)*10+i,b=(j-1)*10+(i+1)%10
     faces.push(a,b,b+10,a,b+10,a+10)
    }
   }
  }
  const end=(sections.length-1)*10
  for(let i=1;i<9;i++)faces.push(0,i+1,i,end,end+i,end+i+1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(faces);geo.computeVertexNormals()
  parent.add(new T.Mesh(geo,coat))
 }
 return pelt
}

// The bear plants three paws for the swipe. The boar drives from its hind legs.
function woodlandBeast(T,root,body,bear,group,gem,tip,mesh,silver=false,look=0){
 root.name=bear?'ridge-bear':'forest-boar'
 const pelt=coatPainter(T),torso=group(body),head=group(torso,0,bear?37:24,bear?28:17)
 const [back,fur]=silver?[0xa6b1ae,0x424858]:bear?
  [[0x89563b,0x603927],[0x564241,0x352b31],[0xb07b48,0x805036],[0x805c4a,0x59423b]][look]:
  [[0x42373a,0x705141],[0x312e37,0x493e40],[0x744b36,0x976747],[0x524343,0x826953]][look]
 const dark=silver?0x242532:bear?0x392623:0x352c2a,light=silver?0xd2c6af:bear?0xb58458:0x986e51
 head.name='beast-head'
 pelt(torso,bear?[
  [-40,26,6,7,fur,dark,dark],[-31,27,19,18,fur,fur,dark],
  [-16,28,23,21,back,fur,dark],[-2,30,22,20,back,fur,dark],
  [10,33,24,25,back,fur,dark],[21,34,22,22,back,fur,dark],[31,35,14,14,fur,dark,dark]
 ]:[
  [-27,20,5,7,back,fur,dark],[-19,21,13,13,back,fur,dark],
  [-6,22,16,16,back,fur,dark],[7,24,17,18,back,fur,dark],
  [15,24,15,16,back,light,dark],[23,22,10,11,fur,fur,dark]
 ])
 pelt(head,bear?[
  [-8,1,14,13,back,fur,dark],[2,1,17,16,back,fur,dark],
  [11,0,14,12,fur,fur,dark],[16,-3,10,8,light,light,fur],[25,-4,7,6,light,light,dark]
 ]:[
  [-4,1,12,12,back,fur,dark],[6,-1,13,12,back,fur,dark],
  [13,-4,10,9,fur,light,dark],[23,-8,6,5,light,fur,dark]
 ])
 if(look===3&&!silver){
   // Old pale slash across the brow, clear of the eye.
   const scar=gem(head,0xc49b7a,bear?6:4,bear?10:6,bear?8:6,1,1,7)
   scar.rotation.set(.47,.48,0)
   scar.name='brow-scar'
 }
 if(silver){
   const mane=group(torso,0,46,9)
   mane.name='silver-ruff'
   for(let j=-4;j<=4;j++){
     const a=j*.37
     mesh(mane,tip,j%2?0x83969f:0xc6c9bf,23*Math.sin(a),12*Math.cos(a),-j%3,7,17+3*Math.cos(j),7).rotation.set(-.63,0,-a)
     gem(mane,0x667987,21*Math.sin(a),9*Math.cos(a),4,6,7,7)
   }
   jointPainter(T)(mane)
 }
 gem(head,0x261f22,0,bear?-2:-8,bear?25:23,7,5,3)
 const limbs=[]
 for(const side of [-1,1]){
  if(bear)gem(head,dark,side*12,13,-1,5.5,6,4)
  else{
   mesh(head,tip,dark,side*9,11,2,5,13,4).rotation.z=-side*.54
   mesh(head,tip,0xefd5a4,side*8,-6,18,2.6,look===1&&side<0?7:13,2.6).rotation.z=-side*.43
   gem(head,0x18161a,side*3,-7,25,1.5,1.7,1)
  }
  gem(head,0x171519,side*(bear?10:9),bear?3:0,bear?14:12,2.4,2.1,2.4)
  gem(head,0xe4aa59,side*(bear?10:9),bear?3:0,bear?16:14,1,1,1)
  for(const front of [false,true]){
   const leg=group(body,side*(bear?14:10),bear?31:19,front?(bear?18:12):(bear?-21:-15))
   const ankle=group(leg,0,bear?-27:-16,0)
   gem(leg,front?fur:dark,0,bear?-6:-4,0,bear?10:6,bear?15:10,bear?11:7)
   gem(leg,silver&&front&&side===1?0xd4d1bb:dark,0,bear?-19:-12,0,bear?7:3.8,bear?11:7,bear?8:4)
   const foot=gem(ankle,silver&&front&&side===1?0xf0e9d4:0x292123,0,0,2,bear?8:4,bear?4:3,bear?10:5)
   foot.name=bear?'bear-paw':'boar-hoof'
   if(bear&&front)for(const n of [-1,0,1])gem(ankle,0xc8ab85,n*3,-1,11,1,1.6,3)
   limbs.push({leg,ankle,front,side})
  }
 }
 if(!bear)for(let i=0;i<5;i++)
   mesh(torso,tip,back,0,36+Math.sin(i*.7)*4,12-i*5,3.7,11-i,4).rotation.x=-.72
 let weight=0
 function animate(u,dt,time,fall,prep,impact,hit,reset,rest=0,display=1){
  if(reset)weight=0
  const moving=u.walk&&!u.dead&&!u.spawn
  weight+=((moving?1:0)-weight)*(1-Math.exp(-dt*18))
  if(weight<.001||u.dead||u.spawn)weight=0
  const stride=u.stride||0,cycle=stride/(2*Math.PI),sway=Math.sin(stride)*weight
  const breath=Math.sin(time*(bear?2:3)+u.x*.02)*(1-weight)*(1-fall)
  body.rotation.z=fall*1.53
  body.position.y=fall*(bear?21:14)
  torso.position.set((bear?2:1)*sway+(bear?3*prep:0),breath*.55+sway*sway+(bear?4:-3)*prep,impact*(bear?5:8)-3*prep-hit*2)
  torso.rotation.set((bear?-.16:.13)*prep,.12*prep-.18*impact,.04*sway)
  head.rotation.set(.07+breath*.03+(bear?-.25:.38)*prep+(bear?.25:-.26)*impact+.19*hit,.035*breath-.1*hit,.06*hit)
  const idle=rest*(1-weight)
  // Rotate the spine about the hind hips. Front shoulders follow the same arc.
  const rear=bear?1.04*prep*display*(1-fall):0
  const rise=Math.sin(rear),fold=1-Math.cos(rear)
  if(bear){
   torso.rotation.x-=rear
   torso.position.y+=31*fold+21*rise
   torso.position.z+=31*rise-21*fold
   head.rotation.x+=1.25*rear
   head.rotation.x-=idle*.36
   head.rotation.y+=idle*.45*Math.sin(time*1.8)
  }else{
   const dig=idle*(.76+.24*Math.sin(time*8))
   torso.rotation.x+=dig*.085
   head.rotation.x+=dig*.29
   head.rotation.y+=idle*.28*Math.sin(time*4)
  }
  const length=bear?27:16
  // Western patrols and ordinary pursuit accumulate distance in different units.
  const span=bear&&u.western?44:2*Math.PI/(u.western?.1:.125)
  for(const {leg,ankle,front,side} of limbs){
   const paw=bear&&front&&side<0
   const t=(cycle+(bear?(side>0?.5:0)+(front?.25:0):(front===(side>0)?0:.5)))%1
   const stance=bear?.62:.5,swing=Math.max(0,(t-stance)/(1-stance))
   const travel=span*weight*(t<stance?stance/2-t:stance*(swing*swing*(3-2*swing)-.5))
   const angle=-Math.asin(travel/length)
   leg.rotation.set(angle-(paw?1.72*prep+.94*impact:0),0,paw?-.67*prep+.36*impact:0)
   leg.position.y=(bear?31:19)+length*(Math.cos(angle)-1)+weight*Math.sin(Math.PI*swing)*(bear?5:4)
   if(bear&&front){
    leg.position.z=18-39*fold
    leg.position.y+=39*rise
    leg.rotation.x-=(paw?.19:1.06)*rear
    leg.rotation.z+=side*.29*rear
   }
   ankle.rotation.x=-angle
  }
 }
 return {bear,animate}
}

// VIS-04C. Fixed boots share the terrain. Each movable part is one coloured mesh.
function campResident(T,scene,land,p,group,mesh,gem,pipe,box){
 const smith=p.role==='smith',guide=p.role==='guide',heal=p.role==='heal',shop=p.role==='shop'
 const [cloth,fold,trim,hair,phase]={
  heal:[0x34756c,0x1c4548,0xc5b487,0x763c24,.6],
  guide:[0x8f4331,0x522a28,0xad9374,0xb6ad9b,2.8],
  smith:[0x435369,0x243044,0xa26540,0x432822,4.5],
  shop:[0x794569,0x452c47,0xd0aa75,0x593b2d,1.7]
 }[p.role]
 const leather=0x543427,skin=smith?0xb47552:0xd29a72,metal=0x4f5d68
 const width=smith?11:guide?10:8, yaw=smith?-.11:p.x<0?.62:-.62
 const base=group(land,p.x,1,p.y/.8)
 base.rotation.y=yaw
 for(const side of [-1,1]){
  const x=side*(smith?6:5)
  gem(base,leather,x,4,side+2,4.6,4,7)
  mesh(base,pipe,leather,x,11,side,4,13,4)
  mesh(base,pipe,trim,x,16,side,4.5,3,4.5)
  gem(base,fold,x,24,side,5,12,5)
 }
 const root=group(scene,p.x,1,p.y/.8)
 root.name='camp-'+p.role
 root.rotation.y=yaw
 const body=group(root,0,32,0),head=group(body,0,21,0)
 const side=p.x<0?-1:1
 const arm=group(body,side*(width+2),8,2)
 const batch=jointPainter(T)
 const hem=heal||shop?16:10
 mesh(body,new T.CylinderGeometry(.72,1,1,10),fold,0,-hem/2,0,width+3,hem,9)
 gem(body,cloth,0,10,0,width+1,13,8)
 mesh(body,pipe,leather,0,2,0,width,4,8)
 mesh(body,box,0xc59756,0,2,8,5,3,1)
 for(const s of [-1,1]){
  gem(body,cloth,s*width,13,0,4.8,8,5)
  gem(body,guide||shop?trim:fold,s*6,18,-1,7,4,8)
 }
 gem(body,fold,-side*(width+1),5,2,3.8,8,4).rotation.x=-.35
 gem(body,leather,-side*(width+1),-1,5,3,4,3)
 gem(arm,fold,0,0,5,3.6,3.7,7)
 gem(arm,leather,0,0,11,3,3.6,3.6)
 gem(head,hair,0,6,-1,7.4,9,7)
 gem(head,skin,0,5,2,6.4,8,6)
 gem(head,skin,0,4,8,1.5,2,1.5)
 for(const s of [-1,1])gem(head,0x482d25,s*2.6,6,7.2,1.7,.8,1)
 if(guide||smith){
  gem(head,hair,0,0,5,5.8,guide?7:5,4)
  for(const s of [-1,1])gem(head,hair,s*2,2,7.8,3,1.4,1.5)
 }
 if(guide){
  gem(head,fold,0,11,-1,8,6,8)
  mesh(head,pipe,leather,0,9,0,8.3,3,8)
  mesh(base,pipe,leather,side*14,32,13,1.8,64,1.8)
  gem(base,trim,side*14,63,13,3,5,3)
 }else if(smith){
  mesh(body,box,0x844528,0,5,8,16,25,2)
  for(const s of [-1,1])mesh(body,box,leather,s*6,17,6,2,8,2).rotation.x=-.45
  mesh(arm,pipe,leather,0,0,17,1.5,24,1.5).rotation.x=Math.PI/2
  mesh(arm,box,metal,0,2.5,27,7,6,7)
  mesh(arm,box,0xa3a6a3,0,-.5,27,7.5,2,7.5)
 }else if(heal){
  gem(head,cloth,0,10,-3,8,7,8)
  mesh(head,pipe,trim,0,9,-1,7.8,2,7.8)
  gem(arm,0x61b8a0,0,5,11,3.3,4,3.3)
  mesh(arm,pipe,0xe2b16d,0,9,11,1.6,3,1.6)
  mesh(body,box,leather,0,11,8,3,24,1).rotation.z=.76
  gem(body,leather,8,0,6,5,5,4)
 }else{
  gem(head,hair,0,8,-8,5,5,5)
  gem(head,cloth,0,12,-1,8.2,5,8.3)
  mesh(head,pipe,trim,0,10,-1,8.4,2,8.4)
  gem(body,trim,0,19,6,7,3,4)
  mesh(arm,pipe,0xe5c28c,0,3,12,2.5,15,2.5).rotation.z=1.32
  mesh(arm,pipe,0x913932,0,3,12,2.8,3,2.8).rotation.z=1.32
 }
 batch(head);batch(arm);batch(body)
 function pose(time,x,y,w,h,still){
  root.visible=Math.abs(p.x-x)<w/2+40&&Math.abs(p.y-y)<h*.53+65
  if(!root.visible)return
  const t=time*(1+phase*.038)+phase
  const breath=still?0:Math.sin(t*1.63)
  const gesture=still?0:Math.max(0,Math.sin(t*.78))**4
  body.position.y=32+breath*.37
  body.rotation.z=breath*.022
  body.rotation.x=.045+gesture*(guide?.025:.09)
  head.rotation.y=still?0:.17*Math.sin(t*.89)+side*gesture*(guide?.52:.32)
  head.rotation.x=.02+gesture*(guide?-.12:.31)-breath*.025
  if(smith){
   const lift=still?.18:forgeSwing(time)
   body.position.y=32+lift*.8
   body.rotation.z=0
   body.rotation.x=-lift*.12
   arm.rotation.set(-lift*.98,0,0)
   head.rotation.set(.32+lift*.08+breath*.023,-.36+gesture*.12,0)
   return
  }
  arm.rotation.x=guide?0:-(heal?.18+gesture*.99:.24+gesture*.54)
  arm.rotation.y=guide?0:-side*(.18+gesture*.36)
  // The guide scans the trail, Ruta tilts her vial, Lada reads the scroll.
  const inspect=still?0:Math.max(0,Math.sin(t*.46+1.8))**6
  if(guide)head.rotation.y-=side*.66*inspect
  if(heal)arm.rotation.z=side*.55*gesture
  if(shop){
   head.rotation.x+=.29*inspect
   arm.rotation.x-=.56*inspect
   arm.rotation.y-=side*.23*inspect
  }
 }
 pose.exhale=(vapor,now,storm)=>{if(root.visible)vapor.breathe(p,head,2,10,now,false,storm)}
 return pose
}

// A pair of blows followed by a longer inspection. Impact at 0 and 1.2 s.
function forgeSwing(time){
 const t=time%4.8
 const u=t<1.2?t:t-1.2,end=t<1.2?1.2:3.6
 const ease=x=>x*x*(3-2*x)
 if(u<.24)return .22*ease(u/.24)
 if(u<end-.94)return .22+.025*Math.sin((u-.24)*Math.PI*2/(end-1.18))
 if(u<end-.24)return .22+.78*ease((u-end+.94)/.7)
 return 1-ease((u-end+.24)/.24)
}

function fieldSmithy(land,group,mesh,gem,pipe,box,iron,wood){
 const hearth=group(land,-142,1,303/.8)
 const slate=[0x554b48,0x665b54,0x76685b,0x51494a]
 mesh(hearth,pipe,0x392a28,0,11,0,21,21,20)
 for(let row=0;row<3;row++)for(let j=0;j<12;j++){
  const a=(j+row*.5)*Math.PI/6
  if(row===2&&Math.sin(a)>.4)continue
  const brick=mesh(hearth,box,slate[(j*3+row)%4],18*Math.sin(a),5+row*9,18*Math.cos(a),10,9,8)
  brick.rotation.y=a;brick.rotation.z=.055*Math.sin(j*7)
 }
 mesh(hearth,pipe,0xb63216,0,21,0,14,3,14)
 for(let i=0;i<21;i++){
  const r=Math.sqrt(i)*2.8
  gem(hearth,[0xffb13c,0x6c2519,0xf45015,0x352625][i%4],Math.cos(i*2.4)*r,23+i%3,Math.sin(i*2.4)*r,4,3,4)
 }
 // Leather bellows between two wooden leaves and an iron nozzle.
 mesh(hearth,pipe,iron,21,16,0,3,23,3).rotation.z=1.57
 mesh(hearth,box,wood,38,6,0,14,12,12)
 gem(hearth,0x813c23,40,18,0,16,7,10)
 for(const side of [-1,1]){
  mesh(hearth,box,wood,40,18+side*5,0,26,2,15).rotation.z=side*.13
  mesh(hearth,box,wood,56,18+side*7,0,13,2,3)
 }
 const tub=group(land,-183,1,278/.8)
 mesh(tub,pipe,wood,0,11,0,14,22,14)
 for(const y of [5,19])mesh(tub,pipe,iron,0,y,0,14.6,2,14.6)
 mesh(tub,pipe,0x467486,0,22,0,12,1,12)
 mesh(tub,box,0xa9cdd2,-3,22.7,3,11,.4,1).rotation.y=.28
 const rack=group(land,-194,1,211/.8)
 rack.rotation.y=.95
 for(const s of [-1,1]){
  mesh(rack,box,wood,s*23,19,0,5,38,6)
  mesh(rack,box,wood,0,18+s*12,0,52,5,4)
 }
 for(let j=-1;j<=1;j++){
  const tool=group(rack,j*15,2,7)
  tool.rotation.z=j*.09
  mesh(tool,pipe,wood,0,21,0,1.7,42,1.7)
  mesh(tool,box,0x778490,2,39,0,12,6,5)
  if(j!==0)mesh(tool,box,0xc4d1cd,8,38,0,3,11,4)
 }
}

// Small static props share the existing land batch and solid footprints.
function homesteadSupplies(parent,group,mesh,gem,box,pipe,kind){
 const iron=0x444249,oak=0x905834
 if(kind==='wood'){
   for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){
     const x=(j-(2-i)/2)*7,y=4+i*6,z=1.3*Math.sin(j*5+i)
     mesh(parent,pipe,(j+i)%2?0x50392e:0x65412d,x,y,z,3.65,17,3.65).rotation.x=Math.PI/2
     mesh(parent,pipe,0xc18b54,x,y,z+8.7,2.95,.6,2.95).rotation.x=Math.PI/2
   }
   gem(parent,0xdbe5e8,-1,19,0,6,1.8,8)
   return
 }
 const barrel=group(parent,0,0,0)
 barrel.rotation.y=.31
 mesh(barrel,pipe,oak,0,11,0,9,21,9)
 for(const y of [4,17])mesh(barrel,pipe,iron,0,y,0,9.6,2.1,9.6)
 mesh(barrel,pipe,0xae7846,0,21.6,0,8,.8,8)
 for(const z of [-3,2])mesh(barrel,box,0x71472c,0,22.1,z,14,.45,.7)
 mesh(barrel,pipe,0x49332a,4,22.5,0,1.5,1,1.5)
 gem(barrel,0xd6e3e7,-4,22.5,-3,5,1.1,4)
}

// A broken saw shed, stacked trunks and charcoal ovens. Static sector geometry.
function timberYard(land,group,mesh,gem,box,pipe,tip,yard){
 const snow=0xe2e9ec,wood=0x583b2d,bark=0x422f2a,iron=0x34414b
 const beam=(g,c,...v)=>mesh(g,box,c,...v)
 const shed=group(land,yard.mill[0],0,yard.mill[1]/.8)
 shed.rotation.y=-.09
 for(const x of [-70,0,70])for(const z of [-44,44]){
   const broken=x===70&&z>0
   beam(shed,wood,x,broken?17:36,z,9,broken?34:72,9)
   gem(shed,0x5b626a,x,5,z,12,8,12)
   if(!broken)beam(shed,bark,x,57,z*.73,6,39,6).rotation.x=-Math.sign(z)*.74
 }
 for(let j=0;j<9;j++)beam(shed,j%2?wood:0x714c35,0,9+j*7,-45,151-j%3,6,6)
 beam(shed,bark,0,86,0,177,9,9)
 for(const side of [-1,1])for(let i=0;i<15;i++){
   if(side>0&&i>=10&&i!==12)continue
   const x=-80+i*11.5,z=side*30,y=78+Math.sin(i*4)*1.2
   beam(shed,i%3?0x674332:wood,x,y,z,11.8,5,69).rotation.x=side*.39
   if(i!==12||side<0)beam(shed,i%3?snow:0xcddfe8,x,y+4,z,11.7,4,65+Math.sin(i)*4).rotation.x=side*.39
 }
 beam(shed,0x906343,0,22,27,115,9,24)
 for(const x of [-43,43])beam(shed,bark,x,10,27,11,21,16)
 const blade=mesh(shed,pipe,iron,18,27,27,17,3,17)
 blade.rotation.x=Math.PI/2
 for(let i=0;i<8;i++)mesh(shed,tip,0x839299,18+17*Math.sin(i*.785),27+17*Math.cos(i*.785),27,3,7,2).rotation.z=-i*.785
 for(const [x,y] of yard.logs){
   const rack=group(land,x,0,y/.8)
   rack.rotation.y=x%3*.1
   for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
     const z=(i-1+j*.5)*13,h=7+j*11,len=80+Math.sin(i*5+j)*7
     mesh(rack,pipe,bark,0,h,z,7,len,7).rotation.z=1.57
     for(const side of [-1,1])mesh(rack,pipe,0xc39261,side*len/2,h,z,5.8,1,5.8).rotation.z=1.57
     if(!i||i===2-j)gem(rack,snow,0,h+6,z,38,3,6)
   }
 }
 for(const [x,y] of yard.kilns){
   const kiln=group(land,x,0,y/.8)
   kiln.rotation.y=x%7*.13
   gem(kiln,0x393638,0,5,0,38,33,38)
   gem(kiln,0x9babb5,0,28,-4,28,12,26)
   gem(kiln,snow,0,32,-5,24,10,22)
   mesh(kiln,pipe,0x423739,0,41,0,8,15,8)
   beam(kiln,0x211e23,0,9,35,15,18,6)
   for(const i of [-1,1])beam(kiln,0x625048,10*i,10,35,6,21,8)
   beam(kiln,0x75665e,0,21,34,29,6,10)
   if(west?.coal){
     const rank=west.coal.ovens.find(p=>p.x===x).rank
     const sign=group(kiln,0,30,33)
     beam(sign,0x513a2a,0,0,0,21,15,3)
     const mark=(x,y,w,h,a=0)=>{beam(sign,0xf5d59c,x,y,2,w,h,1).rotation.z=a}
     if(rank===0){mark(-2,0,2,13,-.38);mark(3,3,6,5,-.3)}
     if(rank===1){
       mark(0,0,2,12)
       for(const side of [-1,1])for(const h of [2,-2])mark(side*3,h,7,2,-side*.65)
     }
     if(rank===2){mark(0,-4,15,2);mark(6,-2,6,2,.8);mark(-2,1,10,2);mark(-6,3,2,5)}
   }
 }
}

// A split crimson standard with the pale chevron of the White Watch.
function watchPennant(g,mesh,box,x,y,z,cloths){
 if(cloths){
   const pivot=new THREE.Group()
   pivot.position.set(x,y,z);g.add(pivot)
   g=pivot;x=y=z=0
 }
 const strip=(color,dx,dy,dz,w,h)=>mesh(g,box,color,x+dx,y+dy,z+dz,w,h,1.2)
 strip(0x553730,0,0,0,19,2)
 const first=g.children.length
 for(let i=-2;i<=2;i++){
   const h=[28,24,19,22,26][i+2]
   strip(i%2?0x87342e:0xa34432,i*3,-h/2,Math.cos(i),3,h)
 }
 for(const side of [-1,1])strip(0xffdfa0,side*3,-10,2.5,8,2).rotation.z=-side*.65
 if(cloths)cloths.push(g.children.slice(first))
}
// Broken curtain wall, garrison graves and the snowbound bell chapel.
// Static meshes are baked into the same sectors as the nearby cliffs.
function fallenField(land,group,mesh,gem,box,pipe,tip,v,cloths){
 const frost=0xe2e9ee,blue=0xa3b6c8,iron=0x293544,wood=0x543832,red=0x842f2b,brass=0xc48a46
 const stone=[0x5b6068,0x79838f,0x655f5e,0x505969,0x8b8881]
 const beam=(g,k,...args)=>mesh(g,box,k,...args)
 const pole=(g,k,...args)=>mesh(g,pipe,k,...args)
 function banner(g,x,y,z){
   pole(g,wood,x,y,z,2,62,2)
   mesh(g,tip,brass,x,y+35,z,4,10,4)
   for(let j=0;j<6;j++){
     const len=29+(j%3)*3-2*j
     beam(g,j===2?brass:red,x+len/2,y+25-j*4,z+Math.sin(j)*1.4,len,4.4,2).rotation.z=-.11
   }
 }
 for(const [i,[x,y,n]] of v.walls.entries()){
   const part=group(land,x,0,y/.8)
   part.rotation.y=Math.sin(i*9)*.15
   for(let j=0;j<n;j++){
     const w=n>4?43:34
     beam(part,stone[(i+j)%5],0,7+14*j,0,w,14,31).rotation.y=.07*Math.cos(i*5+j)
     if(j%2===0)beam(part,stone[(i+j+2)%5],6,7+j*14,16,15,13,3)
   }
   gem(part,frost,-2,14*n,1,24,6,21)
   gem(part,blue,12,4,22,12,7,10)
   if(n>4)banner(part,0,n*14+22,0)
   if(n<3)beam(part,wood,-12,13,15,6,47,6).rotation.z=.83
 }
 for(const [i,[x,y]] of v.graves.entries()){
   const g=group(land,x,0,y/.8)
   g.rotation.y=.21*Math.sin(i*6.7)
   gem(g,blue,0,2,9,13,5,25)
   gem(g,frost,1,4,9,12,5,23)
   const h=17+(i*13)%17
   if(i%5===0){
     const trunk=group(g,-7,0,-10)
     trunk.rotation.z=i%2?-.16:.22
     let x=0,y=0
     for(let j=0;j<4;j++){
       const side=(j+i)%2?1:-1
       const limb=(a,b,c,d,w,k)=>{
         beam(trunk,k,(a+c)/2,(b+d)/2,0,w,Math.hypot(c-a,d-b),w).rotation.z=Math.atan2(a-c,d-b)
       }
       limb(x,y,x+side*4,y+18,5-j,0x483736)
       const u=x+side*(20-j*3)
       limb(x+side*4,y+18,u,y+24,3-j*.5,0x55413c)
       limb(u,y+24,u+side*4,y+36-j,1.4,0x392e30)
       if(j<2)limb(u,y+24,u+side*9,y+27,1,0x392e30)
       x+=side*4;y+=18
     }
   }
   const marker=group(g,0,0,-6)
   marker.rotation.z=.27*Math.sin(4*i)
   if(i%3){
     beam(marker,wood,0,h/2,0,4,h,5)
     beam(marker,wood,0,h*.7,0,18,4,5)
     if(i%2){
       beam(marker,red,-5,h*.7,0,3,6,6)
       beam(marker,0x9d4436,-6,h*.7-6,3,2,10,1).rotation.z=-.23
     }
     gem(marker,frost,1,h*.7+2,0,10,2,4)
   }else{
     beam(marker,stone[i%5],0,h/2,0,15,h,7)
     beam(marker,iron,0,h*.63,4,2,9,1)
     gem(marker,frost,0,h,1,10,4,6)
   }
 }
 for(const [i,[x,y]] of v.relics.entries()){
   const g=group(land,x,3,y/.8)
   g.rotation.y=i*2.4
   if(i%3!==1){
     const sh=group(g)
     sh.rotation.x=i%4?.26:1.04
     sh.position.y=i%4?3:12
     pole(sh,iron,0,0,0,14,4,14)
     pole(sh,i%2?red:0x385569,0,2,0,12,2,12)
     gem(sh,brass,0,4,0,4,3,4)
     gem(sh,frost,4,4,-6,9,2,5)
   }
   if(i%3){
     const sword=group(g,15,4,3)
     sword.rotation.z=i%2?1.52:-.39
     beam(sword,0x8495a0,0,7,0,4,33,2)
     beam(sword,brass,0,23,0,15,3,4)
     pole(sword,wood,0,30,0,2,12,2)
     gem(sword,brass,0,37,0,3,3,3)
   }
 }
 // Low silhouettes beside the evacuation road. All parts share the terrain bake.
 const sled=group(land,-1350,0,-2110/.8)
 sled.rotation.y=-.38
 for(const side of [-1,1]){
   const x=side*14
   beam(sled,wood,x,3,0,4,6,65)
   beam(sled,wood,x,8,-36,4,5,15).rotation.x=.83
   beam(sled,iron,x,5,-37,4.5,2,16).rotation.x=.83
   for(const z of [-20,19])beam(sled,wood,x,10,z,4,11,5)
 }
 for(let j=0;j<7;j++)beam(sled,j%2?0x976444:0x764631,0,14,j*8-24,37,3,7)
 const bale=group(sled,-2,23,6)
 bale.rotation.y=.13
 beam(bale,0x8b4536,0,0,0,26,15,28)
 for(const x of [-8,8])beam(bale,0xd1a068,x,0,0,2,16,29)
 gem(bale,frost,4,8,5,14,3,11)
 gem(sled,frost,-7,16,-19,14,3,10)
 for(let j=0;j<3;j++){
   const sack=group(sled,28+j*11,5,12+j*j*6)
   sack.rotation.y=j*1.9
   gem(sack,j===1?0x927055:0xbc9161,0,0,0,9,8,13)
   gem(sack,wood,0,2,-11,4,3,3)
   gem(sack,frost,2,6,3,7,2,8)
 }
 // A split spruce. Pale splinters point along the fallen trunk.
 const snag=group(land,-2160,0,-1720/.8)
 snag.rotation.y=.26
 pole(snag,wood,-33,10,0,10,22,10)
 for(let j=0;j<5;j++)mesh(snag,tip,j%2?0xd4a066:0x97603a,-39+j*3,23,j%2*6-3,3,10+j*7%13,3).rotation.z=-.29
 pole(snag,0x533831,12,6,0,7,74,7).rotation.z=1.53
 pole(snag,0xc79562,-25,7,0,6,2,6).rotation.z=1.53
 for(let j=0;j<4;j++){
   const x=-13+j*16
   beam(snag,wood,x+6,8,0,3,3,26).rotation.y=j%2?.69:-.65
   gem(snag,frost,x,13,0,12,3,6)
 }
 // The same chevron as the tower, on a broken standard below the breach.
 const stand=group(land,-1622,0,-2990/.8)
 stand.rotation.z=-.34
 pole(stand,wood,0,23,0,2,53,2)
 mesh(stand,tip,brass,0,52,0,4,10,4)
 watchPennant(stand,mesh,box,0,43,3,cloths)
 const buckler=group(land,-1600,6,-2978/.8)
 buckler.rotation.x=.48
 pole(buckler,iron,0,0,0,14,4,14)
 pole(buckler,red,0,2,0,12,2,12)
 gem(buckler,brass,0,4,0,5,4,5)
 gem(buckler,frost,-6,5,-4,8,3,6)
 const chapel=group(land,v.chapel[0],0,v.chapel[1]/.8)
 const roof=0x394053
 beam(chapel,stone[3],0,8,0,155,16,150)
 for(let j=0;j<5;j++)for(let i=-2;i<=2;i++){
   beam(chapel,stone[(i+2+j*2)%5],i*27,22+j*14,0,27,14,127)
 }
 for(const side of [-1,1]){
   for(const z of [-52,0,52]){
     beam(chapel,stone[0],side*69,38,z,13,76,17)
     gem(chapel,frost,side*69,77,z,11,5,13)
   }
   for(let j=0;j<7;j++){
     const x=side*(j+.5)*11,y=132-(j+.5)*8
     beam(chapel,roof,x,y,0,15,7,162).rotation.z=-side*.63
     beam(chapel,j%3?frost:0xcbd9e1,x,y+5,0,15,5,160-j%2*3).rotation.z=-side*.63
   }
   beam(chapel,iron,side*44,49,64,13,30,3)
   beam(chapel,0xeeae63,side*44,49,66,6,24,2)
   beam(chapel,wood,side*44,51,68,8,3,2)
 }
 for(let j=0;j<6;j++)beam(chapel,stone[j%5],0,89+j*8,0,119-19*j,8,125)
 beam(chapel,wood,0,35,66,36,48,6)
 for(const sign of [-1,1]){
   beam(chapel,stone[1],sign*21,36,68,7,54,10)
   beam(chapel,stone[1],sign*11,67,68,31,7,10).rotation.z=-sign*.59
   beam(chapel,iron,0,34+sign*12,70,35,4,3)
 }
 for(let j=0;j<3;j++)beam(chapel,stone[1],0,3+j*4,83-j*6,58-j*6,6,14)
 // Seven amber panes above the lintel, between paired garrison standards.
 for(const side of [-1,1])watchPennant(chapel,mesh,box,side*30,81,69,cloths)
 for(let i=0;i<7;i++){
   const a=i*Math.PI*2/7
   beam(chapel,i%2?0xf5bc67:0xffe7af,Math.sin(a)*10,96+Math.cos(a)*10,64,4,9,2).rotation.z=-a
 }
 gem(chapel,brass,0,96,65,5,5,2)
 const tower=group(chapel,0,116,-25)
 beam(tower,wood,0,11,0,44,23,44)
 for(const x of [-17,17])for(const z of [-17,17])beam(tower,wood,x,37,z,6,36,6)
 mesh(tower,tip,brass,0,37,0,12,25,12)
 pole(tower,brass,0,26,0,13,4,13)
 mesh(tower,tip,roof,0,77,0,37,59,37)
 mesh(tower,tip,frost,0,86,0,31,51,31)
 beam(tower,iron,0,116,0,3,32,3)
 beam(tower,iron,0,122,0,17,3,3)
}

// Baked with the surrounding trees. Keep the road south of the wreck clear.
function wreckedCaravan(T,land,group,mesh,gem,box,pipe,iron,snow,{sites}){
 const [cart,guard,trader]=sites
 const oak=0x795036,bark=0x472e26,cloth=0x85352d,brass=0xc69854
 const beam=(p,k,...args)=>mesh(p,box,k,...args)
 const bed=group(land,cart.x,18,cart.y/.8)
 bed.rotation.set(.29,-.28,-.14)
 for(let j=-2;j<=2;j++)beam(bed,j%2?oak:bark,0,0,j*9,91,6,8)
 for(const side of [-1,1]){
   for(let j=0;j<3;j++)beam(bed,oak,side*j*5,6+j*7,side*22,92-j*12,6,4)
   for(const x of [-34,34])beam(bed,bark,x,11,side*23,5,29,6)
   beam(bed,bark,65,-1,side*12,57,5,5).rotation.y=side*.16
 }
 function wheel(p,x,y,z,tilt){
   const w=group(p,x,y,z)
   w.rotation.x=tilt
   w.add(new T.Mesh(new T.TorusGeometry(16,2.6,5,14),meshMaterial))
   for(let i=0;i<4;i++)beam(w,oak,0,0,0,32,2,3).rotation.z=i*Math.PI/4
   mesh(w,pipe,brass,0,0,0,5,8,5).rotation.x=Math.PI/2
 }
 const meshMaterial=beam(bed,iron,0,-4,0,83,3,5).material
 wheel(bed,-30,-6,26,0)
 wheel(bed,29,-6,-26,.18)
 wheel(land,47,6,-2499/.8,1.43)
 for(let j=0;j<7;j++){
   const x=-38+j*9
   gem(bed,cloth,x,24,-6,10,10+6*Math.cos(j*.8),19)
   gem(bed,snow,x,31+6*Math.cos(j*.8),-8,10,4,17)
 }
 beam(bed,brass,21,18,11,19,6,14)
 beam(bed,0xffe2b0,21,22,11,18,2,13)
 for(const [x,y] of [[-76,-2565],[-64,-2501],[21,-2577],[53,-2555]]){
   const bundle=group(land,x,6,y/.8)
   bundle.rotation.y=x*.31
   gem(bundle,0xc5a577,0,2,0,16,9,10)
   beam(bundle,bark,0,3,0,3,16,18)
   gem(bundle,snow,4,9,-2,9,3,7)
 }
 for(const [x,y,a] of [[guard.x,guard.y,.9],[30,-2593,-.54]]){
   const man=group(land,x,4,y/.8)
   man.rotation.y=a
   gem(man,0x35465b,0,3,0,12,8,17)
   gem(man,iron,0,4,-19,8,8,9)
   for(const side of [-1,1]){
     beam(man,bark,side*6,1,20,8,8,23).rotation.y=side*.23
     beam(man,0x455064,side*14,1,-3,6,7,21).rotation.y=side*.52
   }
   gem(man,snow,2,9,4,10,4,13)
   mesh(man,pipe,brass,-20,1,3,13,4,13)
   mesh(man,pipe,cloth,-20,4,3,11,3,11)
   gem(man,iron,-20,6,3,4,3,4)
 }
 const seated=group(land,trader.x,0,trader.y/.8)
 gem(seated,0x285453,0,17,0,14,19,11)
 for(const i of [-1,1]){
   gem(seated,bark,i*7,7,10,6,7,12)
   gem(seated,0x376661,i*12,18,5,5,10,6)
 }
 gem(seated,0xc18a5b,0,36,3,9,10,9)
 gem(seated,0x61412d,0,32,10,7,7,4)
 gem(seated,cloth,0,44,1,11,7,11)
 gem(seated,0xd4bd95,0,41,2,12,3,12)
}

// Snow-covered trail signs, a votive niche and a stranded timber sled.
function roadside(land,group,mesh,gem,box,pipe,iron,snow){
 const timber=0x624431,brass=0xd0984f
 const plank=(p,k,...args)=>mesh(p,box,k,...args)
 for(const p of west.posts){
   const post=group(land,p.x,0,p.y/.8)
   post.rotation.z=.04*Math.sin(3*p.index+1)
   mesh(post,pipe,timber,0,34,0,4,69,4)
   gem(post,snow,0,69,0,6,4,6)
   gem(post,0x65707c,1,3,0,11,6,9)
   p.roads.forEach((r,j)=>{
     const side=Math.sign(r.x-p.x)||1
     const arm=group(post,0,59-j*14,6)
     arm.rotation.z=.09*Math.sign(p.y-r.y)
     const ink=[0x926338,0x793d32,0x405650][j]
     plank(arm,ink,side*7,0,0,39,11,4)
     for(let k=0;k<5;k++)plank(arm,ink,side*(27+k),0,0,1.2,10-2*k,4)
     gem(arm,snow,side*6,5,0,20,2.6,3)
     gem(arm,iron,0,0,2.4,1.6,1.6,1)
     for(const sign of [-1,1])plank(arm,0xf2d195,side*21,sign*2,2.4,6,1.5,1).rotation.z=-side*sign*.68
   })
 }
 const niche=group(land,-1730,0,-2410/.8)
 for(let i=0;i<4;i++)plank(niche,i%2?0x687386:0x515667,0,5+i*9,0,39-i*4,9,30-i*3)
 plank(niche,iron,0,51,-5,32,31,10)
 for(const side of [-1,1]){
   plank(niche,0x747883,side*15,51,3,6,33,19)
   for(const [h,k] of [[72,timber],[77,snow]])
     plank(niche,k,side*11,h,0,30,6,39).rotation.z=-side*.57
   mesh(niche,pipe,0xefd29a,side*7,40,12,2,8,2)
   gem(niche,0xffaa38,side*7,46,12,1.5,3,1.5)
 }
 gem(niche,brass,0,56,3,8,8,2)
 plank(niche,0x983732,11,29,15,6,28,3).rotation.z=.21
 const sled=group(land,-1333,0,219/.8)
 sled.rotation.set(.1,.2,-.095)
 for(const side of [-1,1]){
   plank(sled,timber,0,4,side*13,67,5,4)
   plank(sled,timber,36,9,side*13,17,5,4).rotation.z=.78
   for(const x of [-23,20])plank(sled,timber,x,10,side*13,4,14,4)
 }
 for(let i=0;i<7;i++)plank(sled,i%2?0x845639:timber,i*9-27,16,0,8,4,35)
 gem(sled,snow,-11,19,3,24,6,17)
 gem(sled,0x875342,15,24,-4,13,10,11)
 plank(sled,iron,15,26,-4,3,17,22)
}

function fallenPines(land,group,mesh,gem,pipe,snow,field){
 for(const [x,y,a] of field.snags){
   const trunk=group(land,x,7,y/.8)
   trunk.rotation.y=a
   mesh(trunk,pipe,0x563d32,0,0,0,9,86,9).rotation.z=Math.PI/2
   mesh(trunk,pipe,0xb78a59,43,0,0,7,2,7).rotation.z=Math.PI/2
   for(let i=0;i<5;i++){
     const side=i%2?1:-1
     mesh(trunk,pipe,0x644431,i*15-32,5,side*9,2,18,2).rotation.x=side*1.04
     gem(trunk,snow,i*15-31,8,0,14,3+i%3,8)
   }
   for(let i=0;i<4;i++)gem(trunk,0x473831,-41,3+i*3,7*i-11,8,12,6)
 }
 for(const brook of field.brooks)for(let i=1;i<brook.length-1;i++){
   const [x,y]=brook[i],side=i%2?1:-1
   for(let j=0;j<3;j++){
     const px=x+side*(14+7*j),z=y/.8+Math.sin(i*j)*11
     gem(land,0x525d6a,px,1,z,6+j,4+j,6)
     gem(land,snow,px,4+j,z-1,5+j,2,5)
   }
 }
}

// Each bird uses a single mesh. Only wing vertices change in flight.
// One depth-tested batch, with a fixed particle budget independent of attack rate.
function battleSnow(T,scene,trees,limit){
 const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({color:0xe1f3fc,roughness:1,flatShading:true}),limit)
 mesh.name='battle-snow'
 mesh.frustumCulled=false
 mesh.visible=false
 mesh.count=0
 scene.add(mesh)
 const pose=new T.Object3D(),flakes=[],shaken=new WeakMap()
 let next=0,last=-Infinity,active=false
 function burst(now,x,y,h,n){
  for(let j=0;j<n;j++){
   const a=j*2.4+x*.17,r=h?h*(.12+.08*(j%3)):6
   const speed=h?13+j%4*5:55+j%5*13
   const p=flakes[next]??={}
   next=(next+1)%limit
   p.at=now+(h?j*.013:0)
   p.x=x+r*Math.cos(a);p.z=y/.8+r*Math.sin(a)
   p.y=h?h*(.38+.07*(j%5)):3
   p.vx=speed*Math.cos(a);p.vz=speed*Math.sin(a)
   p.vy=h?-9:85+j%4*22
   p.size=(h?2:1)+j%4*.72
  }
 }
 function hit(now,x,y){
  if(now-last<.14)return
  last=now;active=true
  if(Math.abs(y+755)>=72&&Math.hypot((x-226)/156,(y+500)/152)>=1)burst(now,x,y,0,10)
  let best=105**2,tree
  for(const t of trees){
   if(!t[4])continue
   const d=(t[0]-x)**2+((t[1]-y)/.8)**2
   if(d<best&&now-(shaken.get(t)??-Infinity)>4){best=d;tree=t}
  }
  if(tree){
   shaken.set(tree,now)
   burst(now,tree[0],tree[1],tree[2],14)
  }
 }
 function draw(now){
  if(!active)return
  if(now-last>1.6)active=false
  let count=0
  for(const p of flakes){
   const t=now-p.at
   if(t<0||t>1.4)continue
   const height=p.y+p.vy*t-270*t*t
   if(height<=0)continue
   pose.position.set(p.x+p.vx*t,height,p.z+p.vz*t)
   pose.rotation.set(t*6,p.x+t*3,t*5)
   pose.scale.setScalar(p.size*Math.min(1,height/9))
   pose.updateMatrix()
   mesh.setMatrixAt(count++,pose.matrix)
  }
  mesh.visible=!!count
  mesh.count=count
  if(count)mesh.instanceMatrix.needsUpdate=true
 }
 return {hit,draw}
}

function ravens(T,scene){
 const birds=[]
 const mat=new T.MeshStandardMaterial({color:0x242839,roughness:1,flatShading:true,side:T.DoubleSide})
 for(const [x,y] of [[-121,-2508],[30,-2593],[-2350,-3630],[-2110,-3770],[-360,75]]){
   for(let j=0;j<3;j++){
     const geo=new T.BufferGeometry()
     const pos=new T.Float32BufferAttribute([
       0,4,1, 0,-3,0, -4,0,0, 4,0,0, 0,0,-9, 0,2,6,
       -3,4,5, 3,4,5, 0,7,5, 0,3,11, -4,0,-13, 4,0,-13,
       -5,1,2, -5,0,-8, -4,0,-10, 5,1,2, 5,0,-8, 4,0,-10
     ],3)
     geo.setAttribute('position',pos)
     geo.setIndex([0,2,4,0,4,3,1,4,2,1,3,4,0,5,2,0,3,5,1,2,5,1,5,3,
       6,8,7,6,7,5,6,5,0,7,0,5,8,6,0,8,0,7,6,9,8,8,9,7,7,9,6,
       2,10,11,2,11,3,0,12,13,0,13,4,12,14,13,0,16,15,0,4,16,15,16,17])
     geo.computeVertexNormals()
     const bird=new T.Mesh(geo,mat)
     bird.name='pass-raven'
     bird.frustumCulled=false
     scene.add(bird)
     const homeX=x+[-21,15,35][j],homeY=y+[-13,24,-12][j]
     birds.push({bird,pos,x:homeX,y:homeY,j,at:null,air:false})
   }
 }
 function startle(now,x,y,radius){
   for(const b of birds){
     if(b.at!==null||Math.hypot(b.x-x,b.y-y)>=radius)continue
     b.at=now+b.j*.085
     b.angle=Math.atan2(b.x-x,(b.y-y)/.8)+(b.j-1)*.45
   }
 }
 function draw(now,hero,cx,cy,w,h){
   if(!hero.dead)startle(now,hero.x,hero.y,92)
   for(const b of birds){
     const {bird,pos,x,y,j}=b
     const near=Math.hypot(hero.x-x,hero.y-y)
     let t=b.at===null?0:Math.max(0,now-b.at)
     if(t>6){
       bird.visible=false
       if(near>340&&(Math.abs(cx-x)>w/2+45||Math.abs(cy-y)>h*.55+45))b.at=null
       continue
     }
     const a=t?b.angle:j*2.3+x
     const d=t*(130+20*j)*Math.min(1,t/.36)
     const px=x+d*Math.sin(a),py=y/.8+d*Math.cos(a)
     const height=5+t*93+Math.min(1,t*5)*12
     bird.visible=Math.abs(px-cx)<w/2+40&&Math.abs(py*.8-height*.6-cy)<h*.55+40
     if(!bird.visible)continue
     bird.scale.setScalar(Math.min(1,6-t))
     bird.position.set(px,height,py)
     bird.rotation.set(t?-.34:Math.max(0,Math.sin(now*3+j*4))*.52,a,0,'YXZ')
     if(!t&&!b.air)continue
     b.air=t>0
     const glide=t<.8?0:Math.max(0,Math.sin((t-.8)*3+j*.25))**2
     const flap=Math.sin(t*23+j)*(1-glide)+.16*glide,span=15-3*flap*flap+3*glide
     for(let i=0;i<2;i++){
       const s=i?1:-1,k=12+i*3
       pos.setXYZ(k,t?s*span:s*5,t?flap*10:1,t?4:2)
       pos.setXYZ(k+1,t?s*span:s*5,t?flap*10:0,-8)
       pos.setXYZ(k+2,t?s*(span+9):s*4,t?flap*15-3:0,t?-5:-10)
     }
     pos.needsUpdate=true
   }
 }
 draw.startle=startle
 return draw
}

// All camp fixtures share the static sector batch.
function campCraft(T,land,group,mesh,gem,box,pipe,tip,iron,snow){
 const oak=0x60402e
 for(const [x,y] of west.homeLights.slice(2)){
   const pole=group(land,x,0,y/.8)
   mesh(pole,pipe,oak,0,31,0,3.6,62,3.6)
   gem(pole,0x5c5860,0,3,0,10,6,9)
   mesh(pole,box,0xffbf60,0,64,0,11,15,11)
   for(const h of [56,72])mesh(pole,box,iron,0,h,0,16,3,16)
   for(const dx of [-6,6])for(const dz of [-6,6])mesh(pole,box,iron,dx,64,dz,1.6,16,1.6)
   mesh(pole,tip,iron,0,78,0,13,10,13)
   gem(pole,snow,0,82,0,8,4,8)
 }
 const rack=group(land,-175,0,97/.8)
 for(const side of [-1,1]){
   mesh(rack,pipe,oak,side*35,26,0,3,53,3).rotation.z=-side*.06
   gem(rack,snow,side*36,53,0,5,3,5)
 }
 const sag=x=>47+5*(x/36)**2
 for(let i=-3;i<3;i++){
   const x=12*i+6
   mesh(rack,pipe,0xb69569,x,sag(x),0,1,13,1).rotation.z=Math.PI/2+x*.007
 }
 for(let i=0;i<3;i++){
   const x=(i-1)*23,h=sag(x),verts=[],idx=[]
   const widths=[8,10,7,9,6]
   for(let j=0;j<5;j++){
     for(let k=-1;k<=1;k++)verts.push(x+k*widths[j],h-j*(7+i)-Math.sin(i+j+k)*1.6,2+Math.cos(k*3+i+j*.6)*2)
     if(j)for(let k=0;k<2;k++){
       const n=(j-1)*3+k
       idx.push(n,n+3,n+1,n+1,n+3,n+4)
     }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
   geo.setIndex(idx);geo.computeVertexNormals()
   mesh(rack,geo,[0x98532d,0xc09462,0x563727][i],0,0,0,1,1,1)
   for(const side of [-1,1]){
     mesh(rack,box,oak,x+side*6,h,2,2,6,3)
     gem(rack,0x65412b,x+side*6,h-4*(7+i),1,2.5,6,2)
   }
 }
 for(let j=0;j<5;j++)mesh(rack,pipe,j%2?oak:0x835637,-19,4+Math.floor(j/3)*7,9+j%3*7,4,35,4).rotation.z=1.57
 gem(rack,snow,-19,15,14,19,4,9)
}

// Fold each standard into one movable cloth mesh. The crossbar stays in the land batch.
function clothMotion(T,scene,cloths){
 const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1})
 const flags=cloths.map(parts=>{
   const points=[],colors=[],weight=[]
   const anchor=parts[0].parent
   anchor.updateWorldMatrix(true,false)
   const v=new T.Vector3()
   for(const part of parts){
     part.updateMatrix()
     const geo=part.geometry,ink=part.material.color
     for(let i=0;i<geo.index.count;i++){
       v.fromBufferAttribute(geo.attributes.position,geo.index.getX(i)).applyMatrix4(part.matrix)
       points.push(v.x,v.y,v.z)
       colors.push(ink.r,ink.g,ink.b)
       weight.push(Math.max(0,-v.y/28))
     }
     anchor.remove(part)
   }
   const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(points,3)
   geo.setAttribute('position',pos)
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   geo.computeVertexNormals()
   const flag=new T.Mesh(geo,material)
   flag.name='watch-cloth'
   flag.applyMatrix4(anchor.matrixWorld)
   flag.frustumCulled=false
   scene.add(flag)
   return {flag,points,pos,weight}
 })
 return (t,gust,x,y,w,h)=>{
   for(const {flag,points,pos,weight} of flags){
     const p=flag.position
     flag.visible=Math.abs(p.x-x)<w/2+50&&Math.abs(p.z*.8-p.y*.6-y)<h*.55+55
     if(!flag.visible)continue
     const phase=t*4+p.x*.027
     for(let i=0;i<weight.length;i++){
       const k=i*3,a=weight[i],wave=Math.sin(phase-a*3+points[k]*.12)
       pos.setXYZ(i,points[k]+a*gust*(10+3*wave),points[k+1]+a*a*gust*4,points[k+2]+wave*a*(1+gust*4))
     }
     pos.needsUpdate=true
   }
 }
}

// A short, fixed run into the stand, off the navigation grid and outside combat.
// A single clearing north-east of the sawmill. No combat actors or loot RNG.
function winterStag(T,scene,group,mesh,gem,pipe,marks){
 const root=group(scene),body=group(root,0,26,0),neck=group(body,0,4,10)
 root.name='winter-stag'
 const batch=jointPainter(T),coat=0x99613d,umber=0x613727,cream=0xefd9ad
 gem(body,coat,0,0,0,8,9,20)
 gem(body,umber,0,1,10,8,10,9)
 gem(body,cream,0,1,-16,6,6,5)
 gem(body,cream,0,5,-20,2,5,2).rotation.x=-.7
 gem(neck,umber,0,7,4,6,12,6).rotation.x=.52
 gem(neck,cream,0,8,9,4,8,2).rotation.x=.5
 gem(neck,coat,0,16,10,5,6,8)
 gem(neck,umber,0,14,16,4,4,6)
 gem(neck,0x231d20,0,14,21,3,2,2)
 const legs=[]
 for(const side of [-1,1]){
  gem(neck,0x151824,side*4,17,13,1.2,1.2,1.2)
  gem(neck,coat,side*6,20,7,2,5,2).rotation.z=-side*.92
  const horn=group(neck,side*3,19,9)
  for(const [x,y,z,h,tilt,sweep] of [[3,5,-2,13,.56,-.32],[7,14,-6,11,.2,-.5],[4,9,0,8,.1,.6],[8,14,-1,9,.35,.36]]){
   const o=mesh(horn,pipe,0xd2ae77,side*x,y,z,1,h,1)
   o.rotation.set(sweep,0,-side*tilt)
  }
  batch(horn)
  for(const front of [-1,1]){
   const thigh=group(body,side*4,0,front*11)
   gem(thigh,coat,0,-5,-front*1.5,3,8,front>0?3.5:5)
   const shin=group(thigh,0,-11,-front*2)
   mesh(shin,pipe,umber,0,-6,front,1.45,13,1.45).rotation.x=-front*.16
   gem(shin,0x342829,0,-13,front*2+1,2,2,3)
   batch(thigh);batch(shin)
   legs.push({thigh,shin,front,side})
  }
 }
 batch(body);batch(neck)
 const shadow=new T.Mesh(new T.CircleGeometry(1,16),new T.MeshBasicMaterial({color:0x183450,transparent:true,opacity:.24,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=2;shadow.scale.set(11,23,1);root.add(shadow)
 let start=null,dir=1,step=0
 return (now,player,x,y,w,h)=>{
  const near=Math.hypot(player.x+1050,player.y+180)
  if(start===null&&!player.dead&&near<130){
   start=now;dir=player.x>-1050?-1:1;step=0
  }
  const elapsed=start===null?0:now-start
  const run=Math.min(1,Math.max(0,(elapsed-.3)/2.4))
  const px=-1050+dir*288*run
  root.visible=run<1&&Math.abs(px-x)<w/2+55&&Math.abs(y+180)<h*.55+62
  if(run===1&&near>450&&(Math.abs(x+1050)>w/2+350||Math.abs(y+180)>h*.55+90))start=null
  if(!root.visible)return
  root.position.set(px,1,-180/.8)
  const turn=Math.min(1,elapsed/.3)
  root.rotation.y=Math.PI/2-(dir<0?Math.PI*turn*turn*(3-2*turn):0)
  root.scale.setScalar(Math.min(1,(1-run)*12))
  const cycle=run*6,beat=cycle*Math.PI*2
  const lift=run?Math.sin(beat/2)**2:0
  body.position.y=26+lift*7
  body.rotation.x=run?-.13*Math.sin(beat):0
  neck.rotation.x=run?.32-.12*Math.sin(beat):start===null?.55+.53*Math.sin(now*1.2):-.12
  neck.rotation.y=run?0:.25*Math.sin(now*1.9)
  for(const {thigh,shin,front,side} of legs){
   const phase=beat+side*.44
   thigh.rotation.x=run?front*.61*Math.sin(phase):0
   shin.rotation.x=run?front*.75*Math.max(0,-Math.cos(phase)):0
  }
  step=Math.max(step,Math.floor(cycle))
  while(run&&step<=cycle){
   for(const side of [-1,1])marks.push({x:-1050+dir*step*48+side*3,y:-180+side*4,t:now,hoof:true})
   step++
  }
 }
}

function snowHare(scene,group,gem,marks=[]){
 let landing=0
 const hare=group(scene),head=group(hare,0,10,7),ears=[]
 hare.name='snow-hare'
 gem(hare,0xc8c1ae,0,6,0,6,6,10)
 gem(hare,0xfff9e8,0,7,-10,3,3,3)
 gem(head,0xebe1cd,0,0,0,5,5,5)
 const feet=[]
 for(const side of [-1,1]){
   const ear=group(head,side*2,3,0)
   ear.rotation.z=-side*.21
   gem(ear,0xd6c8ac,0,4,0,1.6,6,2)
   gem(ear,0x43383a,0,9,0,1.2,2,1.4)
   gem(head,0x241e22,side*4,1,2,1,1,1)
   ears.push(ear)
   feet.push(gem(hare,0x948c80,side*4,3,-5,2,3,5))
 }
 let start=null
 return (t,player,x,y,w,h)=>{
   const near=Math.hypot(player.x+2180,player.y+1540)
   if(start===null&&!player.dead&&near<78){start=t;landing=0}
   const u=start===null?0:Math.min(1,(t-start)/1.55)
   if(u===1&&near>300&&(Math.abs(x+2180)>w/2+150||Math.abs(y+1540)>h*.55+60))start=null
   const phase=u*4%1,hop=4*phase*(1-phase)
   const px=-2180-110*u,py=-1540-10*u-14*Math.sin(u*Math.PI)
   hare.visible=u<1&&Math.abs(px-x)<w/2+28&&Math.abs(py-y)<h*.55+45
   if(!hare.visible)return
   landing=Math.max(landing,Math.floor(u*4))
   while(start!==null&&landing<=u*4){
     const f=landing++/4
     marks.push({x:-2180-110*f,y:-1540-10*f-14*Math.sin(f*Math.PI),t})
   }
   hare.position.set(px,hop*12,py/.8)
   hare.rotation.set(u?(phase-.5)*.52:0,-Math.PI/2-Math.atan((10+44*Math.cos(u*Math.PI))/88),0,'YXZ')
   hare.scale.setScalar(Math.min(1,(1-u)*9))
   head.rotation.x=u?-.12:.18+.25*Math.sin(t*2)
   ears.forEach((e,i)=>e.rotation.x=u?-1.1:-.32+.2*Math.sin(t*3+i))
   for(const f of feet)f.rotation.x=hop*.85
 }
}

function jointPainter(T){
 const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true})
 function batch(part){
  const points=[],colors=[],v=new T.Vector3()
  for(const m of [...part.children]){
   if(!m.isMesh)continue
   m.updateMatrix()
   const g=m.geometry,k=m.material.color
   for(let i=0;i<(g.index?.count??g.attributes.position.count);i++){
    v.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i):i).applyMatrix4(m.matrix)
    points.push(v.x,v.y,v.z);colors.push(k.r,k.g,k.b)
   }
   part.remove(m)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const skinMesh=new T.Mesh(geo,matte)
  skinMesh.receiveShadow=true
  part.add(skinMesh)
 }
 return batch
}
// One coloured mesh per moving joint. Never retain the enemy bound to a pooled rig.
function passGuard(T,body,group,mesh,gem,pipe,box,tip,spirit,bell,lake,look=0){
 const batch=jointPainter(T)
 const iron=0x263447,hide=0x503833
 const [steel,rim,red]=[[0x53677a,0xa2b3bc,0x932f2e],[0x374858,0xb48655,0x813738],
   [0x677c89,0xbacacb,0x305265],[0x514b50,0x947859,0x653136]][look]
 const gold=0xbe8445,light=0xffda88,blue=[0x305276,0x27556a,0x494e78,0x2b4661][look],ice=[0x81c7db,0x8dd9ce,0xabbce7,0x76b9d6][look],white=0xcaf0fa
 const bar=(p,k,...a)=>mesh(p,box,k,...a)
 const disc=(p,k,...a)=>mesh(p,pipe,k,...a)
 const spike=(p,k,...a)=>mesh(p,tip,k,...a)
 const chest=group(body,0,34,0),head=group(chest,0,23,1)
 let sword
 const arms=[],legs=[]
 chest.name=bell?'bell-yoke':spirit?'rime-mantle':'watch-cuirass'
 if(spirit){
   // Broken glacier shelves suspended beneath a hollow hood.
   gem(chest,blue,0,4,0,13,15,10)
   for(let i=0;i<9;i++){
     const a=i*2*Math.PI/9,h=16+i*7%13
     const shard=spike(chest,[blue,0x447d99,0x589db7][i%3],10*Math.sin(a),-5-h/2,7*Math.cos(a),5,h,5)
     shard.rotation.set(Math.PI+.21*Math.cos(a),0,-.23*Math.sin(a))
   }
   gem(chest,ice,0,8,10,5,8,3)
   gem(chest,white,0,9,12,2,5,1)
   gem(head,blue,0,1,0,10,12,9)
   gem(head,0x132c45,0,0,5,7,8,5)
   for(const side of [-1,1]){
     bar(head,white,side*3,1,10,4,1.5,1).rotation.z=side*.2
     spike(head,ice,side*7,9,-2,4,look===3&&side<0?7:look===2?22:16,5).rotation.z=-side*.43
     gem(chest,0x517e9c,side*12,13,0,10,7,9)
     spike(chest,white,side*16,17,-1,4,13,4).rotation.z=-side*.91
     const arm=group(chest,side*16,10,1)
     arms.push(arm)
     gem(arm,blue,0,-9,2,4,9,5)
     for(let j=-1;j<=1;j++)spike(arm,ice,j*3,-19,6,2,11-j*2,2).rotation.x=2.62
     if(bell){
       bar(chest,hide,side*19,17,-5,14,4,6)
       bar(chest,red,side*16,-2,-6,6,36,2).rotation.z=side*.1
       disc(arm,gold,side*9,0,-4,1,15,1)
       spike(arm,gold,side*9,-10,-4,7,12,7)
       disc(arm,light,side*9,-16,-4,7,2,7)
       gem(arm,iron,side*9,-18,-4,2,3,2)
     }
   }
   if(bell){
     disc(head,gold,0,8,0,11,4,11)
     bar(chest,gold,0,18,-5,48,2,7)
     spike(head,gold,0,15,0,9,13,9)
     gem(head,light,0,22,0,3,3,3)
   }
 }else{
   gem(chest,iron,0,2,0,12,16,9)
   gem(chest,steel,0,10,1,14,11,10)
   disc(chest,hide,0,-1,0,11,5,9)
   bar(chest,gold,0,-1,9,5,4,2)
   bar(chest,red,0,-9,8,9,12,2)
   gem(head,steel,0,2,0,9,10,9)
   disc(head,iron,0,1,0,9,4,9)
   disc(head,rim,0,4,0,9.5,1.5,9.5)
   bar(head,steel,0,-2,9,2,10,2)
   if(look===1){
     // Riveted nasal helm and a copper comb.
     bar(head,rim,0,10,0,3,3,14)
     bar(head,rim,0,6,8,3,6,2)
     disc(chest,red,0,17,0,12,4,11)
   }else if(look===2){
     // A short wool mantle and flared cheek guards.
     gem(chest,0x493e3e,0,14,-6,19,6,10)
     for(let j=-2;j<=2;j++)gem(chest,j%2?0x967b63:0xb09a80,j*7,17,-4+Math.abs(j)*3,6,4,6)
     for(const side of [-1,1])bar(head,steel,side*7,-3,4,3,9,6).rotation.z=side*.16
   }else if(look===3){
     bar(chest,hide,0,8,10,3,21,2).rotation.z=-.85
     bar(head,iron,4,6,7,1,7,1).rotation.z=-.5
   }
   for(const side of [-1,1]){
     bar(head,0xf6ac68,side*3,1,8.7,3,1,1)
     gem(chest,steel,side*13,14,0,8,6,9)
     if(look!==3||side>0)gem(chest,rim,side*13,16,0,8,4,9)
     const leg=group(body,side*6,29,0),shin=group(leg,0,-15,0)
     legs.push({leg,shin,side})
     gem(leg,iron,0,-7,0,5,10,6)
     gem(shin,steel,0,-5,1,5,9,5)
     gem(shin,rim,0,0,4,5,5,3)
     gem(shin,hide,0,-15,1,5,4,8)
     const arm=group(chest,side*15,12,1)
     arms.push(arm)
     gem(arm,iron,0,-7,0,5,10,5)
     gem(arm,steel,0,-15,4,5,6,8)
     gem(arm,hide,0,-16,10,4,4,4)
     if(side>0){
       sword=group(arm,0,-16,11)
       sword.name='watch-sword'
       disc(sword,hide,0,0,0,2,15,2)
       bar(sword,gold,0,7,0,12,2,3)
       bar(sword,rim,0,21,0,4,28,2)
       spike(sword,steel,0,38,0,2.4,7,1.3)
       batch(sword)
     }else{
       disc(arm,steel,0,-14,14,15,4,15).rotation.x=Math.PI/2
       disc(arm,red,0,-14,16,13,2,13).rotation.x=Math.PI/2
       for(const k of [-1,1])bar(arm,light,k*4,-13,17.5,11,2,1).rotation.z=-k*.62
       gem(arm,gold,0,-18,18,3,3,2)
       if(look===3)for(const [x,y,h] of [[-7,-10,10],[-4,-8,7],[6,-19,9]]){
         bar(arm,iron,x,y,17.5,1.6,h,1).rotation.z=-.52
         bar(arm,rim,x+.9,y,17.6,.6,h,1).rotation.z=-.52
       }
     }
   }
 }
 for(const part of [head,chest,...arms,...legs.flatMap(l=>[l.leg,l.shin])])batch(part)
 const crown=lake?group(head):null
 if(crown){
   disc(crown,gold,0,9,0,11,3,11)
   for(let j=-2;j<=2;j++){
     const a=j*.66
     spike(crown,gold,10*Math.sin(a),14,10*Math.cos(a),3,11+(2-Math.abs(j))*3,3)
   }
   gem(crown,0xae76d6,0,11,11,2,3,2)
   batch(crown)
 }
 return {crown,pose(t,step,prep,slash,hit,fall,offset,swing=0,rest=0,display=1){
   const drift=Math.sin(t*2+offset)
   body.rotation.x=fall*1.55
   body.position.set(0,fall*11+(spirit?drift*3.5:0),0)
   chest.position.set(0,34+(spirit?0:step*step*1.4),slash*7-prep*3-hit*4)
   chest.rotation.set(.13*slash-.17*hit,.13*step+.48*prep-.46*slash,.08*hit)
   const salute=sword?prep*display*(1-fall):0
   if(sword){
     // The guard pitches forward. Let the blade slide off to the side.
     const drop=fall*fall*(3-2*fall)
     sword.position.set(22*drop,-16-12*drop,11-2.7*drop)
     sword.rotation.set(.015*drop+1.46*salute,0,-.98*drop-.24*salute)
   }
   const scan=spirit?0:rest*Math.sin(t*1.45+offset)
   chest.rotation.y+=scan*.17
   head.rotation.set(.13*prep-.18*hit,.24*(slash-prep)+scan*.73,0)
   arms[0].rotation.set(-.33-.16*step-.35*prep,.18,.18)
   arms[1].rotation.set(spirit?-.4+.13*drift-1.2*slash:.35*step-.86*prep-.76*salute+1.55*slash,-.25*slash,spirit?-.21:-.18-.5*prep+.37*salute)
   for(const {leg,shin,side} of legs){
     // Two equal segments. The support ankle stays at ground height.
     const reach=side*step*10,drop=28-4*Math.max(0,side*swing)**2
     const bend=Math.acos(Math.min(1,Math.hypot(drop,reach)/30))
     leg.rotation.x=-Math.atan2(reach,drop)-bend
     shin.rotation.x=2*bend
   }
 }}
}

// One depth-tested batch for the sole and heel. Per-instance alpha fades each step independently.
function bootDecals(T,scene,scars=[]){
 const capacity=96,geometry=new T.CircleGeometry(1,12)
 const tint=new T.InstancedBufferAttribute(new Float32Array(capacity*2*4),4)
 geometry.setAttribute('color',tint)
 const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({
   vertexColors:true,transparent:true,depthWrite:false
 }),capacity*2)
 mesh.frustumCulled=false
 mesh.count=0
 const pose=new T.Object3D(),ink=new T.Color(0x405970)
 scene.add(mesh)
 return ()=>{
   const life=crossing.mode==='snow'?3:7
   let i=0
   for(let j=prints.length-1;j>=0&&i<capacity*2;j--){
     const p=prints[j],age=time-p.t
     if(!p.boot||age<0||age>=life)continue
     pose.rotation.set(-Math.PI/2,p.dir,0,'YXZ')
     for(let k=0;k<2;k++){
       const offset=k?-4:2
       pose.position.set(p.x+offset*Math.sin(p.dir),.46,p.y/.8+offset*Math.cos(p.dir))
       pose.scale.set(k?2.6:3.1,k?1.9:4.3,1)
       pose.updateMatrix()
       mesh.setMatrixAt(i,pose.matrix)
       tint.setXYZW(i++,ink.r,ink.g,ink.b,.42*(1-age/life))
     }
   }
   // Reuse the depth-tested boot batch. Player footprints take priority.
   const lifetime=crossing.mode==='snow'?24:90
   for(let j=scars.length-1;j>=0&&i+6<=capacity*2;j--){
     const p=scars[j],age=time-p.at
     if(age<0||age>=lifetime||Math.abs(p.x-cx)>W/Z*.5+60||Math.abs(.8*p.z-cam)>H/Z*.55+60)continue
     const opacity=Math.min(1,age*4)*(1-age/lifetime)
     for(let k=0;k<6;k++){
       const a=p.angle+k*2.4,r=k?10+3*k:0
       pose.position.set(p.x+r*Math.sin(a),.47,p.z+r*Math.cos(a))
       pose.rotation.set(-Math.PI/2,p.ice?a:a*.3+p.angle,0,'YXZ')
       pose.scale.set(k?(p.ice?1:2+k%3):14,k?7+k:19,1)
       pose.updateMatrix()
       mesh.setMatrixAt(i,pose.matrix)
       tint.setXYZW(i++,ink.r,p.ice?.34:ink.g,p.ice?.51:ink.b,opacity*(k?.31:.16))
     }
   }
   mesh.count=i
   mesh.visible=i>0
   if(i)tint.needsUpdate=mesh.instanceMatrix.needsUpdate=true
 }
}

// Detached wisps share a single depth-tested draw. Only sample animated joints on exhale.
function winterBreath(T,scene,capacity){
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 const centers=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 const opacity=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
 geo.setAttribute('puff',centers);geo.setAttribute('density',opacity)
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec4 puff;
   attribute float density;
   varying vec2 local;
   varying float strength;
   void main(){
    local=position.xy;strength=density;
    vec4 center=modelViewMatrix*vec4(puff.xyz,1.);
    center.xy+=local*vec2(1.2,.91)*puff.w;
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   varying vec2 local;
   varying float strength;
   void main(){
    float mist=1.-smoothstep(.02,1.,dot(local,local));
    gl_FragColor=vec4(.87,.94,1.,strength*mist*mist);
    #include <colorspace_fragment>
   }`
 })
 const cloud=new T.Mesh(geo,material)
 cloud.name='winter-breath';cloud.frustumCulled=false;cloud.visible=false
 scene.add(cloud)
 const cycles=new WeakMap(),pool=[],point=new T.Vector3(),axis=new T.Vector3()
 let cursor=0
 function breathe(who,head,y,z,now,busy,storm,large=false){
  let cycle=cycles.get(who)
  if(!cycle){
   const offset=Math.abs(Math.sin((who.x||0)*.13+(who.y||0)*.07))
   cycles.set(who,cycle={next:now+.14+offset*1.45,left:0,offset})
  }
  if(busy&&!cycle.left)cycle.next=Math.min(cycle.next,now+.65)
  if(now<cycle.next)return
  if(!cycle.left)cycle.left=3
  const n=3-cycle.left--
  cycle.next=now+(cycle.left?.085:(busy?.79:2.07)+cycle.offset*.48)
  head.localToWorld(point.set(0,y,z))
  axis.set(0,0,1).transformDirection(head.matrixWorld)
  const p=pool[cursor]??={}
  cursor=(cursor+1)%capacity
  p.at=now;p.x=point.x;p.y=point.y;p.z=point.z
  const speed=(busy?32:22)-4*n
  p.dx=axis.x*speed;p.dz=axis.z*speed
  p.lift=11+n*3;p.radius=(large?14:10)*(busy?1.17:1)
  p.wind=storm?45:9
  p.life=storm?.68:.92
  p.strength=(storm?.41:.26)*(busy?1.16:1)
 }
 function draw(now){
  let i=0
  for(const p of pool){
   const age=now-p.at,t=age/p.life
   if(t<0||t>=1)continue
   const drift=age*(1-.46*t)
   centers.setXYZW(i,p.x+p.dx*drift+p.wind*age*age,p.y+p.lift*age,p.z+p.dz*drift,3+p.radius*t)
   opacity.setX(i++,p.strength*Math.min(1,t*7)*(1-t)*(1-t))
  }
  geo.instanceCount=i;cloud.visible=i>0
  if(i)centers.needsUpdate=opacity.needsUpdate=true
 }
 return {breathe,draw}
}
