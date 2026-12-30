const assert=require('node:assert/strict')
const {load}=require('./runtime')
for(const view of ['saddle','teeth']){
 const game=load({search:'?art=light&world=west&view='+view+(view==='teeth'?'&march=1':'')})
 assert.equal(game('crossing.view'),view)
 assert(game('!blocked(hero.x,hero.y)'))
 game(`{
   for(const [x,y,r] of woodlandRocks){
     const draw=()=>{
       const faces=[]
       winterCrag((a,b,c,color)=>faces.push([...a,...b,...c,color]),x,y,r)
       return faces
     }
     const first=draw()
     if(first.length!==160||first.some(f=>!f.every(Number.isFinite)))throw Error('mesh '+x)
     if(JSON.stringify(first)!==JSON.stringify(draw()))throw Error('unstable '+x)
     if(!blocked(x,y))throw Error('missing obstacle '+x)
   }
 }`)
}
console.log('Crag geometry, budget, preview spawns and rock collisions passed')
