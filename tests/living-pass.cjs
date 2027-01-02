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

// Sawmill clearing: the stag can flee on both sides without hitting solids.
const stagRig=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/scene.js','utf8')+'\nwinterStag')
const route=require('./runtime').load({search:'?journey=6'})
assert(route('(()=>{for(let x=-1360;x<=-740;x+=5)for(let y=-192;y<=-168;y+=6)if(blocked(x,y))return false;return true})()'))
for(const side of [-1,1]){
 const clearing=new T.Scene(),tracks=[]
 const pose=stagRig(T,clearing,group,mesh,(p,k,...a)=>mesh(p,box,k,...a),new T.CylinderGeometry(),tracks)
 const deer=clearing.getObjectByName('winter-stag')
 const approach=(t,y=-180)=>pose(t,{x:-1050+100*side,y},-1050,y,393,852)
 approach(0);approach(.15)
 if(side>0)assert(Math.abs(deer.rotation.y)<.01)
 for(let i=3;i<16;i++)approach(i/10)
 assert((deer.position.x+1050)*side<0)
 assert(tracks.length>=6&&tracks.every(p=>p.hoof))
 approach(3);approach(5);assert(!deer.visible)
 approach(6,-1200);approach(7,-380);assert(deer.visible)
}
const paws=[],bunny=snowHare(scene,group,(p,k,...a)=>mesh(p,box,k,...a),paws)
for(let i=0;i<19;i++)bunny(i/10,{x:-2180,y:-1540},-2180,-1540,393,852)
assert.equal(paws.length,4)
assert(paws.every((p,i)=>p.x===-2180-i*27.5))
