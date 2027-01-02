const assert=require('node:assert/strict'),T=require('../dist/three.min.js')
function group(parent,x=0,y=0,z=0){
 const part=new T.Group();parent.add(part);part.position.set(x,y,z);return part
}
function mesh(parent,geometry,color,x,y,z,w,h,d){
 const part=new T.Mesh(geometry,new T.MeshStandardMaterial({color}))
 parent.add(part);part.position.set(x,y,z);part.scale.set(w,h,d);return part
}
const fs=require('node:fs'),vm=require('node:vm')
const env={s:{eq:[]},family:()=>-1,weaponType:()=>'axe'}
const make=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/barbarian.js','utf8')+'\nmakeBarbarian',env)
const body=new T.Group(),kit=[]
const rig=make(T,body,group,mesh,new T.BoxGeometry(),new T.CylinderGeometry(1,1,1,8),kit)
const pose=(back,strike,follow)=>rig.pose({
 phase:0,gait:0,forward:1,lateral:0,walk:0,shift:2*back-2.4*strike,
 dip:3*back+3.6*strike+1.5*follow,down:0,breath:0,back,strike,follow,
 armBack:back,reach:strike,crouch:0,recoil:0
})
pose(0,0,0)
const boots=['boot-L','boot-R'].map(name=>body.getObjectByName(name))
const world=o=>o.getWorldPosition(new T.Vector3())
const stance=boots.map(world)
for(const weapon of ['axe','sword']){
 env.weaponType=()=>weapon
 for(let i=0;i<=60;i++){
  const t=i/60,back=Math.max(0,1-2*t),strike=1-Math.abs(1-2*t)
  pose(back,strike,t>.5?Math.sin((2*t-1)*Math.PI)*strike:0)
  boots.forEach((boot,j)=>assert(world(boot).distanceTo(stance[j])<.001))
  if(i===0)assert(body.position.z<0)
  if(i===30)assert(body.position.z>0)
 }
}
body.traverse(o=>{
 const pigment=o.geometry?.attributes.color
 if(pigment)assert(pigment.array.every(c=>Number.isFinite(c)&&c>=0))
})
console.log('Stationary attack support and vertex colours passed')
// Change only the weapon, including a return to a cached fitting.
env.collections=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/items.js','utf8')+'\ncollections')
env.weaponType=()=>'axe'
env.family=o=>o?.set||0
const edges=new Set()
for(const set of [1,2,3,1,0]){
 env.s.eq[0]={set}
 pose(0,0,0)
 const blades=[]
 body.traverseVisible(o=>{
   if(o.name==='bearded-axe'||o.name==='outfit-'+set+'-0')blades.push(o)
 })
 assert.equal(blades.length,1)
 const points=blades[0].geometry.attributes.position
 const profile=[]
 for(let i=0;i<points.count;i++)if(points.getY(i)>=8)profile.push(points.getZ(i))
 assert(profile.includes(24))
 edges.add(JSON.stringify([...new Set(profile)].sort()))
}
assert.equal(edges.size,4)

// Different preparations share a planted stance and a single contact point.
const testStroke=(variant,back,strike,follow,power=0)=>{
 const arc=variant*back,carry=variant*follow
 rig.pose({phase:0,gait:0,forward:1,lateral:0,walk:0,arc,carry,power,
  shift:2*back-2.4*strike+.9*arc-1.2*power,
  dip:3*back+3.6*strike+1.5*follow+1.4*power,
  down:0,breath:0,back,strike,follow,armBack:back,reach:strike,crouch:0,recoil:0})
 boots.forEach((boot,j)=>assert(world(boot).distanceTo(stance[j])<.001))
 return world(rig.blade)
}
const base=testStroke(0,1,0,0),contact=testStroke(0,0,1,0)
for(const v of [-1,1]){
 assert(testStroke(v,1,0,0).distanceTo(base)>3)
 assert(testStroke(v,0,1,0).distanceTo(contact)<.001)
 assert(testStroke(v,0,.9,.8,.8).distanceTo(testStroke(v,0,.9,.8))>1)
}

// Local yaw crosses +/- pi without whipping the belt through a full revolution.
const gear=['belt-pelt','belt-tail','belt-charm'].map(n=>body.getObjectByName(n))
const motion=(dt,turn,extra={})=>rig.pose({phase:0,gait:0,forward:1,lateral:0,walk:0,
 shift:0,dip:0,down:0,breath:0,back:0,strike:0,follow:0,armBack:0,reach:0,
 crouch:0,recoil:0,dt,turn,...extra})
const angles=()=>gear.map(o=>o.rotation.z)
motion(0,0)
const quiet=angles(),anchors=gear.map(world)
function sample(hz){
 motion(0,0)
 for(let i=1;i<=hz/3;i++)motion(1/hz,i*6/hz)
 assert(gear.every((o,i)=>world(o).distanceTo(anchors[i])<.001))
 return angles()
}
const slow=sample(30),fast=sample(120)
slow.forEach((v,i)=>{
 assert(Math.abs(v-quiet[i])>.1)
 assert(Math.abs(v-fast[i])<.005)
})
const axeTurn=rig.blade.parent.rotation.z
motion(0,2)
const neutral=rig.blade.parent.rotation.z
assert(Math.abs(axeTurn-neutral)>.04)
env.weaponType=()=>'sword'
sample(60)
const swordTurn=rig.blade.parent.rotation.z
assert(Math.abs(swordTurn-neutral)<Math.abs(axeTurn-neutral))
env.weaponType=()=>'axe'
sample(60)
motion(1/60,2,{strike:1,reach:1,shift:-2.4,dip:3.6})
assert(world(rig.blade).distanceTo(contact)<.001)
for(let j=0;j<180;j++)motion(1/60,2)
angles().forEach((v,i)=>assert(Math.abs(v-quiet[i])<.001))
motion(0,Math.PI-.001)
motion(1/60,-Math.PI+.001)
angles().forEach((v,i)=>assert(Math.abs(v-quiet[i])<.001))
sample(60);motion(1/60,3,{reset:true});assert.deepEqual(angles(),quiet)
sample(60);motion(.5,3);assert.deepEqual(angles(),quiet)
console.log('Gear pivot, settling, frame rates and contact passed')

// Idle gestures share the stance. Interrupt any of them on the contact frame.
const hand=rig.blade.parent.parent,shoulder=hand.parent.parent
const offHand=rig.chest.children.find(o=>o.position.x===-12.4).children[0].children[0]
for(const weapon of ['axe','sword']){
 env.weaponType=()=>weapon
 const idle=rest=>motion(1/60,0,{rest})
 motion(0,0,{reset:true})
 const low=world(rig.blade),relaxed=world(shoulder)
 idle(13.3);assert(world(shoulder).y>relaxed.y+1)
 idle(21);assert(world(rig.blade).y>low.y+18)
 assert(world(rig.blade).z>world(rig.head).z+15)
 idle(32);assert(world(offHand).distanceTo(world(gear[2]))<3)
 const land=()=>motion(1/60,0,{strike:1,reach:1,shift:-2.4,dip:3.6})
 land()
 const impact=world(rig.blade)
 for(const rest of [12.6,13.3,20.5,21.7,31.5,32.3]){
  idle(rest)
  boots.forEach((boot,j)=>assert(world(boot).distanceTo(stance[j])<.001))
  land()
  assert(world(rig.blade).distanceTo(impact)<.001)
  idle(rest)
  motion(1/60,0,{rest,reset:true})
  assert(world(rig.blade).distanceTo(low)<.001)
  assert(world(shoulder).distanceTo(relaxed)<.001)
 }
}

// Swapping a hunter's kit for a set and back must reuse the original attachments.
env.weaponType=eq=>eq[0]?.weapon||'axe'
env.s.eq=[{j:0,q:1},{j:1,q:1},null,null,null,{j:5,q:1}]
const equipped=()=>{
 pose(0,0,0)
 const parts=[]
 body.traverseVisible(o=>{if(o.name.startsWith('outfit-'))parts.push(o)})
 return parts
}
const hunter=equipped()
assert.equal(hunter.filter(o=>o.name==='outfit-hunter-1').length,4)
assert(hunter.some(o=>o.name==='outfit-hunter-5'))
const signatures=new Set()
for(const set of [0,1,2,3]){
 env.s.eq[0]={j:0,set,weapon:'sword'}
 const blade=equipped().find(o=>o.name==='outfit-'+(set||'hunter')+'-0')
 assert(blade&&blade.parent.name==='training-sword')
 const p=blade.geometry.attributes.position.array
 assert(p.every(Number.isFinite))
 signatures.add(JSON.stringify(p))
}
assert.equal(signatures.size,4)
env.s.eq[0]={j:0,q:2}
assert(equipped().every(o=>hunter.includes(o)))
env.s.eq=[]
assert.equal(equipped().length,0)
env.shieldSurface=o=>o.pre?'steel':'wood'
env.s.eq=Array.from({length:6},(_,j)=>({j,q:1}))
const full=equipped()
assert.equal(full.filter(o=>o.name==='outfit-hunter-3').length,4)
const pendant=full.find(o=>o.name==='outfit-hunter-4')
const depth=pendant.parent.position.z
env.s.eq[1]=null
assert(equipped().includes(pendant)&&pendant.parent.position.z<depth)
for(const pre of [1,0,1]){
 env.s.eq[2].pre=pre
 const shield=equipped().find(o=>o.name.endsWith('-2'))
 assert.equal(shield.name,pre?'outfit-steel-2':'outfit-wood-2')
 assert(shield.geometry.attributes.position.array.every(Number.isFinite))
}
env.s.eq=[]
assert.equal(equipped().length,0)
// Helmet and weapon removed: armour and shield must still distinguish the sets.
for(const slot of [1,2]){
 const silhouettes=new Set(),cache=new Map()
 for(const set of [1,2,3,1]){
  env.s.eq=[]
  env.s.eq[slot]={j:slot,q:4,set}
  const pieces=equipped()
  assert(pieces.length>0)
  assert(pieces.every(o=>o.name==='outfit-'+set+'-'+slot))
  if(cache.has(set))assert(pieces.every(o=>cache.get(set).includes(o)))
  cache.set(set,pieces)
  pose(0,1,0)
  body.updateMatrixWorld(true)
  const bounds=new T.Box3()
  for(const o of pieces)bounds.expandByObject(o,true)
  const size=bounds.getSize(new T.Vector3()).toArray()
  assert(size.every(n=>n>0&&Number.isFinite(n)))
  silhouettes.add(size.map(n=>n.toFixed(2)).join(','))
 }
 assert.equal(silhouettes.size,3)
}
