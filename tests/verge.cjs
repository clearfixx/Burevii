const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const {winterVerge,vergePatches}=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/woodland.js','utf8')+'\n;({winterVerge,vergePatches})')
const {load,seeded}=require('./runtime')
const game=load({search:'?art=light&world=west&view=edge&ux=hud'})
assert(game("crossing.view==='edge'&&!blocked(...crossing.start)"))
const ranges=[],points=[]
winterVerge((a,b,c)=>points.push(...a,...b,...c),seeded(24),{ranges},points)
assert(points.every(Number.isFinite))
assert.equal(ranges.length,vergePatches.length)
assert(points.length/9<4000)
for(const [i,[x,y,size,angle,kind]] of vergePatches.entries()){
 assert(Math.abs(y+755)>48)
 assert(Math.abs(x)-(kind==='log'?36:15)*size>45)
 const [start,end]=ranges[i]
 assert.equal(points[start*3+1],0)
 if(kind==='log'||kind==='stump')assert(start>(ranges[i-1]?.[1]||0))
 assert(end>start)
}
console.log(vergePatches.length,'patches,',points.length/9,'triangles')
