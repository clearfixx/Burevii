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
 signatures.add(sample(2))
 assert.equal(sample(0,true),sample(10,true))
 update(0,0,-755,390,844,false)
 assert(!root.visible)
 assert.equal(JSON.stringify(person),original)
}
assert.equal(signatures.size,4)
console.log('Camp residents: fixed roots, animated poses, reduced motion and culling passed')
