// CORE-04.2 and 04.3. Run with node tests/combat.cjs. Blows, frame rates, walls, death, the mage and his goblins.
const assert=require('node:assert/strict'),{load,seeded}=require('./runtime.js')
const {fresh,pace,outcomes,corners,through,chances,recovery,farm,FPS,WEST}=require('../tools/combat/combat-audit.cjs')
const {fight}=require('../tools/combat/mage-squad.cjs')

// 1. Real time through the page's own loop: same pace, same walk, same fights at 15, 30, 60 and 120 frames a second.
{
 const table=FPS.map(pace);for(const r of table){const [own,foe]=r.expected.split(' / ').map(Number);assert.ok(Math.abs(r.hero-own)<=1.2&&Math.abs(r.foe-foe)<=1.2,JSON.stringify(r));assert.ok(Math.abs(r['walk 2 s']-table[2]['walk 2 s'])<=16)}
 const even=FPS.map(f=>outcomes(f,Array(5).fill('Троль'),24,10));for(const [win,time] of even){assert.ok(Math.abs(win-even[2][0])<=.1);assert.ok(Math.abs(time-even[2][1])<=.6)}
 for(const f of FPS){const [calm,stolen]=recovery(f);assert.ok(Math.abs(calm-1)<.04,'regeneration '+f);assert.ok(stolen>.85&&stolen<=1.02,'life steal '+f+' '+stolen)}
}
// A slow frame is played in short steps, a long pause is not played back.
{
 const g=fresh();g("var steps=[];tick=dt=>steps.push(dt);draw=()=>{};impact=0;last=0;loop(1000/15);var slow=[...steps];steps.length=0;loop(6e4)")
 assert.ok(g('slow.every(d=>d<=.0341)'));assert.ok(Math.abs(g('slow.reduce((a,b)=>a+b,0)')-1/15)<1e-6);assert.ok(Math.abs(g('steps.reduce((a,b)=>a+b,0)')-.2)<1e-6)
}
// 2. An hour of blows agrees with the character sheet.
for(const [name,[seen,sheet]] of Object.entries(chances()))assert.ok(Math.abs(seen-sheet)<=(name.endsWith('Damage')?.05:2.2),name+' '+seen+' / '+sheet)
// 3. No blow through a wall or a big prop, in either direction; a low prop and an open doorway do not stop anyone.
{
 const [,bad,pair]=corners();assert.ok(bad>0);assert.equal(through(pair),0)
 const g=fresh();g("arena(['Гоблін'],0,-560);const m=mobs[0];m.x=0;m.y=-500;var open=contact(m);solids.push([0,-530,40]);var tent=contact(m);solids.at(-1)[2]=26;var fire=contact(m)")
 assert.deepEqual([g('open'),g('tent'),g('fire')],[true,false,true])
 // Whirl reaches farther than a blow, but not through rock either.
 g(`arena(['Гоблін','Гоблін'],${pair[0]},${pair[1]});mobs[1].x=${pair[2]};mobs[1].y=${pair[3]};mobs[0].x=${pair[0]}+20;mobs[0].y=${pair[1]};for(const m of mobs)m.hp=m.max=1e6;fury.value=100;fury.queued='whirl';barbarianStrike(mobs[0],calc())`)
 assert.ok(g('mobs[0].hp<1e6&&mobs[1].hp===1e6'))
}
// 4. The dead do not strike, the living do not lose a step when a companion falls, the hero's death stops every windup.
{
 const g=fresh();g(`arena(['Гоблін','Гоблін','Гоблін']);for(const m of mobs){m.hp=1;m.atk=50;m.wind=.001;m.duration=.34}fury.value=100;fury.queued='whirl';var blows=0;const real=hit;hit=(a,...r)=>{if(a!==hero){blows++;if(a.dead)throw Error('a corpse strikes')}real(a,...r)};hero.wind=.001;hero.duration=.4;tick(1/60)`)
 assert.ok(g('mobs.every(m=>m.dead)'));assert.equal(g('blows'),0);assert.ok(g('mobs.every(m=>!m.wind)'),'a corpse winds up')
 g("arena(['Гоблін','Троль']);mobs[0].hp=1;mobs[1].hp=mobs[1].max=1e9;mobs[1].wind=.01;mobs[1].duration=.8;hero.wind=.001;hero.duration=.4;blows=0;tick(1/60)")
 assert.ok(g('mobs[0].dead>0'));assert.equal(g('blows'),1,'the troll lost his blow to a neighbour')
 g("arena(['Троль','Троль']);for(const m of mobs)m.wind=.5;hit(mobs[0],hero,1e9);var after=mobs.map(m=>m.wind);tick(1/60)");assert.deepEqual([...g('after')],[0,0]);assert.equal(g('hero.wind'),0)
}
// 5. The mage: ten seconds, one goblin, never after his death, never for profit, not even through the door or a new page.
{
 const visits=farm(8);assert.deepEqual(visits.xpPerVisit.slice(1),Array(7).fill(0));assert.equal(visits.loot,3)
 const store={'bur.hero.1':JSON.stringify({a:[30,30,0,0,20,0],eq:[0,1,2,3,4,5].map(j=>({j,q:3,n:30,level:30})),bag:[],storage:[],lv:30,xp:0,points:0,gold:0,k:99,deaths:0,boss:0,v:2,skills:{},quests:{book:2}})}
 const enter="hide();crossing.paused=false;wearGear=()=>{};var d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+45;passGate(2);hide()"
 const a=load({store,search:'?journey=1',now:1e12,random:seeded(4)});a(enter)
 a("var gob=mobs.filter(m=>m.raisable);for(const m of gob)hit(hero,m,1e9);var drops=pendingDrops.length,xp=s.xp;for(let i=0;i<60*21;i++)tick(1/60)")
 assert.equal(a('gob.filter(m=>!m.dead).length'),2);a('for(const m of gob)if(!m.dead)hit(hero,m,1e9);save()')
 assert.deepEqual([a('pendingDrops.length'),a('s.xp')],[a('drops'),a('xp')])
 // The browser is closed here. Twenty-five seconds later the same goblins are still not fresh.
 const b=load({store,search:'?journey=1',now:1e12+25e3,random:seeded(5)});b(enter);assert.ok(b("mobs.filter(m=>m.raisable).every(m=>m.dead>200)"))
 b("for(let i=0;i<60*11;i++)tick(1/60);var up=mobs.find(m=>m.raisable&&!m.dead)");assert.equal(b('up.raised'),true)
 b("hit(hero,mobs[6],1e9);var left=mobs.filter(m=>m.raisable&&!m.dead).length;for(let i=0;i<60*40;i++)tick(1/60)");assert.equal(b('mobs.filter(m=>m.raisable&&!m.dead).length<=left'),true)
 // His clock survives too: nobody can rob the throne hall twice in five minutes.
 const c=load({store,search:'?journey=1',now:1e12+60e3,random:seeded(6)});c(enter);assert.ok(c('mobs[6].dead>200'))
}
// 6. The book and the way out do not depend on the guard: a chased hero may leave at any moment.
{
 const g=load({search:WEST.replace('lv=20','lv=10'),random:seeded(9)});g("hide();crossing.paused=false;s.quests={book:2};clearRubble();const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+40;passGate(2);hide();for(const m of mobs)if(m.band!=='trolls')m.dead=1e6")
 g("walkTo(tome);for(let i=0;i<60*40&&!modal;i++)tick(1/60)");assert.equal(g('bookStage()'),3);assert.ok(g("mobs[6].hp===mobs[6].max&&!mobs[6].dead"))
 g("hide();hero.x=0;hero.y=-845;for(let i=0;i<30;i++)tick(1/60)");assert.ok(g("mobs.some(m=>m.band==='trolls'&&m.state!=='idle')"))
 g("walkTo(gates()[0]);for(let i=0;i<60*40&&!modal&&!hero.dead;i++)tick(1/60)");assert.ok(g('modal&&!hero.dead'),'cannot leave');g('passGate(0)');assert.equal(g('world.id'),0)
}
// 7. Difficulty of the guard: impossible at level 10, a rare hero of level 30 wins in front.
for(const way of ['фронт, найближчий','фронт, до мага','бічний хід, до мага'])for(const quality of [2,4])for(let seed=0;seed<4;seed++)assert.ok(!fight({lv:10,difficulty:0,quality,way,seed}).win)
for(let seed=0;seed<4;seed++)assert.ok(fight({lv:30,difficulty:0,quality:2,way:'фронт, найближчий',seed}).win)
console.log('combat passed')
