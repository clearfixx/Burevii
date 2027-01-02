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
  assert(pos(paws[3]).y>rest[3].y+25)
  assert(pos(head).y>initial.y+30)
  for(let j=0;j<=30;j++){
   frame(1-j/30)
   for(const i of [0,2])assert.deepEqual(pos(paws[i]),rest[i])
  }
  assert.deepEqual(paws.map(pos),rest)
  animate(u,1/60,0,0,1,0,0,false,0,0)
  for(const i of [0,2,3])assert.deepEqual(pos(paws[i]),rest[i])
 }else assert(pos(head).y<initial.y-3)
 frame(0,1);assert(pos(head).z>initial.z)
 frame(0,0,1);assert(body.rotation.z>1.4)
 frame();assert.deepEqual(paws.map(pos),rest)
}

const {fieldRest,beastTracks}=require('node:vm').runInNewContext(
 require('node:fs').readFileSync(__dirname+'/../dist/scene.js','utf8')+'\n;({fieldRest,beastTracks})')
const calm=Object.freeze({x:0,y:0,state:'idle'})
const poseFor=(extra,range=190,still=false)=>fieldRest({...calm,...extra},1.5,range,still)
assert(poseFor({})>.95)
assert(poseFor({western:true,intent:'rest'})>.95)
for(const flag of ['walk','stun','wind','spawn','dead','flash','swing'])assert.equal(poseFor({[flag]:1}),0)
for(const mode of ['fight','chase','home'])assert.equal(poseFor({state:mode}),0)
assert.equal(poseFor({western:true,intent:'patrol'}),0)
assert.equal(poseFor({},90),0)
assert.equal(poseFor({},190,true),0)
for(const bear of [false,true]){
 const move=step=>{
  const trail=[],stamp=beastTracks()
  for(let x=0;x<=360;x+=step)stamp({x,y:40,walk:true},x===0,bear,x/100,trail)
  const count=trail.length
  stamp({x:380,y:40,walk:true},true,bear,4,trail)
  stamp({x:680,y:40,walk:true},false,bear,5,trail)
  assert.equal(trail.length,count)
  return trail.map(p=>[p.x,p.y])
 }
 assert.deepEqual(move(3),move(12))
 assert.equal(move(3).length,bear?15:20)
}
