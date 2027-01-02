const assert=require('node:assert/strict'),T=require('../dist/three.min.js')
const beast=require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname+'/../dist/scene.js','utf8')+'\nwoodlandBeast')
function group(parent,x=0,y=0,z=0){
 const part=new T.Group();parent.add(part);part.position.set(x,y,z);return part
}
function mesh(parent,geometry,color,x,y,z,w,h,d){
 const part=new T.Mesh(geometry,new T.MeshStandardMaterial({color}))
 parent.add(part);part.position.set(x,y,z);part.scale.set(w,h,d);return part
}
const gem=(parent,...args)=>mesh(parent,new T.DodecahedronGeometry(1),...args)
const make=require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname+'/../dist/scene.js','utf8')+'\npassGuard')
const tip=new T.ConeGeometry(1,1,7)
for(const id of ['watch-cuirass','bell-yoke','rime-mantle','lake']){
 const body=new T.Group(),knight=id==='watch-cuirass'
 const rig=make(T,body,group,mesh,gem,new T.CylinderGeometry(1,1,1,8),new T.BoxGeometry(),tip,!knight,id==='bell-yoke',id==='lake')
 assert.equal(!!rig.crown,id==='lake')
 const torso=body.getObjectByName(id==='lake'?'rime-mantle':id)
 assert(torso)
 let meshes=0
 body.traverse(o=>{if(o.isMesh){meshes++;assert(o.geometry.attributes.color)}})
 assert.equal(meshes,knight?9:id==='lake'?5:4)
 for(let i=0;i<61;i++){
   const t=i*Math.PI/30
   rig.pose(t,Math.sin(t),0,0,0,0,0,Math.cos(t))
   body.updateMatrixWorld(true)
   if(knight)for(const leg of body.children.filter(o=>o!==torso)){
     const ankle=leg.children[0].localToWorld(new T.Vector3(0,-15,0))
     const rise=4*Math.max(0,Math.sign(leg.position.x)*Math.cos(t))**2
     assert(Math.abs(ankle.y-1-rise)<.001)
   }
 }
 if(knight){
  const sword=body.getObjectByName('watch-sword')
  const grip=()=>sword.getWorldPosition(new T.Vector3())
  rig.pose(1,0,0,0,0,0,0)
  const start=grip()
  rig.pose(1,0,1,0,0,0,0)
  assert(grip().y>start.y+20)
  assert(sword.localToWorld(new T.Vector3(0,41,0)).y>grip().y+30)
  rig.pose(1,0,0,0,0,0,0)
  assert.deepEqual(grip(),start)
 }
 rig.pose(1,0,0,0,0,1,0)
 if(knight){
  const blade=body.getObjectByName('watch-sword')
  for(const y of [0,41])assert(Math.abs(blade.localToWorld(new T.Vector3(0,y,0)).y-2)<.1)
 }
 rig.pose(1,0,0,0,0,0,0)
 assert.equal(body.rotation.x,0)
 console.log(id,meshes)
}
const root=new T.Group()
beast(T,root,group(root),true,group,gem,tip,mesh,true)
assert(root.getObjectByName('silver-ruff'))
