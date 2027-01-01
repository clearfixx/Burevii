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
