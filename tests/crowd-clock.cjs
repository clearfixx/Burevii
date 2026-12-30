const assert=require('node:assert/strict')
const {world}=require('../tools/world/synthetic.cjs')
for(const foes of [64,65,100]){
 const g=world({area:4,foes})
 g(`var victim=mobs.find(u=>u.western&&D(u.x,u.y-80)>1900)
 victim.dead=30
 const startT=time
 for(let j=0;j<10;j++){
  hero.x=0;hero.y=80
  for(let i=0;i<13;i++)tick(1/60)
  hero.x=victim.x;hero.y=victim.y+31;tick(1/60)
 }`)
 const drift=g('victim.dead-30+time-startT')
 assert(Math.abs(drift)<1e-8,foes+' enemies: respawn drift '+drift)
}
const game=world({area:4,foes:100})
game(`var target=mobs.find(m=>m.western)
 target.x=-1600;target.y=-560;target.dead=10
 hero.x=target.x-Math.max(pace.near,D(W,H)/2/Z+pace.edge)-16;hero.y=target.y
 for(let i=0;i<24;i++){hero.x+=2;tick(1/60)}`)
assert.equal(game('target.tier'),0)
assert(Math.abs(game('target.dead')-9.6)<1e-8)
console.log('Clock passed at 64/65/100 enemies and on foot')
