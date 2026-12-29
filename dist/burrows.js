// Burrows use the same world units and camera tilt as the pass.
function caveBody(u,body,legs,arms,{group,mesh,gem,box,pipe,tip}){
 const small=u.kind==='goblin',mage=u.raiser
 const skin=small?0x899254:mage?0x637293:0x647c75
 const cloth=u.thief?0xa53e23:mage?0x583263:small?0x50392c:0x45332b
 body.name=u.thief?'book-thief':u.kind
 gem(body,skin,0,33,1,small?14:21,17,13)
 gem(body,cloth,0,22,-1,16,mage?21:10,12)
 mesh(body,pipe,0x382521,0,25,0,16,5,13)
 mesh(body,box,0xd19851,0,25,13,7,5,3)
 gem(body,skin,0,49,7,13,13,12)
 gem(body,skin,0,45,15,10,7,7)
 gem(body,cloth,0,56,3,14,10,13)
 for(const i of [-1,1]){
   mesh(body,tip,skin,14*i,52,6,5,18,5).rotation.z=-i*1.1
   gem(body,0x292425,5*i,51,17,5,3,3)
   gem(body,mage?0xeac6ff:0xffc159,5*i,51,19,2.7,1.5,1.5)
   mesh(body,tip,0xf4dbac,7*i,45,20,2,small?6:10,2)
   const l=group(body,i*8,18,0),a=group(body,i*(small?14:21),40,0)
   legs.push(l);arms.push(a)
   gem(l,skin,0,-7,1,7,12,7);gem(l,cloth,0,-15,4,8,6,11)
   gem(a,skin,0,-11,3,small?6:10,17,9)
   gem(a,skin,0,-25,7,8,8,8)
   mesh(a,pipe,cloth,0,-18,5,9,6,9)
   if(!small)gem(a,mage?0xb59b75:0x444351,0,0,0,12,10,12)
   if(mage)mesh(body,tip,0xd1b88b,i*11,65,1,4,22,4).rotation.z=-i*.51
 }
 const hand=arms[1]
 if(mage){
   mesh(hand,pipe,0x5c3424,0,1,12,2.4,77,2.4)
   gem(hand,0xf6c45b,0,32,12,8,5,8)
   gem(hand,0xc091fb,0,41,12,6,10,6)
 }else{
   mesh(hand,pipe,0x714126,0,-23,19,3,36,3).rotation.x=1.56
   if(small)mesh(hand,box,0xceccc1,0,-20,36,3,9,23).rotation.x=-.28
   else gem(hand,0x494555,0,-22,36,12,14,14)
 }
 if(u.thief)gem(body,0x995630,0,35,-12,14,16,10)
}

function buildBurrows({T,renderer,scene,camera,sun,model,group,mesh,gem,stone,box,pipe,tip}){
 if(!renderer.info)throw Error('Using the flat cave map without WebGL')
 scene.background=new T.Color(0x100f19)
 const sky=scene.children.find(o=>o.isHemisphereLight)
 sky.color.setHex(0xb3c7fb);sky.groundColor.setHex(0x816880);sky.intensity=1.18
 sun.color.setHex(0xffdbac);sun.intensity=1.55
 const land=group(scene),flames=[],lids=[]
 let seed=723
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const choose=list=>list[Math.floor(rand()*list.length)]
 const torches=[[-87,180],[42,52],[-43,-140],[116,-318],[-146,-318],[-317,-615],[-211,-888],[316,-212],[205,-68],[40,-610],[-65,-875],[270,-1142]]
 const wall=[0x39384a,0x464555,0x504956,0x393d50,0x454050]
 const floor=[0x716675,0x746d75,0x726974,0x686474]
 // Subdivide at every room boundary. Internal edges never generate walls.
 const cuts=i=>[...new Set(world.halls.flatMap(r=>[r[i],r[i+2]]))].sort((a,b)=>a-b)
 const xs=cuts(0),ys=cuts(1)
 function edge(x,y,dx,dy,nx,ny){
   const n=Math.ceil(D(dx,dy)/31)
   for(let j=0;j<n;j++){
     const a=x+dx*(j+.5)/n,b=y+dy*(j+.5)/n
     if(onFloor(a+nx,b+ny))continue
     const height=ny===1?7:ny===-1?34:18
     for(let k=0;k<2;k++){
       const offset=k?36:13
       const rock=gem(land,choose(wall),a+nx*offset,k?-2:4,(b+ny*offset)/.8,
         nx?17:24,height*(.8+.4*rand()),ny?22:29)
       rock.rotation.y=rand()*.45
     }
     gem(land,0x36303a,a-nx*3,1,(b-ny*3)/.8,4+rand()*6,3,6)
   }
 }
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
   const a=xs[i-1],b=ys[j-1],x=xs[i],y=ys[j]
   if(!onFloor((a+x)/2,(b+y)/2))continue
   mesh(land,box,0x665f6a,(a+x)/2,-2,(b+y)/1.6,x-a,4,(y-b)/.8)
   edge(a,b,x-a,0,0,-1);edge(a,y,x-a,0,0,1)
   edge(a,b,0,y-b,-1,0);edge(x,b,0,y-b,1,0)
 }
 for(let i=0;i<2300;i++){
   const x=rand()*700-350,y=rand()*1500-1165
   if(inHalls(x,y,10))gem(land,choose(floor),x,.03,y/.8,9+rand()*21,.22,5+rand()*12).rotation.y=rand()*.7
 }
 for(const [x,y,r] of world.solids){
   for(let i=0;i<4;i++)mesh(land,pipe,choose(wall),x,7+i*14,y/.8,r*(i===0?1.25:1),13,r).rotation.y=i*.26
   mesh(land,box,0x897661,x,58,y/.8,r*2.4,6,r*2.4)
 }
 for(const [x,y] of torches){
   const z=y/.8
   mesh(land,pipe,0x502f20,x,14,z,3,32,3)
   mesh(land,pipe,0x352632,x,27,z,7,8,7)
   flames.push(mesh(scene,tip,0xffac41,x,38,z,6,17,6))
   gem(land,0xffdb81,x,32,z,5,6,5)
 }
 // Exit steps, thieves' bench, ragged runner and the mage's basalt seat.
 for(let i=0;i<5;i++)mesh(land,box,0x91848a,0,i*2,365+i*11,75,5,11)
 for(const i of [-1,1]){
   mesh(land,box,0x654936,43*i,21,395,10,43,13)
   mesh(land,box,0x543931,i*25-265,7,-862/.8,6,14,26)
   mesh(land,box,0x726576,150+i*28,31,-1150/.8,11,62,21)
   mesh(land,tip,0xc59862,150+i*28,72,-1150/.8,7,24,7)
 }
 mesh(land,box,0x62402b,-265,15,-862/.8,66,5,33)
 mesh(land,box,0x423341,150,30,-1152/.8,53,66,14)
 for(let i=0;i<13;i++)mesh(land,box,i%2?0x71363b:0x693539,150,.31,-1400+i*21,72+rand()*6,.15,21)
 const volume=group(scene,tome.x,20,tome.y/.8)
 volume.name='recipe-book';volume.rotation.y=-.24
 mesh(volume,box,0x80271c,0,0,0,29,6,21)
 mesh(volume,box,0xffdf9e,1,0,0,28,4,19)
 mesh(volume,box,0xc89043,0,3,0,5,1,22)
 gem(volume,0xffdb60,0,5,0,5,2,5)
 for(const b of boxes){
   const base=group(scene,b.x,0,b.y/.8),lid=group(base,14,14,-9)
   mesh(base,box,0x79462b,0,8,0,32,16,21)
   mesh(lid,box,0x915832,-14,3,9,33,7,22)
   for(const i of [-1,1])mesh(lid,box,0xdca95b,i*10-14,4,9,3,8,23)
   lids.push([b,lid])
 }
 // Bake torch tint into instances; only two moving lights per frame.
 for(const shape of [box,pipe,stone,tip]){
   const parts=land.children.filter(m=>m.geometry===shape)
   if(!parts.length)continue
   const batch=new T.InstancedMesh(shape,new T.MeshStandardMaterial({flatShading:true,roughness:1}),parts.length)
   parts.forEach((part,i)=>{
     part.updateMatrix();batch.setMatrixAt(i,part.matrix)
     const p=part.position,col=part.material.color.clone()
     const d=Math.min(...torches.map(([x,y])=>D(x-p.x,y-p.z*.8)))
     col.multiplyScalar(.54+.52*rand()).lerp(new T.Color(0xfa8434),.51*Math.max(0,1-d/104)**2)
     batch.setColorAt(i,col)
   })
   batch.name='cave-stonework';scene.add(batch)
 }
 scene.remove(land)
 const lamp=new T.PointLight(0xffab59,0,166),aura=new T.PointLight(0xc08bff,0,170)
 scene.add(lamp,aura)
 const mage=mobs.find(m=>m.raiser)
 const actors=[hero,...mobs].map(model)
 let width,height,zoom
 function drawCave(dt){
   if(width!==W||height!==H||zoom!==Z){
     width=W;height=H;zoom=Z;renderer.setSize(W,H,false)
     Object.assign(camera,{left:-W/2/Z,right:W/2/Z,top:H*.53/Z,bottom:-H*.47/Z})
     camera.updateProjectionMatrix()
   }
   camera.position.set(cx,800,cam/.8+600);camera.lookAt(cx,0,cam/.8)
   volume.visible=tomeHere()
   for(const [b,lid] of lids)lid.rotation.x=s.found.includes(b.id)?1.32:0
   lamp.position.set(hero.x-16,60,hero.y/.8+26)
   lamp.intensity=4700+300*Math.sin(time*6)
   aura.position.set(mage.x,60,mage.y/.8+28)
   aura.intensity=mage.dead?0:mage.chant?9500+2700*Math.cos(time*9):2200
   flames.forEach((f,i)=>{f.scale.y=19+4*Math.sin(i*4+time*12);f.rotation.z=.17*Math.cos(i+time*7)})
   actors.forEach(pose=>pose(dt));renderer.render(scene,camera)
 }
 drawCave.dispose=()=>{
   const assets=new Set()
   scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.isMesh){assets.add(o.geometry);assets.add(o.material)}})
   assets.forEach(a=>a.dispose())
 }
 return drawCave
}
