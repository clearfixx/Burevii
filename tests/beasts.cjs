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
for(const bear of [true,false]){
 const root=new T.Group(),body=group(root)
 const {animate}=beast(T,root,body,bear,group,gem,new T.ConeGeometry(1,1,7),mesh)
 const u={western:true,walk:true,stride:0,x:0}
 const frame=(prep=0,impact=0,fall=0)=>animate(u,1/60,0,fall,prep,impact,0)
 const paws=[]
 root.traverse(o=>{if(o.name.endsWith('paw')||o.name.endsWith('hoof'))paws.push(o)})
 assert.equal(paws.length,4)
 const pos=p=>p.getWorldPosition(new T.Vector3())
 for(let i=0;i<60;i++)frame()
 const start=pos(paws[0])
 u.stride=5*(bear?Math.PI/22:.1);root.position.z+=5;frame()
 assert(start.distanceTo(pos(paws[0]))<.01)
 u.walk=false
 for(let i=0;i<40;i++)frame()
 const rest=paws.map(pos)
 u.stride+=3;frame()
 assert.deepEqual(paws.map(pos),rest)
 const head=root.getObjectByName('beast-head')
 const initial=pos(head)
 frame(1)
 if(bear){
  assert(pos(paws[1]).y>rest[1].y+20)
  for(const i of [0,2,3])assert.deepEqual(pos(paws[i]),rest[i])
 }else assert(pos(head).y<initial.y-3)
 frame(0,1);assert(pos(head).z>initial.z)
 frame(0,0,1);assert(body.rotation.z>1.4)
 frame();assert.deepEqual(paws.map(pos),rest)
}
