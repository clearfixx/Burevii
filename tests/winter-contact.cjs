const assert=require('node:assert/strict'),{load}=require('./runtime')
const g=load({search:'?world=west&art=snow&march=4&view=guard&ux=hud&lv=22'})
g(`const testPoint={set(){return this}},testRig={
 head:{localToWorld(v){Object.assign(v,{x:0,y:64,z:0})}},
 legs:[-1,1].map(side=>({side,foot:{localToWorld(v){Object.assign(v,{x:hero.x+side*6,z:hero.y/.8})}}}))
}
const testStep=(a,b,d=2)=>winterContact(testRig,testPoint,a,b,d,0,d)
hero.spawn=0;hero.dead=0;time=2;testStep(0,1);testStep(1,2);testStep(2,4);testStep(4,5);testStep(5,0.2)`)
assert.equal(g('prints.map(p=>p.foot).join()'),'-1,1')
assert.equal(g('frostPuffs.length'),1)
g('hero.x=0;hero.y=-755;testStep(1,2);hero.x=226;hero.y=-500;testStep(4,5)')
assert.equal(g('prints.length'),2)
g('hero.x=100;hero.y=100;testStep(1,2,0);hero.dead=1;testStep(4,5)')
assert.equal(g('prints.length'),2)
assert.equal(g('frostPuffs.length'),0)
g('time=11;winterMarks()')
assert.equal(g('prints.length'),0)

const T=require('../dist/three.min.js'),scene=new T.Scene()
g(require('node:fs').readFileSync(__dirname+'/../dist/scene.js','utf8'))
const update=g('bootDecals')(T,scene),batch=scene.children[0]
g('hero.dead=0;testStep(1,2)')
update()
assert.equal(batch.count,2)
assert(batch.material.depthTest&&!batch.material.depthWrite)
assert(batch.instanceMatrix.array[13]>.35&&batch.instanceMatrix.array[13]<.55)
g('time+=8')
update()
assert.equal(batch.count,0)
