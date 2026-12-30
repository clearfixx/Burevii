const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const T=require('../dist/three.min.js')
const code=['woodland','sectors','daylight'].map(f=>fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8')).join('\n')
const env={west:null,crossing:{mode:'light'},W:393,H:852,Z:1,cx:83,cam:-852}
const {appendWoodland,forestWeights,partitionLand,streamLand,forestGust,fallingPowder}=vm.runInNewContext(code+'\n;({appendWoodland,forestWeights,partitionLand,streamLand,forestGust,fallingPowder})',env)
const p=[0,90,0,1,90,0,2,90,0],c=Array(9).fill(1),wind={ranges:[],tips:[],clock:{value:new T.Vector2()}}
appendWoodland(T,p,c,wind)
const bend=forestWeights(p,wind.ranges)
assert.equal(bend.length,p.length/3)
let next=0
for(const [a,b] of wind.ranges){
 assert(!bend.subarray(next,a).some(Boolean))
 assert.equal(bend[a],0)
 assert(bend.subarray(a,b).some(v=>v>45))
 next=b
}
const bins=partitionLand(p,c,[1,1,1],bend),scene=new T.Scene()
const stream=streamLand(T,scene,{shadowMap:{}},bins,wind)
function sample(){
 stream.update(83,-852,393,852)
 return scene.children.map(m=>{
  const g=m.geometry.attributes
  assert.equal(g.position.count,g.treeBend.count)
  assert(g.treeBend.normalized)
  return [m.name,g.treeBend.array.reduce((x,y)=>x+y,0)]
 }).sort()
}
const first=sample()
assert(first.some(([,total])=>total>0))
const shader={vertexShader:T.ShaderLib.standard.vertexShader,uniforms:{}}
scene.children[0].material.onBeforeCompile(shader)
assert.equal(shader.uniforms.forestClock,wind.clock)
assert(shader.vertexShader.includes('transformed.x+=sway'))
stream.update(-6000,0,393,852)
assert.deepEqual(sample(),first)
const bursts=()=>{
 let count=0
 const ctx={save(){},restore(){},fill(){},beginPath(){},arc(x,y,r){assert(Number.isFinite(x+y+r));count++}}
 for(let frame=0;frame<600;frame++)fallingPowder(ctx,frame/30,wind.tips)
 return count
}
const calm=bursts(),breeze=forestGust(1)
env.crossing.mode='snow'
const storm=bursts()
assert(calm>0&&storm>calm&&forestGust(1)>breeze)
env.cx=-6000
assert.equal(bursts(),0)
console.log('Tree masks, sector reload, gusts and snow passed',wind.ranges.length,calm,storm)
