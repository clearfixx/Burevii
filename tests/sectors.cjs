const assert=require('node:assert/strict')
const T=require('../dist/three.min.js')
const vm=require('node:vm')
const {partitionLand,streamLand}=vm.runInNewContext(
  require('node:fs').readFileSync(__dirname+'/../dist/sectors.js','utf8')+'\n;({partitionLand,streamLand})',{Uint16Array,Float32Array,Int16Array})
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

// VIS-06B. Independent brute force comparison across reversals and zoom changes.
const colors=[.0001,.1,.95, .32,.6,.8, 1,0,.002, ...Array(9).fill(1.25), ...Array(9).fill(.33)]
const tiles=partitionLand(faces,colors,[520,300,0])
const view=new T.Scene(),field=streamLand(T,view,{shadowMap:{}},tiles)
const expected=new Set()
assert(field.stats.retained<field.stats.unpacked)
for(let i=0;i<3000;i++){
  const x=800+900*Math.sin(i*.008),y=30*Math.cos(i*.01)
  const w=i%307<150?393:196.5,h=i%211<100?852:426
  field.update(x,y,w,h)
  for(const b of tiles){
    const m=expected.has(b)?176:80
    if(b.right>=x-w/2-m&&b.left<=x+w/2+m&&b.bottom>=y-h*.53-m&&b.top<=y+h*.47+m)expected.add(b)
    else expected.delete(b)
    assert.equal(!!b.mesh,expected.has(b))
  }
  assert.equal(field.stats.active,expected.size)
  const bytes=view.children.reduce((sum,o)=>sum+Object.values(o.geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0),0)
  assert.equal(field.stats.residentBytes,bytes)
}
assert(field.stats.scans<1000)
field.update(0,0,5000,5000)
for(const [i,b] of tiles.entries()){
  const attr=b.mesh.geometry.attributes.color
  for(let k=0;k<3;k++)assert(Math.abs(attr.getX(k)-colors[i*9+k*3])<=.5/65535+1e-9)
}
field.update(-5000,0,100,100)
assert.equal(field.stats.residentBytes,0)
console.log('VIS-06B scans',field.stats.scans,'/ 3002')

// Same local density on wider maps. Only the CPU catalogue grows with area.
for(const side of [1,2,3]){
  const points=[]
  for(let x=0;x<8*side;x++)for(let z=0;z<8*side;z++){
    const a=x*320+10,b=z*400+10
    points.push(a,0,b,a+5,0,b,a,0,b+5)
  }
  const grid=partitionLand(points,points.map(()=>.42),[1,1,1])
  const probe=streamLand(T,new T.Scene(),{shadowMap:{}},grid)
  const end=(side*8-4)*320
  probe.update(1280,1280,393,852)
  const budget=probe.stats.residentBytes
  assert.equal(budget,3*3*(12+6+6))
  for(let n=0;n<10;n++){
    probe.update(end,end,393,852)
    assert.equal(probe.stats.residentBytes,budget)
    probe.update(1280,1280,393,852)
    assert.equal(probe.stats.residentBytes,budget)
  }
  console.log('Area',side**2,'catalogue',probe.stats.retained,'resident',budget)
}

// Compare inclined faces, reversed winding and degenerate triangles to Three.
const sample=[]
for(let i=0;i<900;i++)sample.push(Math.sin(i*.14)*150)
sample.push(0,0,0,0,0,0,0,0,0, 0,0,0,0,4,0,3,0,0)
const slopes=partitionLand(sample,sample.map(()=>.25),[1,1,1])
streamLand(T,new T.Scene(),{shadowMap:{}},slopes).update(0,0,2000,2000)
for(const b of slopes){
  assert.equal(b.mesh.matrixAutoUpdate,false)
  const g=b.mesh.geometry,ref=new T.BufferGeometry()
  ref.setAttribute('position',g.attributes.position)
  ref.computeVertexNormals()
  const a=g.attributes.normal,n=ref.attributes.normal
  assert.equal(a.array.byteLength,n.array.byteLength/2)
  for(let i=0;i<n.count;i++)for(const key of ['getX','getY','getZ']){
    assert(Math.abs(a[key](i)-n[key](i))<.000016)
  }
}
