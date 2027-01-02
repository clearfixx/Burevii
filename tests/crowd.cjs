// CORE-07.3. Far enemies are thought about seldom, and the player can never tell.
const {load,seeded}=require('./runtime.js'),{world}=require('../tools/world/synthetic.cjs'),assert=require('node:assert/strict')
const make=o=>{const g=world({area:9,foes:600,...o});g('hero.x=-1500;hero.y=-600;var near=(a,b,e)=>Math.abs(a-b)<=e');return g}
const run=(g,sec,each='')=>g(`for(let i=0;i<${Math.round(sec*60)};i++){tick(1/60);${each}}`)
const allAwake="rally=()=>{for(const u of mobs)u.lag=u.tier=0;Object.assign(crowd,{list:mobs,size:mobs.length,at:time,near:mobs,due:mobs,pack:mobs.filter(u=>u.pack)})}"

// ---- Today's maps: everybody awake, always.
{
 const g=load({smallMap:true,search:'?journey=1',random:seeded(3)});g('hide();crossing.paused=false');run(g,2)
 assert.equal(g('crowded()'),false);assert.equal(g('crowd.near===mobs&&crowd.due===mobs'),true)
 assert.equal(g('mobs.every(u=>!u.lag&&!u.tier)'),true)
}
// ---- Few are awake; those near always are.
{
 const g=make();run(g,1)
 const r=JSON.parse(g(`(()=>{let near=0,miss=0,served=0,twice=0;for(let i=0;i<120;i++){hero.x-=2;tick(1/60);near+=crowd.near.length;served+=crowd.served
  for(const u of mobs)if(D(u.x-hero.x,u.y-hero.y)<pace.near-40&&!crowd.near.includes(u))miss++
  if(new Set(crowd.due).size!==crowd.due.length)twice++}
  return JSON.stringify({near:near/120,served:served/120,miss,twice})})()`))
 assert.equal(r.miss,0,'everyone near acts on every tick');assert.equal(r.twice,0,'nobody is served twice in a tick')
 assert(r.near<200&&r.served<60,'most of 600 sleep: '+JSON.stringify(r))
 // A wide screen widens the circle.
 g('W=3840;H=2160;Z=1');run(g,.5)
 assert.equal(g('mobs.every(u=>D(u.x-hero.x,u.y-hero.y)>D(W,H)/2/Z+100||crowd.near.includes(u))'),true,'nobody on the screen is ever slowed down')
}
// ---- No jumps, no doubles, nobody lost, while the hero rushes about, fights and teleports for three minutes.
{
 const g=make({foes:800,seed:3})
 g('var was=mobs.map(u=>[u.x,u.y,u.dead]),all=[...mobs],worst=0,jumps=0,back=0,deep=0')
 g(`var watch=()=>{for(let i=0;i<mobs.length;i++){const u=mobs[i],w=was[i],d=D(u.x-w[0],u.y-w[1])
   if(w[2]&&!u.dead)back++ // rises at home, by the old rules
   else if(u.spawn>.78)back++ // the old rule of a blocked way home
   else{if(d>worst)worst=d;if(d>20)jumps++}
   w[0]=u.x;w[1]=u.y;w[2]=u.dead}}`)
 for(let k=0;k<18;k++){
  g(`{const t=mobs[${(k*97)%800}];hero.x=t.x+45;hero.y=t.y;goal=null}`);run(g,4,'watch()')
  g('walkTo({x:hero.x-500,y:hero.y})');run(g,6,'watch()')
 }
 assert(g('s.k')>5,'there was a real fight: '+g('s.k'))
 assert.equal(g('jumps'),0,'no enemy jumps; longest step '+g('worst'))
 assert(g('worst')<=20)
 assert.equal(g('mobs.length===all.length&&all.every((u,i)=>mobs[i]===u)&&new Set(mobs).size===mobs.length'),true,'the same enemies in the same places of the list')
 // Left alone, everybody calms down, goes home and lies down.
 g('hero.x=0;hero.y=200;goal=null');run(g,60)
 assert.equal(g('mobs.filter(u=>!u.dead&&!atRest(u)).length<=mobs.length*.01'),true,'the chase is over: '+g("mobs.filter(u=>!u.dead&&!atRest(u)).length"))
 assert.equal(g('mobs.every(u=>u.dead||u.hp===u.max)'),true,'and wounds are closed')
}
// ---- Wounds, recovery and graves of the sleepers run by the clock.
{
 const g=make();run(g,1)
 g('var u=mobs.filter(m=>m.western&&D(m.x-hero.x,m.y-hero.y)>1500&&!m.dead)[0];u.hp=u.max*.2;u.cd=1.5;u.fury=9')
 run(g,5);assert(g('near(u.hp,u.max*.6,u.max*.03)'),'heals 8% a second asleep');assert.equal(g('u.cd'),0);assert.equal(g('u.fury'),9)
 run(g,6);assert.equal(g('u.hp===u.max&&u.fury===0'),true)
 // Killed next to the hero, who leaves at once.
 g('var v=mobs.filter(m=>m.western&&!m.dead).sort((a,b)=>D(a.x-hero.x,a.y-hero.y)-D(b.x-hero.x,b.y-hero.y))[0];v.home=[v.x,v.y];hero.x=v.x+40;hero.y=v.y')
 run(g,.1);const k=g('s.k'),gold=g('s.gold')
 g('hit(hero,v,1e6)');const xp=g('[s.k,s.xp,s.gold]').join();assert.equal(g('s.k'),k+1);assert(g('s.gold')>gold)
 g('var t0=time,delay=v.delay,up=0,rises=0;hero.x=0;hero.y=200;goal=null')
 run(g,g('delay')-1,'if(!v.dead)rises++');assert.equal(g('rises'),0,'he does not rise early');assert.equal(g('v.tier'),2,'his grave sleeps')
 run(g,2,'if(!v.dead&&!up)up=time');assert(g('near(up-t0,delay,.3)'),'he rises on time: '+g('up-t0')+' for '+g('delay'))
 assert.equal(g('v.hp===v.max&&v.x===v.home[0]&&v.y===v.home[1]&&!v.state?.match(/fight|chase/)'),true,'whole, at home, calm')
 assert.equal(g('[s.k,s.xp,s.gold]').join(),xp,'nothing more is paid for the same enemy')
 // Coming back before the time finds the grave, not the enemy.
 g('hero.x=v.x+40;hero.y=v.y');run(g,.1);g('hit(hero,v,1e6);hero.x=0;hero.y=200');run(g,3);g('hero.x=v.x+40;hero.y=v.y');run(g,1)
 assert.equal(g('v.dead>0'),true);assert(g('near(v.dead,v.delay-4,.4)'),'the clock did not restart: '+g('v.dead'))
}
// ---- The respawn mark carries the place in the list, asleep or not.
{
 const store={},g=make();run(g,.2)
 g('var n=7;hero.x=mobs[n].x+40;hero.y=mobs[n].y');run(g,.1);g('hit(hero,mobs[n],1e6)')
 assert.equal(g("Object.keys(s.down).join()"),'0:knight@-209,-912')
}
// ---- A patrol stops when out of care and goes on from the same spot.
{
 const g=make();run(g,6)
 g("var p=mobs.filter(m=>m.route&&D(m.x-hero.x,m.y-hero.y)<400)[0]");run(g,3)
 g('hero.x=0;hero.y=200;goal=null');run(g,.1)
 const at=g('[p.x,p.y,p.leg]').join();run(g,30)
 assert.equal(g('p.tier'),2);assert.equal(g('[p.x,p.y,p.leg]').join(),at,'nobody walked him while asleep')
 g('hero.x=p.x+430;hero.y=p.y;var from=[p.x,p.y],legs=new Set()');run(g,.1)
 assert(g('D(p.x-from[0],p.y-from[1])')<8);run(g,20,'legs.add(p.leg)');assert(g('legs.size')>=2,'and the round goes on')
 // In the ring he walks as fast as next to the hero.
 const way=x=>{g(`hero.x=p.home[0]+${x};hero.y=p.home[1];var road=0,px=p.x,py=p.y`);run(g,20,'road+=D(p.x-px,p.y-py);px=p.x;py=p.y');return g('road')}
 const close=way(430),ring=way(800);assert.equal(g('p.tier'),1);assert(Math.abs(ring/close-1)<.15,'pace of a patrol out of sight: '+ring+' against '+close)
}
// ---- A band rises together even if one of them stands beyond the circle.
{
 const g=make();run(g,1)
 g(`var pair=mobs.filter(m=>m.band&&D(m.x-hero.x,m.y-hero.y)>1500).slice(0,1).flatMap(m=>mobs.filter(o=>o.band===m.band)),[a,b]=pair
  b.route=null;b.x=b.home[0]=a.x-700;b.y=b.home[1]=a.y;a.route=null;a.home=[a.x,a.y];b.state=a.state='idle'
  for(let i=0;i<40&&blocked(b.x,b.y);i++){b.x-=20;b.home[0]=b.x}`)
 run(g,1);g('hero.x=a.x+50;hero.y=a.y;goal=null;var woke=false');run(g,1,"woke||=b.state==='chase'||b.state==='home'")
 assert.equal(g('woke'),true,'the far one hears the call')
}
// ---- Left in the middle of a chase: goblins find the way home by short steps, forest dwellers by long ones, both at their usual pace.
{
 const g=make();run(g,1)
 g(`var nearest=f=>mobs.filter(m=>!m.dead&&f(m)).sort((a,b)=>D(a.x-hero.x,a.y-hero.y)-D(b.x-hero.x,b.y-hero.y))[0]
  var gob=nearest(m=>m.route);hero.x=gob.x+45;hero.y=gob.y;goal=null`);run(g,.5)
 g('hero.x=0;hero.y=200;var slack=0,some=0');run(g,3,"if(i>1)for(const u of mobs)if(!u.western&&!u.dead&&(u.state==='home'||u.state==='chase')){some++;if(!crowd.near.includes(u))slack++}")
 assert.equal(g('slack'),0);assert(g('some')>30,'somebody was on the way home: '+g('some'))
 const walk=far=>{g("hero.x=-1500;hero.y=-600;var boar=mobs.filter(m=>m.western&&m.kind==='boar'&&!m.dead&&Math.abs(m.home[1]+755)>250&&openWay(m.home[0],m.home[1],m.home[0]-140,m.home[1])&&mobs.every(o=>o===m||D(o.x-m.home[0]+70,o.y-m.home[1])>130))[0]")
  g(`Object.assign(boar,{x:boar.home[0]-140,y:boar.home[1],intent:'retreat',waypoint:null,wind:0,swing:0});hero.x=boar.home[0]+${far};hero.y=boar.home[1];crowd.seen=-1;var t0=time,done=0`)
  run(g,6,'if(!done&&D(boar.x-boar.home[0],boar.y-boar.home[1])<3)done=time-t0');return g('done')}
 const close=walk(400),ring=walk(900);assert(close>1&&Math.abs(ring-close)<.25,'way home '+close+' s next to the hero, '+ring+' s out of sight')
}
// ---- Pushed over the edge of his land, he comes back without swinging farther and farther.
{
 const g=make();g('hero.x=0;hero.y=200')
 g(`var [u,o]=mobs.filter(m=>m.route);var X=-3000,Y=-1700;for(let i=0;i<400&&!openWay(X-60,Y-60,X+60,Y+120);i++)X-=13
  for(const m of mobs)if(m!==u&&m!==o)m.dead=99
  Object.assign(u,{x:X+13,y:Y,route:null,state:'home',homeTime:0,home:[X,Y+80],land:[-6854,-4295,X,365]});Object.assign(o,{x:X-12,y:Y+18})
  scatterBodies();var most=0;for(let i=0;i<40;i++){const x=u.x,y=u.y;move(u,u.home,1/60);if(i>1)most=Math.max(most,D(u.x-x,u.y-y))}`)
 assert(g('most')<5,'steps at the edge stay steps: '+g('most'))
}
// ---- A mage out of sight goes on raising his fallen, one every ten seconds, and only his own.
{
 const g=make();run(g,1)
 g(`var pair=mobs.filter(m=>m.band&&D(m.x-hero.x,m.y-hero.y)>1500).slice(0,1).flatMap(m=>mobs.filter(o=>o.band===m.band)),[mage,mate]=pair;mage.raiser=true
  mobs.length--;mate.raisable=true;mate.dead=40;mate.hp=0;var other=mobs.find(m=>m.band&&m.band!==mage.band&&m.tier===2);other.raisable=true;other.dead=40;other.hp=0;var up=0,t0=time`)
 run(g,15,'if(!mate.dead&&!up)up=time')
 assert(g('near(up-t0,rules.raise,.3)'),'raised after '+g('up-t0'));assert.equal(g('mate.raised&&mate.hp===mate.max&&other.dead>20'),true)
}
// ---- Into the caves and out again: the crowd outside waits, its clocks run once.
{
 const g=make();g("s.lv=20;s.quests={book:2};clearRubble()");run(g,.5)
 g('var w=mobs.find(m=>m.western);hero.x=w.x+40;hero.y=w.y');run(g,.1);g('hit(hero,w,1e6)')
 const left=g('w.dead');g("var gate=gates().find(g=>g.to===2);hero.x=gate.x;hero.y=gate.y+40;passGate(2);hide();var outer=outside.mobs")
 assert.equal(g('crowded()'),false);run(g,5);assert.equal(g('crowd.near===mobs'),true)
 g('comeOut()');run(g,.5)
 assert.equal(g('mobs===outer&&crowded()'),true)
 const now=g('w.dead');assert(Math.abs(left-5.6-now)<.5,'five seconds below are five seconds above: '+left+' → '+now)
}
// ---- A fight goes exactly as if the whole world were awake.
for(const seed of [1,2,3]){
 const [a,b]=[false,true].map(full=>{const g=make({foes:300,seed});if(full)g(allAwake)
  g("var c0=mobs.filter(m=>m.x<-900&&m.x>-2600).map(m=>[mobs.filter(o=>D(o.x-m.x,o.y-m.y)<240).length,m]).sort((a,b)=>b[0]-a[0])[0][1];hero.x=c0.x+40;hero.y=c0.y")
  run(g,25);return JSON.stringify(g('[hero.hp,s.k,s.xp,...mobs.filter(u=>D(u.x-hero.x,u.y-hero.y)<350).flatMap(u=>[u.x,u.y,u.hp,u.dead,u.cd])]').map(x=>Math.round((x||0)*1e6)/1e6))})
 assert.equal(a,b,'seed '+seed)
}
console.log('Crowd: near ones act always, sleepers lose no time, nobody jumps, doubles or pays twice')
