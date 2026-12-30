// CORE-07.2. The spatial index must answer exactly what a walk through the whole list answers.
const {load,seeded}=require('./runtime.js'),{world}=require('../tools/world/synthetic.cjs'),assert=require('node:assert/strict')
const SEARCH='?art=light&world=west&ux=hud&view=free&march=1&lv=30'

// ---- Obstacles, on the largest synthetic world.
{
 const g=world({area:9,foes:0})
 const bad=g(`(()=>{let bad=0
  const old=(x,y)=>x<worldLeft(y)||x>worldRight(0)||y<worldTop(x)||y>365||!inHalls(x,y)||wet(x,y)||solids.some(([a,b,r])=>(x-a)**2+(y-b)**2<(r+3)**2)
  for(let i=0;i<20000;i++){const x=west.left-50+rand()*(-west.left+500),y=west.top-50+rand()*(500-west.top);if(blocked(x,y)!==old(x,y))bad++}
  // Right at the edges of trees, where an error of the index would show first.
  for(const [a,b,r] of solids)for(let i=0;i<8;i++){const w=i*Math.PI/4,l=r+3+(i%2?.01:-.01),x=a+l*Math.cos(w),y=b+l*Math.sin(w);if(blocked(x,y)!==old(x,y))bad++}
  return bad})()`)
 assert.equal(bad,0,'blocked() agrees with the full list')
 const box=g(`(()=>{let bad=0
  for(let i=0;i<4000;i++){const x=west.left+rand()*-west.left,y=west.top+rand()*(365-west.top),X=x+rand()*280-140,Y=y+rand()*280-140
   const l=Math.min(x,X),r=Math.max(x,X),t=Math.min(y,Y),b=Math.max(y,Y),near=solidsIn(x,y,X,Y)
   const must=solids.filter(o=>D(o[0]-clamp(o[0],l,r),o[1]-clamp(o[1],t,b))<o[2])
   if(must.some(o=>!near.includes(o))||new Set(near).size!==near.length)bad++
   const at=near.map(o=>solids.indexOf(o));if(at.some((n,k)=>k&&n<at[k-1]))bad++}
  return bad})()`)
 assert.equal(box,0,'a box query misses nothing, repeats nothing and keeps the order')
 assert.equal(g('ground.built'),1,'the squares are filled once, not at every question')
 // Any change of the list is noticed: put in, taken out, replaced one for one.
 g('var spot=[-3000,-1500,20]')
 g('solids.push(spot)');assert.equal(g('blocked(-3000,-1500)'),true)
 g('solids.splice(solids.indexOf(spot),1,[-3300,-1500,20])')
 assert.equal(g('blocked(-3300,-1500)'),true)
 assert.equal(g('solidsAt(-3000,-1500).includes(spot)'),false,'a replaced obstacle is gone although the count is the same')
 assert.equal(g('new Set([[-9000,-9000],[-8999,3000],[9000,-9000],[-1,100],[0,0],[0,-1]].map(([a,b])=>square(Math.floor(a/96),Math.floor(b/96)))).size'),6)
}
// ---- Bodies.
{
 const g=world({area:4,foes:400})
 g('hero.x=-1500;hero.y=-600')
 const bad=g(`(()=>{let bad=0,part=0
  for(let n=0;n<90;n++){tick(1/30);musterBodies()
   for(let i=0;i<20;i++){const u=mobs[Math.floor(rand()*mobs.length)],r=20+rand()*90,near=bodiesNear(u.x,u.y,r)
    if(near===mobs)bad++;part+=near.length
    if(mobs.some(o=>!o.dead&&D(o.x-u.x,o.y-u.y)<r&&!near.includes(o)))bad++
    const at=near.map(o=>mobs.indexOf(o));if(at.some((v,k)=>k&&v<=at[k-1]))bad++}}
  return [bad,part/1800]})()`)
 assert.equal(bad[0],0,'a search for bodies misses nobody and keeps the order of the list')
 assert(bad[1]<40,'and looks at few of them: '+bad[1])
 // Whoever rises or reappears at home in the middle of a tick is seen by the others at once.
 g('var fallen=mobs.find(m=>!m.western);fallen.dead=5;musterBodies();fallen.dead=0')
 assert.equal(g('bodiesNear(fallen.x,fallen.y,40).includes(fallen)'),false)
 g('standClear(fallen)');assert.equal(g('bodiesNear(fallen.x,fallen.y,40).includes(fallen)'),true,'a raised one is found')
 g("fallen.state='home';fallen.homeTime=20;fallen.x+=300;musterBodies();move(fallen,fallen.home,.01)")
 assert.equal(g('bodiesNear(fallen.x,fallen.y,40).includes(fallen)&&fallen.x===fallen.home[0]'),true,'the one who came back home is found there')
}
// ---- The same game, step by step, with the index and without it.
const print=`JSON.stringify([hero.x,hero.y,hero.hp,s.k,fx.length,mobs.map(u=>[u.x,u.y,u.hp,u.state,u.intent,u.cd,u.wind,u.dead,u.walk])])`
function twins(name,make,drive,ticks){
 const [a,b]=[Infinity,-1].map(few=>{const g=make();g('space.few='+few);return g})
 let moved=0
 for(let i=0;i<ticks;i++){
  for(const g of [a,b])g(`(${drive})(${i});tick(1/60)`)
  if(i%30)continue
  const [p,q]=[a(print),b(print)]
  assert.equal(q,p,name+': differs at tick '+i);moved++
 }
 return [a,moved]
}
const real=()=>{const g=load({search:SEARCH,random:seeded(77)});g('hide();crossing.paused=false;collectDrop=()=>{};var full=calc;calc=(...a)=>Object.assign(full(...a),{hp:1e6});hero.hp=1e6');return g}
{
 // Through the pass, into the wolves, over the bridge and west among the patrols.
 const [g]=twins('real map',real,"i=>{if(i%240===0){const p=[[0,-300],[world.pack.x,world.pack.y],[-420,-560],[-900,-600],[-1300,-560]][i/240%5];hero.x=p[0];hero.y=p[1]}if(i%120===60)walkTo({x:hero.x-90,y:hero.y+20})}",2400)
 assert(g('s.k')>0,'the twins have really fought')
}
twins('crowded world',()=>world({area:4,foes:300,seed:5}),"i=>{if(!i){hero.x=-1500;hero.y=-600}if(i%200===0)walkTo({x:hero.x-150,y:hero.y})}",900)
{
 // Caves: narrow halls, a raiser, replaced lists of obstacles and enemies.
 const cave=()=>{const g=real();g("s.lv=20;s.quests={book:2};clearRubble();var gate=gates().find(g=>g.to===2);hero.x=gate.x;hero.y=gate.y+40;passGate(2);hide()");return g}
 const [g]=twins('caves',cave,"i=>{if(i%300===0){const t=mobs.filter(m=>!m.dead)[i/300%5];if(t){hero.x=t.x+45;hero.y=t.y}}}",1800)
 assert(g('s.k')>0)
 g('comeOut()');assert.equal(g('blocked(solids[0][0],solids[0][1])'),true,'the obstacles of the surface are back')
}
console.log('Spatial index: same answers and the same game as the full lists')
