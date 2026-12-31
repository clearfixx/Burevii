const assert=require('node:assert/strict'),{load,seeded}=require('./runtime')
const visit=m=>load({search:'?world=west&art=light&ux=hud&view=valley&march='+m,random:seeded(4)})
const old=visit(3),g=visit(4)
assert.equal(g('mobs.length'),137)
assert.equal(g('boxes.length'),20)
for(const code of ['mobs.slice(0,78).map(u=>[u.x,u.y,u.kind])','boxes.slice(0,15).map(b=>[b.x,b.y,b.id])'])
 assert.equal(old('JSON.stringify('+code+')'),g('JSON.stringify('+code+')'))
assert(g('mobs.slice(78).every(u=>!blocked(u.x,u.y))'))
assert(g('west.valley.trails.every(t=>t.slice(1).every(([x,y],i)=>!blocked(x,y)&&openWay(...t[i],x,y)))'))
assert(g('boxes.slice(-5).every(b=>findPath(hero,b,45).whole)'))
assert(g('findPath({x:0,y:218},{x:-1530,y:-3990},22).whole&&findPath({x:-1530,y:-3990},{x:0,y:218},22).whole'))
assert(g('[[hero.x,hero.y],[-1540,-3250],[-1530,-3990],[-2220,-3750]].every(p=>!blocked(...p))'))
assert(g('blocked(-1530,-4130)&&blocked(-1220,-4501)&&!blocked(-1540,-3430)'))
assert.equal(load({search:'?journey=1&march=4'})('west.top'),-4500)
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
const before=reachable(visit(1)),after=reachable(g)
console.log({before,after,ratio:after/before})
assert(after>=4*before)
assert(g('worldRight(-4000)===354&&worldTop(354)===west.top&&blocked(355,-4200)'))
assert(g('findPath({x:0,y:218},{x:125,y:-4040},22).whole'))
for(const [view,name] of [['east','Східний увал'],['lake','Озеро Тиша']]){
 const h=load({search:'?world=west&art=light&ux=hud&march=4&view='+view})
 assert.equal(h('locationHint()'),name)
 assert(!h('blocked(hero.x,hero.y)'))
}
assert(g('Array.from({length:96},(_,i)=>tishaShore(i*Math.PI/48)).every(([x,y])=>!wet(x,y))'))
// Keep the snowy approach from the bridge clear, including the outer snow lip.
assert(g('Array.from({length:192},(_,i)=>tishaShore(i*Math.PI/96,1.025)).every(([x,y])=>x>70&&y> -652&&y< -348)'))
assert(g('openWay(0,-720,0,-415)'))
