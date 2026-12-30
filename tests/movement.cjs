// CORE-04.1. Run with node tests/movement.cjs. Bodies, groups, patrols and the way home on the real tick().
const assert=require('node:assert/strict'),{load,seeded}=require('./runtime.js')
const {G,cases,WEST,watch,escape}=require('../tools/combat/movement-audit.cjs')

// 1. Every audited scene: nobody shoves the hero, stacks, marches on the spot, stays in a wall or forgets the way home.
for(const [name,setup] of Object.entries(cases)){
 const r=G(WEST,setup)
 assert.equal(r.stacked,0,name+': bodies closer than 24');assert.ok(r.treadmill<.1,name+': walking on the spot '+r.treadmill)
 assert.equal(r.wall,0,name);assert.equal(r.lost,0,name+': enemies that never let go');assert.equal(r.jumps,0,name+': a visible jump');assert.ok(r.jitter<=3,name+': trembling '+r.jitter)
}
// 2. The hero stands where he stands: a minute amid the pack and the troll guard moves him by nothing.
for(const place of ['put(-60,-480)','caves();put(60,-890)']){
 const g=load({search:WEST,random:seeded(11)});g(watch);g(place+';var x=hero.x,y=hero.y;stand(60)')
 assert.deepEqual([g('hero.x'),g('hero.y')],[g('x'),g('y')])
 assert.ok(g("mobs.filter(m=>!m.dead).every(m=>D(m.x-hero.x,m.y-hero.y)>=girth(m)-1)"),'an enemy inside the hero')
}
// 3. A surrounded hero always has a way out; walking out never goes through a body.
for(const name of ['Гоблін','Троль'])for(const n of [2,3,4,5,6,7,8]){const [ways,best]=escape(n,name);assert.ok(ways>=2&&best>90,name+' ×'+n+': '+ways+' ways, '+best)}
{
 const g=load({search:WEST,random:seeded(5)});g(watch)
 g(`caves();put(680,-415);var min=1e9;mobs.forEach((m,i)=>{if(i>5){m.dead=1e6;return};Object.assign(m,{dead:0,name:'Гоблін',kind:'goblin',band:'x',still:false,route:null,spawn:0,state:'fight',x:680+51*Math.cos(i*Math.PI/3),y:-415+51*Math.sin(i*Math.PI/3)});m.home=[m.x,m.y];m.anchor=[m.x,m.y];m.hp=m.max=1e9})
  const T=tick;tick=dt=>{T(dt);for(const m of mobs)if(!m.dead)min=Math.min(min,D(m.x-hero.x,m.y-hero.y))};press(1,0,3)`)
 assert.ok(g('min')>=31,'squeezed through a body: '+g('min'))
}
// 4. A patrol pulled away goes on with the very point it was heading for, also when it passes another one meanwhile.
{
 const g=load({search:WEST,random:seeded(8)});g(watch)
 g(`caves();const p=mobs[12];for(const m of mobs)if(m!==p)m.dead=1e6
  p.max=p.hp=1e9;p.leg=5;p.x=-640;p.y=-640;p.state='idle';put(-640,-560);var legs=new Set(),states=new Set()
  // The hero leads him over point 4 (-640,-535) and lingers there longer than a patrol rests.
  for(let i=0;i<60*4;i++){if(i>30)put(-640,-535+Math.min(60,(i-30)*.8));step(1/60,true);legs.add(p.leg);states.add(p.state)}`)
 assert.ok(g("states.has('fight')||states.has('chase')"));assert.deepEqual([...g('legs')],[5],'the leg changed during the chase')
 // Chasing right across his own point for longer than a rest: the point stays. At peace it changes.
 const linger=state=>g(`p.leg=5;p.linger=undefined;p.state='${state}';[p.x,p.y]=p.route[5];for(let i=0;i<60*3;i++)patrolSpot(p,1/60);p.leg`)
 for(const state of ['fight','chase','home'])assert.equal(linger(state),5,state)
 assert.equal(linger('idle'),6)
 g('p.leg=5;p.state="chase";gone(1);stand(40)');assert.ok(g("p.state==='idle'&&!blocked(p.x,p.y)"),'back on duty')
}
// 5. Cut off by the river the pack turns back within seconds and heals.
{
 const g=load({search:WEST,random:seeded(3)});g(watch)
 g("put(-60,-640);stand(1.5);const pack=mobs.filter(m=>m.pack);for(const m of pack){m.max=1000;m.hp=400};hero.x=-60;hero.y=-800;stand(3)")
 assert.ok(g("pack.some(m=>m.state==='home'||m.state==='idle')"));g('gone(20)');assert.ok(g('pack.every(m=>m.hp===m.max)'))
}
// 6. The mage calms down with his guard; nobody marches while the hero lies.
{
 const g=load({search:WEST,random:seeded(3)});g(watch);g('caves();put(60,-890);stand(4);gone(30)');assert.equal(g('mobs[6].state'),'idle')
 const h=load({search:WEST,random:seeded(3)});h(watch);h('put(-60,-480);stand(.8);var list=mobs.filter(m=>!m.dead&&m.walk);hit(mobs[0],hero,1e10);stand(.1)')
 assert.ok(h('list.length')>0&&h('hero.dead>0')&&h('list.every(m=>!m.walk&&!m.gait)'))
}
console.log('movement passed')
