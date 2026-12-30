const assert=require('node:assert/strict')
const {load}=require('./runtime')
for(const view of ['hut','cabin','free']){
 const game=load({search:'?art=light&world=west&ux=hud&view='+view})
 assert.equal(game('crossing.view'),view)
 assert(game('!blocked(hero.x,hero.y)'))
}
const g=load({search:'?art=light&world=west'})
g.env.THREE=require('../dist/three.min.js')
for(const side of [-1,1])for(const abandoned of [true,false]){
 let surface
 g('roofDrift')({},side,abandoned,(_,geo)=>{surface=geo;return {userData:{}}})
 const p=surface.attributes.position
 assert.equal(p.count,336)
 assert(p.array.every(Number.isFinite))
 surface.computeVertexNormals()
 for(let i=0;i<p.count;i++)assert(surface.attributes.normal.getY(i)>0)
}
console.log('Preview positions and all four snow surfaces passed')
