const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const T=require('../dist/three.min.js')
const {watchPennant,clothMotion,snowHare}=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/scene.js','utf8')+'\n;({watchPennant,clothMotion,snowHare})',{THREE:T})
function group(p,x=0,y=0,z=0){const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
function mesh(p,shape,color,x,y,z,w,h,d){
 const o=new T.Mesh(shape,new T.MeshStandardMaterial({color}))
 o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o
}
const scene=new T.Scene(),pole=group(scene,10,0,10),box=new T.BoxGeometry(),parts=[]
pole.rotation.z=-.34
watchPennant(pole,mesh,box,0,43,3,parts)
const animate=clothMotion(T,scene,parts),flag=scene.getObjectByName('watch-cloth')
assert.equal(pole.children[0].children.length,1)
const pos=flag.geometry.attributes.position,rest=pos.array.slice()
animate(1,.9,0,0,393,852)
assert.notDeepEqual(pos.array,rest)
for(let i=0;i<pos.count;i++)if(rest[i*3+1]>=0)assert.equal(pos.getX(i),rest[i*3])
animate(2,.7,2000,0,393,852)
assert(!flag.visible)
const draw=snowHare(scene,group,(p,k,...args)=>mesh(p,box,k,...args))
const hare=scene.getObjectByName('snow-hare')
const frame=(t,y)=>draw(t,{x:-2180,y},-2180,y,393,852)
frame(0,-1640);assert(hare.visible)
frame(1,-1600);frame(1.2,-1600);assert(hare.position.y>10)
frame(3,-1600);assert(!hare.visible)
frame(4,-1940);frame(5,-1640);assert(!hare.visible)
frame(6,-2300);frame(7,-1640);assert(hare.visible)
