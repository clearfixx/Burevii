const assert=require('node:assert/strict'),T=require('../dist/three.min.js')
const wolf=require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname+'/../dist/scene.js','utf8')+'\nwinterWolf')
function group(parent,x=0,y=0,z=0){
 const part=new T.Group();parent.add(part);part.position.set(x,y,z);return part
}
function mesh(parent,geometry,color,x,y,z,w,h,d){
 const part=new T.Mesh(geometry,new T.MeshStandardMaterial({color}))
 parent.add(part);part.position.set(x,y,z);part.scale.set(w,h,d);return part
}
const gem=(parent,...args)=>mesh(parent,new T.DodecahedronGeometry(1),...args)
for(const leader of [false,true]){
 const root=new T.Group(),body=group(root),u={leader,x:0,stride:0,walk:false}
 const pose=wolf(T,root,body,u,group,gem,new T.ConeGeometry(1,1,7),mesh)
 const paws=root.children.filter(o=>o.name==='wolf-paw')
 assert.equal(paws.length,4)
 const frame=t=>{root.position.y=3;pose(1/60,t,0,0,0,0)}
 frame(0)
 const rest=()=>paws.map(p=>p.position.toArray())
 const start=rest()
 frame(1);assert.deepEqual(rest(),start)
 u.walk=true
 for(let i=0;i<50;i++)frame(i/60)
 const stride=leader?.09:.125
 root.scale.setScalar(leader?1.42:1)
 const stance=paws[0].getWorldPosition(new T.Vector3())
 u.stride+=6*stride;root.position.z+=6;frame(1)
 assert(stance.distanceTo(paws[0].getWorldPosition(new T.Vector3()))<.1)
 assert(paws[1].position.y>paws[0].position.y)
 assert.equal(paws[0].position.y,paws[3].position.y)
 u.walk=false
 for(let i=0;i<30;i++)frame(i/60)
 assert.deepEqual(rest(),start)
 const skull=root.getObjectByName('wolf-head'),jaw=root.getObjectByName('wolf-jaw')
 const height=()=>skull.getWorldPosition(new T.Vector3()).y
 frame(1) // Compare the same phase of the resting breath.
 const up=height()
 pose(1/60,1,0,1,0,0)
 assert(height()<up-6)
 assert(jaw.rotation.x>.5)
 assert.deepEqual(rest(),start)
 frame(1)
 assert.equal(jaw.rotation.x,0)
 assert.equal(height(),up)
 let meshes=0
 root.traverse(o=>{if(o.isMesh){meshes++;o.geometry.computeBoundingSphere();assert(Number.isFinite(o.geometry.boundingSphere.radius))}})
 console.log({leader,meshes})
}
