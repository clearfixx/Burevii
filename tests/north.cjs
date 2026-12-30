const assert=require('node:assert/strict'),{load,seeded}=require('./runtime')
const visit=m=>load({search:'?world=west&art=light&ux=hud&view=north&march='+m,random:seeded(4)})
const base=visit(1),north=visit(2)
assert.equal(base('mobs.length'),34)
assert.equal(north('mobs.length'),58)
assert.equal(north('boxes.length'),base('boxes.length')+3)
for(const code of ['mobs.slice(0,34).map(u=>[u.x,u.y,u.kind])','boxes.slice(0,9).map(b=>[b.x,b.y,b.id])']){
 assert.equal(base('JSON.stringify('+code+')'),north('JSON.stringify('+code+')'))
}
assert(north('mobs.slice(34).every(u=>!blocked(u.x,u.y))'))
assert(north('west.north.trails.flat().every(p=>!blocked(...p))'))
assert(north('boxes.slice(-3).every(b=>findPath(hero,b,45).whole)'))
assert(north('findPath({x:0,y:218},{x:-1550,y:-2080},24).whole'))
assert(north('findPath({x:-1550,y:-2080},{x:0,y:218},24).whole'))
assert(north('!blocked(hero.x,hero.y)&&!blocked(-1550,-2080)&&blocked(-1545,-2260)'))
assert(north('blocked(-1000,-2551)&&blocked(-350,-1800)'))
assert.equal(load({search:'?journey=1&march=2'})('west.top'),-1390)
// Flood from camp across an 8-unit grid, excluding fixed obstacles and water.
function reachable(g){
 return g(`(()=>{
 const step=8,q=[[0,216]],seen=new Set(['0,216'])
 for(let i=0;i<q.length;i++){
  const [x,y]=q[i]
  for(const [a,b] of [[x+step,y],[x-step,y],[x,y+step],[x,y-step]]){
   const key=a+','+b
   if(seen.has(key))continue
   seen.add(key)
   if(!blocked(a,b))q.push([a,b])
  }
 }
 return q.length*step*step
 })()`)
}
const before=reachable(base),after=reachable(north)
console.log({before,after,ratio:after/before})
assert(after>before*1.65)
