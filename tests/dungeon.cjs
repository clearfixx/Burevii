// CORE-06. Run with node tests/dungeon.cjs. The smith's quest, the sealed entrance, the caves and the troll mage.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0])
  .filter(f=>f!=='three.min.js'&&f!=='scene.js').map(read).join('\n')
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
const WEST='?art=light&world=west&ux=hud&view=free'
function load(search,random=seeded(7)){
  const noop=()=>{},ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>({addColorStop:noop,width:40}))}),elements={}
  const el=()=>({style:{setProperty:noop},classList:{toggle:noop},setAttribute:noop,getContext:()=>ctx,width:220,height:220,innerHTML:'',textContent:''})
  const math=Object.create(Math);math.random=random
  const env={Math:math,document:{getElementById:id=>elements[id]??=el(),createElement:el},location:{search,reload(){throw Error('no reload expected')}},URLSearchParams,localStorage:{},
    innerWidth:393,innerHeight:852,devicePixelRatio:1,performance,requestAnimationFrame:noop,console:{...console,warn:noop},scenes:0,createScene(){env.scenes++;return ()=>{}}}
  vm.createContext(env);vm.runInContext(source,env)
  const game=code=>vm.runInContext(code,env)
  game('if(crossing)crossing.paused=false')
  return Object.assign(game,{env,panel:()=>elements.panel?.innerHTML||'',hidden:()=>elements.scene?.hidden})
}
// Walks like a player: a tap, then ticks until a panel opens.
const reach=(game,target,limit=3000)=>game(`hide();hero.hp=calc().hp;walkTo(${target});for(let i=0;i<${limit}&&!modal;i++)tick(1/60);modal`)
const calm=game=>game('for(const m of mobs)m.dead=1e6')

// 1. Below level 10 nothing has changed: the smith forges, the old man digs, the way is shut.
{
  const game=load(WEST+'&lv=9');calm(game)
  assert.equal(game('bookEntry()'),null);assert.equal(game('fieldEntries().length'),2)
  assert.ok(reach(game,"people.find(p=>p.role==='smith')"));assert.match(game.panel(),/Обери споряджену/)
  game('hide();hunterTalk()');assert.match(game.panel(),/пастки/);assert.equal(game('bookStage()'),0)
  game('hide();diggerTalk()');assert.match(game.panel(),/Приходь пізніше/)
  assert.equal(game('gates().length'),0);assert.ok(game('blocked(sealedGate[0],sealedGate[1]+30)'))
  game('setBook(2)');assert.equal(game('gates().length'),0,'the clue alone does not open it below level 10')
}
// 2. The whole errand on foot, in order.
{
  const game=load(WEST+'&lv=10');calm(game)
  const smith="people.find(p=>p.role==='smith')",hunter="people.find(p=>p.role==='hunter')",door='gates().find(g=>g.to===2)'
  assert.equal(game('scenes'),1);assert.equal(game('fieldEntries().length'),3)
  // Skipping steps does not work.
  assert.ok(reach(game,hunter));assert.equal(game('bookStage()'),0)
  game('hide();returnBook();takeTome();hide()');assert.equal(game('bookStage()'),0);assert.equal(game('gates().length'),0)
  assert.ok(reach(game,smith));assert.match(game.panel(),/вкрали/);assert.match(game.panel(),/До кузні/)
  game('takeBook()');assert.equal(game('bookStage()'),1);assert.match(game.panel(),/Мирон/);assert.equal(game('gates().length'),0)
  assert.equal(game('bookEntry()[4]===people.find(p=>p.role==="hunter")'),true)
  assert.ok(reach(game,hunter));assert.equal(game('bookStage()'),2);assert.match(game.panel(),/південь від озера Тиша/)
  assert.ok(game('!blocked(sealedGate[0],sealedGate[1]+30)&&blocked(sealedGate[0],sealedGate[1]-10)'),'the pile is gone, the arch is not')
  assert.ok(reach(game,'digger'));assert.match(game.panel(),/Було важко, але я розкопав вхід\. Тепер можеш зайти\./)
  assert.ok(reach(game,door));assert.match(game.panel(),/Гоблінські нори/)
  const outsideMobs=game('mobs.length'),gold=game('s.gold')
  game("mobs[0].dead=20;hero.hp=calc().hp*.5;passGate(2)")
  assert.deepEqual([game('world.id'),game('west'),game('people.length'),game('scenes'),game.hidden()],[2,null,0,1,true])
  assert.ok(Math.abs(game('hero.hp/calc().hp')-.5)<.02,'health travels')
  game('hide();takeTome()');assert.equal(game('bookStage()'),2,'the thief is alive')
  game("for(const m of mobs)m.dead=1e6;draw(0)");assert.ok(reach(game,'tome'));assert.equal(game('bookStage()'),3)
  game("hide();fieldJournal()");assert.match(game.panel(),/Віднеси книгу/);game('showMap(0,true)');assert.doesNotMatch(game.panel(),/undefined|NaN/)
  assert.ok(reach(game,'gates()[0]'));game('passGate(0)')
  assert.deepEqual([game('world.id'),game('!!west'),game('mobs.length'),game('people.length'),game('boxes.length'),game('scenes'),game.hidden()],[0,true,outsideMobs,5,6,1,false])
  assert.ok(game('mobs[0].dead')<20&&game('!blocked(hero.x,hero.y)'),'time went on outside')
  assert.ok(reach(game,smith));game('s.xp=0;returnBook();returnBook()')
  assert.equal(game('bookStage()'),4);assert.equal(game('s.gold'),gold+200);assert.equal(game('s.xp'),game('Math.round(need()*.1)'))
  assert.ok(reach(game,smith));assert.match(game.panel(),/Обери споряджену/);assert.equal(game('bookEntry()[4]'),null)
  game('hide()');assert.ok(reach(game,door),'the caves stay open')
}
// 3. Reaching level 10 calls the hero; the page load of a finished quest keeps the way open.
{
  const game=load(WEST+'&lv=9');game('gain(need())');assert.match(game('msg'),/Данило/);assert.equal(game('s.lv'),10)
  assert.ok(game("fieldEntries()[2][1]===200"))
}
// 4. The caves: every place reachable, nobody in a wall, halls that do not touch are farther apart than a blow.
{
  const game=load('?preview=3&lv=10')
  for(const [n,x,y,line] of game("[...mobs.map(m=>[m.name,m.x,m.y,0]),...boxes.map(b=>['chest',b.x,b.y,1]),['tome',tome.x,tome.y,1],...world.routes.map(r=>[r[0],...r[2],0])]")){
    if(!line)assert.ok(game(`!blocked(${x},${y})`),n)
    const d=game(`[hero.x,hero.y]=world.home;walkTo({x:${x},y:${y},line:true});var p=goal,l=p;while(p.next){l=p;p=p.next};D(l.x-(${x}),l.y-(${y}))`)
    assert.ok(d<75,n+' unreachable '+d)
  }
  const h=game('world.halls');let near=0
  for(let i=0;i<h.length;i++)for(let j=i+1;j<h.length;j++){
    const dx=Math.max(0,h[i][0]-h[j][2],h[j][0]-h[i][2]),dy=Math.max(0,h[i][1]-h[j][3],h[j][1]-h[i][3]),d=Math.hypot(dx,dy)
    if(d>0){assert.ok(d+28>=70,'blow through a wall '+i+' '+j+' '+d);near++}
  }
  assert.ok(near>5)
  assert.ok(!game('clearSight(0,-700,-280,-700)')&&game('clearSight(0,-700,0,-500)'))
  // Hero and pursuers never leave the halls.
  game("hero.hp=1e9;const real=calc;calc=(...a)=>Object.assign(real(...a),{hp:1e9});var out=0;for(const dir of ['KeyW','KeyA','KeyD','KeyS','KeyA','KeyW','KeyD'])for(let i=0;i<500;i++){keys={[dir]:1,[i%90<40?'KeyW':'KeyD']:1};tick(1/60);if(!inHalls(hero.x,hero.y,13))out++;for(const m of mobs)if(!m.dead&&!inHalls(m.x,m.y,13))out++}")
  assert.equal(game('out'),0)
}
// 5. The troll mage raises exactly one goblin every ten seconds, trolls stay down, raised goblins pay nothing.
{
  const game=load('?preview=3&lv=10')
  game(`[hero.x,hero.y]=world.home;const band=mobs.filter(m=>m.band==='trolls'),goblins=band.filter(m=>m.raisable),troll=band.find(m=>m.kind==='troll'),mage=band[0]
    drop=()=>{};for(const m of [...goblins,troll]){hit(hero,m,1e9);m.reward=0};var xp=s.xp,kills=s.k,log=[],t=0
    const step=n=>{for(let i=0;i<n*60;i++){const a=goblins.filter(m=>!m.dead).length;tick(1/60);t+=1/60;if(goblins.filter(m=>!m.dead).length>a)log.push(t)}}
    step(35)`)
  const log=game('log');assert.equal(log.length,3);log.forEach((x,i)=>assert.ok(Math.abs(x-10*(i+1))<.1,'raised at '+x))
  assert.ok(game('troll.dead>200')&&game('goblins.every(m=>m.hp===m.max)'))
  game('for(const m of goblins)hit(hero,m,1e9)');assert.deepEqual([game('s.xp'),game('s.k')],[game('xp'),game('kills')])
  assert.ok(game('goblins.every(m=>!m.reward&&!pendingDrops.length)'))
  // Mid-chant death of the mage stops it for good, and the whole guard returns only with its own clock.
  game('step(7);hit(hero,mage,1e9);mage.reward=0;log=[];step(60)');assert.deepEqual([...game('log')],[]);assert.ok(game('mage.dead>200'))
}
// 6. Walls hide the hero; the guard comes together.
{
  const game=load('?preview=3&lv=10')
  game("hero.x=-268;hero.y=-740;for(let i=0;i<30;i++)tick(1/60)");assert.ok(game("mobs.filter(m=>m.band==='trolls').every(m=>m.state==='idle')"))
  game("const g=mobs.find(m=>m.raisable);g.home=[-60,-890];g.x=-60;g.y=-890;hero.x=-205;hero.y=-890;for(let i=0;i<5;i++)tick(1/60)");assert.ok(game("D(g.x-hero.x,g.y-hero.y)<150&&g.state==='idle'"),'seen through the wall')
  game("hero.x=20;hero.y=-800;for(let i=0;i<5;i++)tick(1/60)");assert.ok(game("mobs.filter(m=>m.band==='trolls').every(m=>m.state!=='idle')"))
}
// 7. Difficulty: the errand suits level 10, the trolls do not.
function fight(lv,pick,seed,quality=2){
  const game=load('?preview=3&lv='+lv,seeded(seed))
  game(`s.k=5;for(const o of s.eq){o.q=${quality};o.n=Math.round(itemPower(s.lv)*rules.item.quality[${quality}])};drop=()=>{};gain=()=>{};mobs=mobs.filter(${pick});var t=0,low=1,max=calc().hp;hero.hp=max;hero.spawn=0
    ;[hero.x,hero.y]=mobs[0].raiser?[120,-870]:[mobs[0].x+(mobs[0].x>0?-50:50),mobs[0].y]
    while(!hero.dead&&t<300&&mobs.some(m=>!m.dead)){const n=mobs.filter(m=>!m.dead).sort((a,b)=>D(a.x-hero.x,a.y-hero.y)-D(b.x-hero.x,b.y-hero.y))[0]
      keys={};if(D(n.x-hero.x,n.y-hero.y)>66){keys[n.x>hero.x?'KeyD':'KeyA']=1;keys[n.y>hero.y?'KeyS':'KeyW']=1};tick(1/60);t+=1/60;low=Math.min(low,hero.hp/max)}`)
  return {win:!game('hero.dead')&&game('mobs.every(m=>m.dead)'),low:game('low')}
}
{
  const rate=(lv,pick,q,n=14)=>{const l=Array.from({length:n},(_,i)=>fight(lv,pick,i*7919+13,q));return [l.filter(x=>x.win).length/n,l.reduce((a,x)=>a+x.low,0)/n]}
  const thieves="m=>m.band==='thieves'",guard="m=>m.band==='trolls'"
  assert.equal(rate(10,thieves,2)[0],1);assert.equal(rate(10,"m=>m.kind==='troll'&&!m.band",2)[0],1)
  for(const q of [0,2,4])assert.equal(rate(10,guard,q)[0],0,'level 10 beats the trolls with quality '+q)
  assert.equal(rate(24,guard,2)[0],1)
  console.log('troll guard, wins at 14 / 16 / 20 with good gear:',[14,16,20].map(l=>Math.round(100*rate(l,guard,2)[0])+' %').join(' / '))
}
// 8. Death inside brings the hero to the cave entrance.
{
  const game=load('?preview=3&lv=10');game("hit(mobs[0],hero,1e9);for(let i=0;i<200;i++)tick(1/60)")
  assert.deepEqual([game('hero.x'),game('hero.y'),game('world.id')],[0,250,2])
}
console.log('dungeon passed')
