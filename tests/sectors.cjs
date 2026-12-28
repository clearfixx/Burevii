const assert=require('node:assert/strict')
const T=require('../dist/three.min.js')
const vm=require('node:vm')
const {partitionLand,streamLand}=vm.runInNewContext(
  require('node:fs').readFileSync(__dirname+'/../dist/sectors.js','utf8')+'\n;({partitionLand,streamLand})')
const faces=[0,0,0, 5,0,0, 0,0,5, 520,300,0, 525,300,0, 520,300,5, 1500,0,0, 1510,0,0, 1500,0,10]
const bins=partitionLand(faces,faces,[520,300,0])
assert.equal(bins.reduce((n,b)=>n+b.length,0),faces.length)
const scene=new T.Scene(),renderer={shadowMap:{}}
const {stats,update}=streamLand(T,scene,renderer,bins)
update(0,0,100,100)
assert.equal(stats.active,2,'include the tree whose shadow reaches the viewport')
renderer.shadowMap.needsUpdate=false
update(0,0,100,100)
assert.equal(renderer.shadowMap.needsUpdate,false)
update(-180,0,100,100)
assert.equal(stats.releases,0)
for(let i=0;i<40;i++){
  update(1500,0,100,100)
  assert.equal(stats.active,1)
  update(0,0,100,100)
  assert.equal(stats.active,2)
  assert.equal(scene.children.length,2)
  assert.equal(stats.loads-stats.releases,2)
}
assert(renderer.shadowMap.needsUpdate)
console.log('Shadow reach, cache margins and 40 round trips passed')
