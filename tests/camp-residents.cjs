const assert=require('node:assert/strict')
const T=require('../dist/three.min.js')
const vm=require('node:vm'),fs=require('node:fs')
const make=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/scene.js','utf8')+'\ncampResident')
const people=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/camp.js','utf8')+'\npeople')
function group(parent,x=0,y=0,z=0){
 const child=new T.Group()
 child.position.set(x,y,z);parent.add(child);return child
}
function mesh(parent,shape,color,x,y,z,w,h,d){
 const m=new T.Mesh(shape,new T.MeshStandardMaterial({color}))
 m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
}
const stone=new T.DodecahedronGeometry(1)
const gem=(p,k,...args)=>mesh(p,stone,k,...args)
const signatures=new Set()
for(const person of people){
 const land=new T.Group(),scene=new T.Scene(),original=JSON.stringify(person)
 const update=make(T,scene,land,person,group,mesh,gem,new T.CylinderGeometry(1,1,1,8),new T.BoxGeometry())
 const root=scene.getObjectByName('camp-'+person.role)
 const poses=new Set(),boots=land.children[0].position.clone()
 function sample(t,still=false){
  update(t,0,158,390,844,still)
  assert(root.visible)
  assert.equal(root.position.x,person.x)
  assert.equal(root.position.z,person.y/.8)
  assert(boots.equals(land.children[0].position))
  scene.updateMatrixWorld(true)
  const parts=[]
  root.traverse(o=>{if(o.isMesh)parts.push(...o.matrixWorld.elements)})
  assert.equal(parts.length,48)
  assert(parts.every(Number.isFinite))
  return JSON.stringify(parts)
 }
 for(let i=0;i<120;i++)poses.add(sample(i/10))
 assert(poses.size>100)
 if(person.role==="smith"){
  const arm=root.children[0].children[1]
  const face=new T.Vector3()
  for(let frame=0;frame<=288;frame++){
   sample(frame/60)
   face.set(0,-1.5,27).applyMatrix4(arm.matrixWorld)
   assert(face.y>=39.5-1e-6)
   if([0,72,288].includes(frame)){
    assert(Math.abs(face.y-39.5)<1e-6)
    assert(Math.hypot(face.x+95,face.z-325)<2)
   }
  }
 }
 signatures.add(sample(2))
 assert.equal(sample(0,true),sample(10,true))
 update(0,0,-755,390,844,false)
 assert(!root.visible)
 assert.equal(JSON.stringify(person),original)
}
assert.equal(signatures.size,4)
console.log('Camp residents: fixed roots, animated poses, reduced motion and culling passed')
const game=require('./runtime').load({search:'?journey=1'})
for(const [x,y] of [[-95,260],[-142,303],[-103,303],[-183,278],[-194,211]])
 assert(game('blocked('+x+','+y+')'))
for(const [x,y] of [[-46,237],[-70,285],[-130,338],[0,218]])
 assert(!game('blocked('+x+','+y+')'))
const preview=require('./runtime').load({search:'?art=evening&world=west&view=forge&ux=hud'})
assert(preview("crossing.view==='forge'&&!blocked(...crossing.start)"))
const air=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/daylight.js','utf8').slice(fs.readFileSync(__dirname+'/../dist/daylight.js','utf8').indexOf('function forgeAir('))+'\nforgeAir',{stillAir:false})
function sparks(t){
 let marks=0
 const noop=()=>{}
 air({save:noop,restore:noop,beginPath:noop,arc:noop,fill:noop,createRadialGradient:()=>({addColorStop:noop}),fillRect:()=>marks++},t)
 return marks-1
}
assert.equal(sparks(0),9)
assert.equal(sparks(1.2),9)
assert.equal(sparks(2),0)
console.log('Forge approach and spark timing passed')
