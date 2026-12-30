const assert=require('node:assert/strict')
const {load}=require('./runtime')
const g=load({search:'?journey=1'})
assert(g('mobs.every(u=>!wet(u.x,u.y)) && solids.every(([x,y])=>!wet(x,y))'))
assert(g('world.river.crossings.length===3'))
g(`{
 const widths=[]
 for(let x=west.left;x<=354;x++){
   const {y,half}=sectionAt(x)
   widths.push(half)
   if(Math.abs(sectionAt(x+1).y-y)>1)throw Error('gap '+x)
   for(const side of [-1,1]){
     const inside=wet(x,y+side*(half-.1))
     const deck=world.river.crossings.some(([a,w])=>Math.abs(x-a)<=w)
     if(inside===deck||wet(x,y+side*(half+.1)))throw Error('edge '+x)
   }
 }
 if(Math.max(...widths)<2*Math.min(...widths))throw Error('width')
 mobs.length=0
 for(const [x] of world.river.crossings)for(const sign of [-1,1]){
   hero.x=x;hero.y=-755+sign*72;vx=vy=0
   walkTo({x,y:-755-sign*72})
   for(let i=0;i<240;i++){
     tick(1/60)
     if(wet(hero.x,hero.y))throw Error('wet '+x)
   }
   if(sign*(hero.y+755)>-55)throw Error('route '+x+' '+hero.y)
 }
 const old=sectionAt(-550)
 hero.x=-547;hero.y=old.y+old.half+.1
 if(!wet(hero.x,hero.y))throw Error('slope fixture')
 stayDry(hero.y,-550)
 if(hero.x!==-550)throw Error('sideways movement')
}`)
const preview=load({search:'?art=light&world=west&view=bend&ux=hud'})
assert(preview('!blocked(hero.x,hero.y)&&hero.x===-520'))
console.log('River banks, lateral entry, spawns and six crossing routes passed')
assert(g(`riverStones().every(([x,y,r])=>{
  const bank=sectionAt(x)
  return Math.abs(y)+r*.8<=bank.half &&
    world.river.crossings.every(([a,w])=>Math.abs(x-a)>w+r+5)
})`))
assert(g(`rapids.every(([a])=>world.river.crossings.every(([x,w])=>Math.abs(a-x)>w+55))`))
console.log('Clear decks and in-channel rocks passed')
for(const [view,x] of [['bridge',0],['ridgebridge',-740],['ford',-1960]]){
  const scene=load({search:'?art=light&world=west&march=1&ux=hud&view='+view})
  assert.equal(scene('hero.x'),x)
  assert.equal(scene('hero.y'),-755)
  for(const dx of [-40,0,40]){
    assert.equal(scene('bridgeDistance(hero.x+'+dx+')'),Math.abs(dx))
    assert(!scene('blocked(hero.x+'+dx+',hero.y)'))
  }
}
console.log('All bridge previews and deck offsets passed')
