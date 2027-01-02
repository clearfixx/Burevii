const assert=require('node:assert/strict'),T=require('../dist/three.min.js')
const make=require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname+'/../dist/scene.js','utf8')+'\nwinterBreath')
function sample(busy,storm){
 const scene=new T.Scene(),head=new T.Group(),hero={x:0,y:0}
 const air=make(T,scene,18),cloud=scene.getObjectByName('winter-breath')
 const geo=cloud.geometry,{puff,density}=geo.attributes
 assert(!cloud.visible&&cloud.material.depthTest&&!cloud.material.depthWrite)
 head.position.set(0,50,0)
 head.rotation.y=Math.PI/2
 const tick=t=>{air.breathe(hero,head,3,9,t,busy,storm);air.draw(t)}
 tick(0);tick(.15)
 assert.equal(geo.instanceCount,1)
 assert.equal(puff.getX(0),9);assert.equal(puff.getY(0),53)
 head.position.x=100
 tick(.25)
 assert(puff.getX(0)<15&&puff.getX(1)>100)
 const alpha=density.getX(0)
 tick(.35);air.draw(.55)
 const wind=puff.getX(0)
 tick(1.4)
 const resumed=cloud.visible
 for(let i=0;i<50;i++){
  const who={x:i,y:100}
  air.breathe(who,head,3,9,2,false,false)
  air.breathe(who,head,3,9,4,false,false)
 }
 air.draw(4.1);assert.equal(geo.instanceCount,18)
 air.draw(6);assert(!cloud.visible)
 return {alpha,wind,resumed}
}
const calm=sample(false,false),storm=sample(false,true),run=sample(true,false)
assert(storm.alpha>calm.alpha&&storm.wind>calm.wind)
assert(!calm.resumed&&run.resumed)
console.log('breath passed')
