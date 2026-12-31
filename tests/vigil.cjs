// CORE-09.1. The fallen do not rise while the hero stays near their ground; their clocks run on all the same.
const {load,seeded}=require('./runtime.js'),assert=require('node:assert/strict')
const FIELD='?art=light&world=west&march=4&view=free&ux=hud&lv=20'
const field=(o={})=>{const g=load({search:FIELD,random:seeded(4),...o});g("hide();crossing.paused=false;collectDrop=()=>{};var run=sec=>{for(let i=0;i<sec*30;i++)tick(1/30)};var slay=u=>{hero.x=u.x+40;hero.y=u.y;hit(hero,u,1e7)};var calmHero=()=>{hero.hp=calc().hp}");return g}
const R=field()('pursuit.vigil');assert.equal(R,300)
// ---- An ordinary enemy: held while the hero is near, up at once when he leaves, on time when he is far.
{
 const g=field();g("var u=mobs[8],near=mobs.filter(m=>m!==u&&D(m.x-u.x,m.y-u.y)<700);for(const m of near)m.dead=1e9;run(.1);slay(u);var gold=s.gold,k=s.k,xp=s.xp;run(90)")
 assert(g('u.dead>0&&u.dead<=.02'),'the clock is over and he waits');assert.equal(g('[s.gold,s.k,s.xp].join()'),g('[gold,k,xp].join()'))
 g(`hero.x=u.home[0]+${R-5};run(1)`);assert(g('u.dead>0'));g(`hero.x=u.home[0]+${R+5};run(.3)`)
 assert.equal(g('u.dead'),0,'he rises as soon as the hero has left');assert(g('u.hp===u.max&&u.x===u.home[0]&&u.y===u.home[1]'))
 g(`run(.1);slay(u);hero.x=u.home[0]+900;run(u.delay-1)`);assert(g('u.dead>0'));g('run(1.6)');assert.equal(g('u.dead'),0,'far away he rises on time')
 // The hero leaves and comes back before the time: the clock did not start anew.
 g(`slay(u);hero.x=u.home[0]+900;run(20);hero.x=u.home[0]+100;run(5)`);assert(g('Math.abs(u.dead-(u.delay-25))<.6'))
}
// ---- The pack is one: measured from the middle of its circle, whoever has fallen.
{
 const g=field();g("for(const m of mobs)if(!m.pack)m.dead=1e9;var pack=mobs.filter(m=>m.pack);run(.1);for(const m of pack)slay(m);hero.x=world.pack.x;hero.y=world.pack.y;run(120)")
 assert(g('pack.every(m=>m.dead>0&&m.dead<.02)'));g(`hero.x=world.pack.x+world.pack.rx+${R-10};run(1)`);assert(g('pack.every(m=>m.dead)'))
 g(`hero.x=-700;hero.y=-950;run(.5)`);assert(g('pack.every(m=>!m.dead)'),'all three rise together')
}
// ---- The hero's own death: he wakes in the camp and nobody waits for a dead man.
{
 const g=field();g("var u=mobs[8];run(.1);slay(u);u.dead=1;hit(mobs[0],hero,1e9);run(3.5)");assert.equal(g('hero.dead'),0);assert(g('inCamp()'));assert.equal(g('u.dead'),0)
}
// ---- A page opened again: an expired mark lets him live, a running one goes on.
{
 const store={},now=2e12,open=t=>{const g=load({store,search:'?journey=1',random:seeded(4),now:t});g("hide();crossing.paused=false;collectDrop=()=>{};var run=sec=>{for(let i=0;i<sec*30;i++)tick(1/30)}");return g}
 let g=open(now);g('var u=mobs[8];hero.x=u.x+40;hero.y=u.y;hit(hero,u,1e7);save()')
 g=open(now+10e3);assert(g('Math.abs(mobs[8].dead-(mobs[8].delay-10))<.1'));g('hero.x=mobs[8].x+40;hero.y=mobs[8].y;run(60)');assert(g('mobs[8].dead>0'),'held after a reload too')
 g=open(now+3600e3);assert(!g('mobs[8].dead'))
}
// ---- Down into the caves and back: the same rule by the gate and below.
{
 const g=field();g("s.quests={book:2};clearRubble();run(.1);var gate=gates().find(g=>g.to===2),u=mobs.filter(m=>!m.pack&&m.kind==='spirit'&&!m.western)[0]")
 assert(g('!!u'));g("slay(u);hero.x=gate.x;hero.y=gate.y+40;passGate(2);hide();run(u.delay+20);comeOut();hero.x=u.home[0]-60;hero.y=u.home[1];run(1)")
 assert(g('u.dead>0&&u.dead<.02'),'the hour below counts, the vigil holds above: '+g('u.dead'));g('hero.x=-900;hero.y=-600;run(1)');assert.equal(g('u.dead'),0)
}
// ---- The troll mage raises his own beside the hero, every ten seconds, and nobody else rises there.
{
 const g=field();g("s.quests={book:2};clearRubble();{const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+40};passGate(2);hide();var mage=mobs.find(m=>m.raiser),crew=mobs.filter(m=>m.raisable);hit=()=>{};barbarianStrike=()=>{};run(.1);hero.x=mage.x+60;hero.y=mage.y+40;for(const m of crew){m.dead=300;m.hp=0}run(10.5)")
 assert.equal(g('crew.filter(m=>m.raised&&!m.dead).length'),1,'raised at any distance');g('run(20)');assert.equal(g('crew.filter(m=>m.raised).length'),3)
 // A held one is still one of his fallen; what he raises pays nothing.
 g('for(const m of crew){m.raised=false;m.dead=.01;m.hp=0}run(5)');assert(g('crew.every(m=>m.dead>0)'));g('run(6)');assert(g('crew.some(m=>!m.dead&&m.raised)'))
}
// ---- A patrol is measured along its whole round, not only from the first point.
{
 const g=field();g("s.quests={book:2};clearRubble();{const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+40};passGate(2);hide();run(.1);var u=mobs.find(m=>m.route);for(const m of mobs)if(m!==u)m.dead=1e9;u.dead=.5;hero.x=-640;hero.y=-845;run(5)")
 assert(g("D(hero.x-u.home[0],hero.y-u.home[1])")>R);assert(g('u.dead>0'),'the far end of the round counts')
 g('hero.x=60;hero.y=250;run(1)');assert.equal(g('u.dead'),0)
}
// ---- Named enemies fallen for good stay so at any distance.
{
 const g=field();g("var b=west.bell.keeper;run(.1);slay(b);hero.x=0;hero.y=200;run(120)");assert(g('b.dead>0&&west.bell.silent'))
}
// ---- Idle beside a spirit: one victory and silence.
{
 const g=field();g("for(const m of mobs)if(m!==mobs[10])m.dead=1e9;hero.x=-879;hero.y=-459;calmHero();run(1200)");assert.equal(g('s.k'),1);assert.equal(g('hero.dead||0'),0)
}
console.log('Deferred respawn passed')
