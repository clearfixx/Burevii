const assert=require('node:assert/strict')
const {load}=require('./runtime')
const game=load({search:'?art=light&world=west&view=rim&ux=hud'})
assert(game('hero.x===270&&hero.y===348&&!blocked(hero.x,hero.y)'))
for(const extended of [false,true]){
 const faces=new Set(),edges=new Map()
 game('winterRim')((a,b,c)=>{
   const key=[a,b,c].map(v=>v.join(',')).sort().join('|')
   assert(!faces.has(key),'duplicate face')
   faces.add(key)
   const normalY=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
   assert(normalY>0,'folded or degenerate surface')
   for(const [u,v] of [[a,b],[b,c],[c,a]]){
     const id=[u.join(','),v.join(',')].sort().join('|')
     const entry=edges.get(id)||{u,v,count:0}
     entry.count++
     edges.set(id,entry)
   }
 },extended)
 for(const {u,v,count} of edges.values()){
   if(count===2)continue
   assert.equal(count,1)
   assert((u[1]===v[1]&&u[1]<0)||extended&&(u[2]===-488&&v[2]===-488||u[0]<-354&&v[0]<-354&&u[2]<-1490&&v[2]<-1490),'internal gap')
 }
 console.log(extended?'west':'pass',faces.size,'unique triangles, no interior gaps')
}
