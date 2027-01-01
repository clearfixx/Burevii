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

function checkSmithServices(game){
  const html=game.panel()
  assert.match(html,/onclick="repairScreen\(\)"/)
  assert.match(html,/onclick="viewOffer\('forge',[0-5]\)"/)
}

// 1. Below level 10 nothing has changed: the smith forges, the old man digs, the way is shut.
{
  const game=load(WEST+'&lv=9');calm(game)
  assert.equal(game('bookEntry()'),null);assert.equal(game('fieldEntries().length'),2)
  assert.ok(reach(game,"people.find(p=>p.role==='smith')"));checkSmithServices(game)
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
  assert.ok(reach(game,smith));checkSmithServices(game);assert.equal(game('bookEntry()[4]'),null)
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
function fight(lv,pick,seed,quality=2,drinks=false){
  const game=load('?preview=3&lv='+lv,seeded(seed))
  game(`s.k=5;for(const o of s.eq){o.q=${quality};o.n=Math.round(itemPower(s.lv)*rules.item.quality[${quality}])};drop=()=>{};gain=()=>{};mobs=mobs.filter(${pick});var t=0,low=1,max=calc().hp;hero.hp=max;hero.spawn=0
    ;[hero.x,hero.y]=mobs[0].raiser?[120,-870]:[mobs[0].x+(mobs[0].x>0?-50:50),mobs[0].y]
    while(!hero.dead&&t<300&&mobs.some(m=>!m.dead)){const n=mobs.filter(m=>!m.dead).sort((a,b)=>D(a.x-hero.x,a.y-hero.y)-D(b.x-hero.x,b.y-hero.y))[0]
      keys={};if(D(n.x-hero.x,n.y-hero.y)>66){keys[n.x>hero.x?'KeyD':'KeyA']=1;keys[n.y>hero.y?'KeyS':'KeyW']=1};if(${drinks}&&t===0){s.eq[6]=makeBelt();s.potions=Array(s.eq[6].n).fill(bestPotion(s.lv));s.potion=s.potions[0]}if(${drinks}&&hero.hp<max*.55)usePotion();tick(1/60);t+=1/60;low=Math.min(low,hero.hp/max)}`)
  return {win:!game('hero.dead')&&game('mobs.every(m=>m.dead)'),low:game('low')}
}
{
  const rate=(lv,pick,q,n=14,drinks)=>{const l=Array.from({length:n},(_,i)=>fight(lv,pick,i*7919+13,q,drinks));return [l.filter(x=>x.win).length/n,l.reduce((a,x)=>a+x.low,0)/n]}
  const thieves="m=>m.band==='thieves'",guard="m=>m.band==='trolls'"
  assert.equal(rate(10,thieves,2)[0],1);assert.equal(rate(10,"m=>m.kind==='troll'&&!m.band",2)[0],1)
  for(const q of [0,2,4])assert.equal(rate(10,guard,q)[0],0,'level 10 beats the trolls with quality '+q)
  assert.equal(rate(24,guard,2,14,true)[0],1,'at level 24, with the belt and the flasks of that level')
  console.log('troll guard, wins at 14 / 16 / 20 with good gear:',[14,16,20].map(l=>Math.round(100*rate(l,guard,2)[0])+' %').join(' / '))
}
// 8. Death inside brings the hero to the cave entrance.
{
  const game=load('?preview=3&lv=10');game("hit(mobs[0],hero,1e9);for(let i=0;i<200;i++)tick(1/60)")
  assert.deepEqual([game('hero.x'),game('hero.y'),game('world.id')],[0,250,2])
}
// 9. The wider caves. Baseline: 459 776 square units of floor on a grid of 8.
{
  const game=load('?preview=3&lv=10')
  const area=game('var floor=0;for(let x=-1200;x<=1200;x+=8)for(let y=-1600;y<=800;y+=8)if(onFloor(x,y))floor+=64;floor')
  console.log('cave floor:',area,'was 459776, x'+(area/459776).toFixed(2));assert.ok(area>=2*459776)
  assert.ok(game('world.halls.every(([a,b,c,d])=>a>=world.frame[0]+20&&b>=world.frame[1]&&c<=world.frame[2]-20&&d<=world.frame[3])'))
  // The first twelve enemies and the old chests keep their numbers: respawn marks and found chests of old heroes rely on them.
  assert.deepEqual(JSON.parse(game('JSON.stringify(world.foes.slice(0,12).map(o=>[o.name,o.x,o.y,o.band||""]))')),[
    ['Гоблін',5,-75,''],['Гоблін',-15,-235,''],['Гоблін',-278,-520,''],['Гоблін-злодій',-262,-800,'thieves'],['Гоблін',-300,-765,'thieves'],['Троль',278,-25,''],
    ['Троль-маг',150,-1115,'trolls'],['Гоблін',20,-925,'trolls'],['Гоблін',95,-905,'trolls'],['Гоблін',180,-925,'trolls'],['Троль',70,-1015,'trolls'],['Троль',215,-1015,'trolls']])
  assert.deepEqual(JSON.parse(game('JSON.stringify(boxes.slice(0,2).map(b=>[b.id,b.gold,b.x,b.y]))')),[[21,120,320,70],[22,400,295,-1140]])
  const ids=game('[...worlds.flatMap(w=>w.boxes||[]).map(b=>b.id).filter(Boolean)]');assert.equal(new Set(ids).size,ids.length);assert.ok(ids.every(i=>i>12),'pass and west own the small numbers')
  // Body room: nothing is squeezed between a prop and a wall, every standable cell is connected to the entrance.
  const lost=game(`var free=new Set(),cells=[],k=(x,y)=>x+','+y;for(let x=-880;x<=880;x+=8)for(let y=-1176;y<=360;y+=8)if(!blocked(x,y)){free.add(k(x,y))}
    cells=[[0,248]];var seen=new Set([k(0,248)]);for(let i=0;i<cells.length;i++)for(const [a,b] of [[8,0],[-8,0],[0,8],[0,-8]]){const p=[cells[i][0]+a,cells[i][1]+b],q=k(...p);if(free.has(q)&&!seen.has(q)){seen.add(q);cells.push(p)}};free.size-seen.size`)
  assert.equal(lost,0,'cut off cells')
  // Two ways round: with the direct corridor walled up the goal is still reachable.
  const detour=(wall,x,y)=>game(`var kept=world.halls;world.halls=kept.filter((h,i)=>i!==${wall});[hero.x,hero.y]=world.home;walkTo({x:${x},y:${y}});var p=goal;while(p.next)p=p.next;var r=[];p=goal;while(p.next){r=[p.x,p.y];p=p.next};world.halls=kept;D(r[0]-(${x}),r[1]-(${y}))`)
  assert.ok(detour(4,-262,-790)<40,'west ring');assert.ok(detour(9,120,-900)<40,'side door of the throne hall');assert.ok(detour(7,265,20)<40,'east ring')
}
// 10. Patrols: clear legs, movement, sight, return.
{
  const game=load('?preview=3&lv=10')
  assert.equal(game("mobs.filter(m=>m.route).length"),4)
  assert.deepEqual([...game(`mobs.filter(m=>m.route).flatMap(m=>m.route.flatMap(([x,y],i)=>{const [a,b]=m.route[(i+1)%m.route.length],[u,v]=m.offset||[0,0],bad=[];for(let k=0;k<=60;k++){const p=x+(a-x)*k/60+u,q=y+(b-y)*k/60+v;if(blocked(p,q)){bad.push([p,q].join());break}}return bad}))`)],[])
  game("var P=mobs.filter(m=>m.route),legs=P.map(()=>new Set());hero.spawn=0;for(let i=0;i<60*150;i++){tick(1/60);P.forEach((m,k)=>legs[k].add(m.leg))}")
  assert.ok(game('legs.every((l,k)=>l.size===P[k].route.length)'),'the whole loop is walked');assert.ok(game("mobs.filter(m=>!m.route).every(m=>D(m.x-m.home[0],m.y-m.home[1])<1)"),'others stand still')
  game("var g=P[0];g.leg=4;g.x=-640;g.y=-535;g.state='idle';hero.x=-640;hero.y=-640;const strong=calc;calc=(...a)=>Object.assign(strong(...a),{hp:1e9});hero.hp=1e9;for(let i=0;i<20;i++)tick(1/60)")
  assert.ok(game("g.state!=='idle'"));game("[hero.x,hero.y]=world.home;for(let i=0;i<60*25;i++)tick(1/60)");assert.ok(game("g.state==='idle'&&!blocked(g.x,g.y)"),'back on the loop')
}
// 11. Difficulty multipliers reach every enemy, old and new, once.
{
  const game=load('?preview=3&lv=30'),stats=n=>JSON.parse(game(`s.difficulty=${n};mobs.forEach(m=>fitFoe(m,true));JSON.stringify(mobs.map(m=>[m.max,m.atk,foeStats(foeKeys[m.name],s.lv).max,m.might||1]))`))
  const base=stats(0),storm=stats(2),rate=JSON.parse(game('JSON.stringify(challenge[2])'))
  assert.ok(rate.hp>1&&rate.attack>1)
  storm.forEach(([hp,atk,plain,might],i)=>{assert.equal(hp,Math.round(Math.round(plain*rate.hp)*might));assert.ok(Math.abs(atk/base[i][1]-rate.attack)<1e-9)})
}
// 12. New fights at level 10: patrols and guards of the side halls are fair, the side door does not make the trolls easy.
{
  const won=(pick,n=10,lv=10)=>Array.from({length:n},(_,i)=>fight(lv,pick,i*7919+13)).filter(x=>x.win).length/n
  const odds=Object.fromEntries(['pond','kennel','gate','bones','mine','post','nook'].map(b=>[b,won(`m=>m.band==='${b}'`)]))
  console.log('level 10, rare gear:',JSON.stringify(odds));for(const b in odds)assert.ok(odds[b]>=.9,b+' '+odds[b])
  const flank=i=>{
    const game=load('?preview=3&lv=10',seeded(i*7919+13))
    game(`s.k=5;drop=()=>{};gain=()=>{};mobs=mobs.filter(m=>m.band==='trolls');[hero.x,hero.y]=[400,-950];hero.hp=calc().hp;hero.spawn=0;var t=0;while(!hero.dead&&t<300&&mobs.some(m=>!m.dead)){const n=mobs.find(m=>m.raiser&&!m.dead)||mobs.filter(m=>!m.dead).sort((a,b)=>D(a.x-hero.x,a.y-hero.y)-D(b.x-hero.x,b.y-hero.y))[0];keys={};if(D(n.x-hero.x,n.y-hero.y)>66){keys[n.x>hero.x?'KeyD':'KeyA']=1;keys[n.y>hero.y?'KeyS':'KeyW']=1};tick(1/60);t+=1/60}`)
    return !game('hero.dead')&&game('mobs.every(m=>m.dead)')
  }
  assert.equal(Array.from({length:12},(_,i)=>flank(i)).filter(Boolean).length,0,'level 10 wins through the side door')
}
// 13. A journey saved before the caves grew: marks and chests land on the same enemies, both ways through the door work.
{
  const {load:open}=require('./runtime'),now=1e12,gear=[0,1,2,3,4,5].map(j=>({j,q:2,n:14,level:12,wear:60}))
  const hero=(o={})=>({a:[12,12,0,0,9,0],eq:gear,bag:[],storage:[],lv:12,xp:40,points:0,gold:900,k:300,deaths:2,boss:1,v:2,skills:{axe:3},found:[1,21],quests:{book:2},place:0,
    down:{'0:0':now+15e3,'2:6':now+200e3,'2:7':now+200e3,'2:3':now+60e3,'2:5':now-5e3},...o})
  for(const [stage,difficulty] of [[2,0],[3,1],[4,2]]){
    const store={'bur.hero.1':JSON.stringify(hero({quests:{book:stage},difficulty}))},game=open({store,search:'?journey=1',now})
    assert.deepEqual([game('s.lv'),game('s.gold'),game('bookStage()'),game('journeyFailed')],[12,900,stage,false])
    const door='gates().find(g=>g.to===2)'
    game(`hide();if(crossing)crossing.paused=false;for(const m of mobs)m.dead=1e6;[hero.x,hero.y]=[${door}.x,${door}.y+45];passGate(2);hide()`)
    assert.equal(game('world.id'),2)
    assert.deepEqual(JSON.parse(game('JSON.stringify(mobs.map((m,i)=>m.dead?i:-1).filter(i=>i>=0))')),[3,6,7],'only the marked ones are down')
    assert.deepEqual([game('mobs[6].raiser'),game('mobs[3].thief'),game('Math.round(mobs[6].dead)')],[true,true,200])
    assert.equal(game('foundHere()'),1);assert.equal(game("s.found.includes(boxes[0].id)"),true)
    assert.equal(game('tomeHere()'),stage===2);assert.equal(game('mobs[12].max'),game(`Math.round(foeStats('goblin',12).max*challenge[${difficulty}].hp)`))
    // One new chest, one new kill, then out and in again through a fresh page.
    game("interact(boxes.find(b=>b.id===24));hide();const g=mobs[13];globalThis.goblinPurse=coinsFrom(g);hit(hero,g,1e9);g.reward=0;hide();hero.x=0;hero.y=270;passGate(0);hide()")
    assert.deepEqual([game('world.id'),game('!!west'),game('worldLeft(0)===-2810')],[0,true,true]);assert.ok(game('!blocked(hero.x,hero.y)'))
    const saved=JSON.parse(store['bur.hero.1']);assert.ok(Object.keys(saved.down).some(k=>k.startsWith('2:goblin@'))&&saved.found.includes(24)&&saved.gold===1000+game('globalThis.goblinPurse'))
    const next=open({store,search:'?journey=1',now:now+1e3})
    next(`hide();crossing.paused=false;for(const m of mobs)m.dead=1e6;[hero.x,hero.y]=[${door}.x,${door}.y+45];passGate(2);hide()`)
    assert.ok(next('mobs[13].dead>40&&!mobs[12].dead&&s.found.includes(24)'))
  }
}
console.log('dungeon passed')
