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
const source=require('node:fs').readFileSync(__dirname+'/../dist/scene.js','utf8')
const {passAppearances,passGuard}=require('node:vm').runInNewContext(source+'\n;({passAppearances,passGuard})')
const world=()=>require('./runtime').load({search:'?world=west&art=light&march=4&view=breach&ux=hud&lv=24'})('mobs')
const roster=world(),before=JSON.stringify(roster)
const looks=passAppearances(roster)
assert.equal(JSON.stringify(roster),before)
const ids=list=>{const m=passAppearances(list);return Array.from(list,u=>m.get(u)||0)}
const saved=ids(roster)
assert.deepEqual(saved,ids(world()))
const nearby=roster.filter(u=>u.kind==='knight'&&Math.hypot(u.x+1540,u.y+3250)<265)
console.log('Breach',nearby.map(u=>[u.x,u.y,looks.get(u)]))
assert(new Set(nearby.map(u=>looks.get(u))).size>=3)
for(const u of roster){
 if(u.bell||u.silver||u.leader||u.lake)assert(!looks.has(u))
 u.x+=340;u.y-=78;u.dead=2
}
assert.deepEqual(saved,ids([...roster,{kind:'bear'}]).slice(0,roster.length))
const pipe=new T.CylinderGeometry(1,1,1,8),box=new T.BoxGeometry(),tip=new T.ConeGeometry(1,1,7)
for(const spirit of [false,true]){
 const signatures=new Set()
 for(let i=0;i<4;i++){
   const body=new T.Group()
   passGuard(T,body,group,mesh,gem,pipe,box,tip,spirit,false,false,i)
   let count=0,sum=0
   body.traverse(o=>{if(o.isMesh){
     count++
     for(const v of o.geometry.attributes.color.array)sum+=v
   }})
   assert.equal(count,spirit?4:9)
   signatures.add(sum)
 }
 assert.equal(signatures.size,4)
}
