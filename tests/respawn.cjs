// Run with node tests/respawn.cjs. A fallen hero wakes in the camp, out of every enemy's reach.
const assert=require('node:assert/strict'),{load,seeded}=require('./runtime.js')
const hero=o=>JSON.stringify({a:[0,0,0,0,0,0],eq:Array(6).fill(null),bag:[{j:1,q:1,n:7}],lv:12,xp:40,points:3,gold:77,k:9,deaths:0,boss:0,v:2,skills:{},quests:{book:2},...o})
const fall=(g,x,y)=>g(`hide();if(crossing)crossing.paused=false;[hero.x,hero.y]=[${x},${y}];hero.spawn=0;hit(mobs[0],hero,1e9);for(let i=0;i<60*3.1;i++)tick(1/60)`)
// Journeys and the free study: beside the pack, far west, at the pass boss, any patrol phase.
for(const search of ['?journey=1','?art=light&world=west&ux=hud&view=free'])for(const [k,[x,y]] of [[-95,-520],[-880,-1160],[55,-1010],[0,-60]].entries()){
  const g=load({store:{'bur.hero.1':hero()},search,random:seeded(k*31+7)});g(`time=${k*3.3}`)
  const gold=g('s.gold'),xp=g('s.xp'),bag=g('s.bag.length');fall(g,x,y)
  assert.ok(!g('hero.dead')&&g('inCamp()')&&!g('blocked(hero.x,hero.y)'),search+x)
  assert.ok(Math.abs(g('hero.hp')-g('calc().hp'))<1);assert.deepEqual([g('s.gold'),g('s.xp'),g('s.bag.length'),g('s.deaths')],[gold,xp,bag,1])
  g('for(let i=0;i<60*30;i++)tick(1/60)');assert.equal(g('s.deaths'),1);assert.ok(g('hero.hp>=calc().hp-1'),'nobody follows into the camp')
}
// Inside the caves the hero still wakes at their entrance.
{
  const g=load({store:{'bur.hero.1':hero()},search:'?journey=1',random:seeded(5)})
  g("hide();crossing.paused=false;const d=gates().find(g=>g.to===2);[hero.x,hero.y]=[d.x,d.y+45];passGate(2);hide()");fall(g,0,-300)
  assert.deepEqual([g('world.id'),g('hero.x'),g('hero.y')],[2,0,250])
}
console.log('respawn in camp passed')
