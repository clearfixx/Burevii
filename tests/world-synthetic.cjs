// CORE-07.5. The synthetic worlds are what they claim to be, and never touch the real map.
const {world,LAND,SEARCH}=require('../tools/world/synthetic.cjs'),{load,seeded}=require('./runtime.js'),{measure}=require('../tools/world/bench.cjs'),assert=require('node:assert/strict')
const real=load({search:SEARCH,random:seeded(1)}),size=real('[west.left,west.top,west.bottom,solids.length,mobs.length]')
const places=real('mobs.map(m=>m.name+m.x+m.y)')
for(const [area,foes] of [[1,100],[4,300],[9,1000]]){
 const g=world({area,foes}),[n,,square]=g.built
 assert.equal(n,foes);assert(Math.abs(square/3.514e6-area)<area*.03,'area ×'+area+' is '+square/3.514e6)
 assert.deepEqual([...g(`mobs.slice(0,${places.length}).map(m=>m.name+m.x+m.y)`)],[...places],'the first enemies stay first: their places are their respawn marks')
 assert.equal(g('mobs.filter(m=>blocked(m.x,m.y)).length'),real('mobs.filter(m=>blocked(m.x,m.y)).length'),'nobody new stands in a wall')
 const density=g('solids.length')/square,was=size[3]/3.514e6
 if(LAND[area])assert(density/was>.8&&density/was<1.2,'trees as dense as at home')
}
assert.deepEqual([...load({search:SEARCH})('[west.left,west.top,west.bottom,solids.length,mobs.length]')],[...size],'the real map is untouched')
const r=measure({area:4,foes:100,scene:'walk',ticks:60})
assert(r.p50<=r.p95&&r.p95<=r.p99&&r.p99<=r.max&&r.mean>0&&r.full<=100&&r.heapMB>0)
console.log('Synthetic worlds passed')
