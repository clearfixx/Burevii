// WORLD-01E. A sealed landmark. quest.js decides when the way is open.
const sealedGate=[239,-286]
const digger={x:272,y:-222,line:true,name:'Дід Остапко'}
function registerGate(){
 const [x,y]=sealedGate
 for(const d of [-1,1]){
   solids.push([x+d*65,y,38],[x+d*38,y+18,25])
 }
 solids.push([x,y-9,47],[x,y+27,23],[digger.x,digger.y,15])
}
function buildGate(land,group,mesh,gem,box,scene){
 const [x,y]=sealedGate,p=group(land,x,0,y/.8)
 const rock=[0x56515a,0x756e70,0x696677,0x878382,0x4e5061]
 const snow=0xd2e0e6
 for(let i=-3;i<=3;i++){
   const h=84-Math.abs(i)*12+9*Math.cos(i*4)
   gem(p,rock[i+3&3],i*32,17,-46,52,h,53)
   gem(p,snow,i*32-4,13+h,-49,42,13,39)
 }
 mesh(p,box,0x161921,0,30,4,80,62,12)
 gem(p,0x161921,0,50,3,40,37,12)
 for(const side of [-1,1]){
   for(let i=0;i<4;i++)mesh(p,box,rock[(i+2)%4],side*43,7+14*i,14,18,13.6,27)
   for(let i=0;i<4;i++){
     const r=34-i*5,dx=side*(66+12*i)
     gem(p,rock[i],dx,11,11+i*4,r,1.3*r,r)
     gem(p,snow,dx-3,10+r*1.2,10+i*4,r*.88,7,r*.81)
   }
 }
 for(let i=0;i<11;i++){
   const a=Math.PI*(i+.5)/11
   const b=group(p,43*Math.cos(a),53+43*Math.sin(a),14)
   b.rotation.z=a-Math.PI/2
   mesh(b,box,rock[(i+1)%4],0,0,0,12.3,i===5?25:18,29)
   if(i>=2&&i<=8)gem(b,snow,-1,10,-2,10,4,14)
 }
 // Interlocked boulders and loose scree seal the opening.
 const pile=[[-19,35,21,28],[18,25,23,27],[4,62,15,21],[24,53,18,15],[-29,12,44,22],[7,14,43,24],[39,10,48,13],[-5,6,65,13]]
 const heap=group(scene,x,0,y/.8)
 heap.name='gate-rubble'
 for(const [i,[a,h,z,r]] of pile.entries()){
   const b=gem(heap,rock[(i+3)%5],a,h,z,r,r*.91,r*.84)
   b.rotation.set(.17*i,.54*i,.37*i)
   if(i%3===0)gem(heap,snow,a-2,h+r*.77,z-3,r*.75,4,r*.62)
 }
 gem(heap,0x71503b,17,1,74,26,4,17)
 for(let i=0;i<24;i++)gem(p,rock[i%5],Math.sin(i*7)*52,3,58+Math.cos(i*3)*14,3+i%5,4,5)
 return ()=>{heap.visible=!dungeonOpen()&&Math.abs(cx-x)<W/Z/2+160&&Math.abs(cam-y)<H/Z*.55+160}
}
function makeDigger(T,scene,group,mesh,gem,box,pipe){
 const root=group(scene,digger.x,0,digger.y/.8)
 root.name='old-digger'
 const coat=0x886143,boot=0x382b2b,skin=0xc28a60,grey=0xcac4b4
 const torso=group(root,0,25,0)
 for(const s of [-1,1]){
   mesh(root,pipe,boot,s*6,14,s*3,5,23,5)
   gem(root,boot,s*6-2,4,s*3+2,6,5,8)
 }
 gem(torso,coat,0,9,0,14,18,10)
 mesh(torso,pipe,0x483125,0,4,0,13,4,10)
 gem(torso,0x61412e,0,18,0,14,7,10)
 const head=group(torso,-3,26,1)
 gem(head,skin,0,0,0,8,10,8)
 gem(head,grey,1,2,-3,8.5,10,8)
 gem(head,grey,-4,-6,5,7,10,5)
 gem(head,skin,-6,0,6,3,3,3)
 for(const x of [-7,-1])gem(head,boot,x,2,x===-7?3:7,1.1,1,1)
 gem(head,0x4c4540,0,8,-1,10,6,10)
 mesh(head,pipe,0x63574b,0,6,0,10,3,10)
 const shaft=mesh(root,pipe,0x956036,0,0,0,1.45,1,1.45)
 const blade=mesh(root,box,0x8e9ea9,0,0,0,12,13,2)
 const edge=mesh(root,box,0xd3d9da,0,0,0,12,2,2.4)
 const arms=[-1,1].map(s=>[mesh(root,pipe,coat,0,0,0,4,1,4),mesh(root,pipe,0x664534,0,0,0,3,1,3),gem(root,boot,0,0,0,4,4,4)])
 const dirt=Array.from({length:6},()=>gem(root,0x684632,0,0,0,2,2,2))
 const up=new T.Vector3(0,1,0),axis=new T.Vector3()
 function join(o,a,b){
   axis.subVectors(b,a)
   o.position.lerpVectors(a,b,.5)
   o.scale.y=axis.length()
   o.quaternion.setFromUnitVectors(up,axis.normalize())
 }
 const low=new T.Vector3(),high=new T.Vector3(),hand=new T.Vector3(),joint=new T.Vector3(),elbow=new T.Vector3()
 let clock=0
 return dt=>{
   clock=(clock+dt)%7.6
   root.visible=Math.abs(cx-digger.x)<W/Z/2+110&&Math.abs(cam-digger.y)<H/Z*.55+110
   if(!root.visible)return
   // The work is done: he stands and leans on the shovel.
   const t=stillAir||dungeonOpen()?0:clock
   const ease=(a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
   const bend=ease(.65,2.2)-ease(2.45,3.75)
   const lift=ease(2.35,3.8)-ease(4.1,5.6)
   torso.rotation.z=.19+.44*bend-.14*lift+.018*Math.sin(t*2)
   low.set(-22-7*bend-14*lift,7-2*bend+22*lift,7-13*bend+7*lift)
   high.set(6-17*bend+9*lift,49-14*bend-12*lift,12)
   high.sub(low).normalize().multiplyScalar(49).add(low)
   join(shaft,low,high)
   blade.position.copy(low);blade.quaternion.copy(shaft.quaternion)
   edge.position.lerpVectors(low,high,-.12);edge.quaternion.copy(shaft.quaternion)
   for(let i=0;i<2;i++){
     const sign=i?1:-1
     joint.set(sign*10,17,1).applyQuaternion(torso.quaternion).add(torso.position)
     hand.lerpVectors(low,high,i?.92:.42)
     elbow.lerpVectors(joint,hand,.5);elbow.z+=6;elbow.y-=4
     join(arms[i][0],joint,elbow);join(arms[i][1],elbow,hand)
     arms[i][2].position.copy(hand)
   }
   for(let i=0;i<dirt.length;i++){
     const u=(t-3.49-i*.038)/.78
     dirt[i].visible=u>=0&&u<1
     if(dirt[i].visible)dirt[i].position.set(-35-u*(21+i*4),29*(1-u)+68*u*(1-u),13+u*(i*4-7))
   }
 }
}
