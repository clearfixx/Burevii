const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const T=require('../dist/three.min.js')
const code=['woodland','sectors'].map(f=>fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8')).join('\n')
const api=vm.runInNewContext(code+'\n;({appendWoodland,forestWeights,forestSectors,streamLand})',{
  west:{left:-2810,top:-1390,bottom:-405,ford:-1960},crossing:{pass:false}
})
const sun=[-360,620,270],wind={ranges:[],tips:[]},recipes=[],base=[],colors=[]
api.appendWoodland(T,base,colors,wind,recipes)
const bins=api.forestSectors(recipes,sun)
const scene=new T.Scene(),renderer={shadowMap:{}}
const stream=api.streamLand(T,scene,renderer,bins,wind)
assert.equal(stream.stats.retained,0)
assert(bins.every(b=>!b.position))
const all=[],rgb=[],ref={ranges:[],tips:[]}
api.appendWoodland(T,all,rgb,ref)
const weights=api.forestWeights(all,ref.ranges)
// Compare the exact rendered face multiset including wind weights and packed pigments.
const faces=new Map()
function compare(pos,col,bend,packed){
  for(let i=0;i<pos.length;i+=9){
    let key=''
    for(let j=i;j<i+9;j++)key+=Math.fround(pos[j])+','+(packed?col[j]:Math.round(col[j]*65535))+','
    key+=bend[i/3]+','+bend[i/3+1]+','+bend[i/3+2]
    if(!packed)faces.set(key,(faces.get(key)||0)+1)
    else if(faces.get(key)===1)faces.delete(key)
    else {assert(faces.has(key),key);faces.set(key,faces.get(key)-1)}
  }
}
compare(all,rgb,weights,false)
compare(base,colors.map(c=>Math.round(c*65535)),api.forestWeights(base,wind.ranges),true)
stream.update(0,0,10000,10000)
for(const b of bins)compare(b.position,b.color,b.bend,true)
assert.equal(faces.size,0)
assert.deepEqual(wind.tips.map(String).sort(),ref.tips.map(String).sort())
for(let i=0;i<3;i++){
  stream.update(10000,10000,393,852)
  assert.equal(stream.stats.retained+stream.stats.residentBytes+wind.tips.length+scene.children.length,0)
  assert(bins.every(b=>!b.position&&!b.color&&!b.bend&&!b.tips))
  stream.update(0,80,393,852)
  assert(stream.stats.active>0&&stream.stats.active<bins.length)
  const snapshot=JSON.stringify(wind.tips)
  stream.update(10000,10000,393,852)
  stream.update(0,80,393,852)
  assert.equal(JSON.stringify(wind.tips),snapshot)
}
console.log('Matched',all.length/9,'faces and',ref.tips.length,'snow tips,',recipes.length,'recipes')
