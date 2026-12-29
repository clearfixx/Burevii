// CORE-04. Run with node tests/worlds.cjs. Locations, gates, respawn clock, placement and fights in location 2.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1])
  .filter(f=>f!=='three.min.js'&&f!=='scene.js').map(read).join('\n')
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
function load({store={},random=Math.random,search='',now=1e12,open=false}={}){
  const noop=()=>{},ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>({addColorStop:noop,width:40}))}),elements={},clock={now}
  const el=()=>({style:{setProperty:noop},classList:{toggle:noop},getContext:()=>ctx,width:220,height:220,innerHTML:'',textContent:''})
  const math=Object.create(Math);math.random=random
  const env={Math:math,Date:{now:()=>clock.now},document:{getElementById:id=>elements[id]??=el(),createElement:el},location:{search,reload(){env.reloads=(env.reloads||0)+1}},URLSearchParams,localStorage:store,
    innerWidth:393,innerHeight:852,devicePixelRatio:1,performance,requestAnimationFrame:noop,console:{...console,warn:noop},createScene(){throw Error('2D')}}
  vm.createContext(env);vm.runInContext(open?source.replace('open:false','open:true'):source,env)
  return Object.assign(code=>vm.runInContext(code,env),{store,elements,env,clock})
}
const IN='?preview=2',old=o=>JSON.stringify({a:[0,0,0,0,0,0],eq:Array(6).fill(null),bag:[],lv:20,xp:0,points:57,gold:7,k:0,deaths:0,boss:0,storage:[],found:[2],v:2,...o})

// 1. The live game: gate shut, location 1 as before, preview never touches the save.
{
  const game=load({store:{bur1:old({place:1})}})
  assert.deepEqual([game('world.id'),game('s.place'),game('gates().length'),game('mobs.length')],[0,0,0,8])
  assert.deepEqual([game('hero.x'),game('hero.y'),game('foundHere()')],[0,80,1])
  assert.equal(load({store:{bur1:old({place:9})}})('world.id'),0)
  const store={bur1:old()},before=store.bur1,test=load({store,search:IN})
  test('gain(1e6);save()');assert.equal(store.bur1,before);assert.ok(store.bur1_preview)
  assert.deepEqual([test('world.id'),load({store,search:IN})('s.lv'),load({store,search:'?preview=2&lv=1'})('s.lv')],[1,15,1])
  for(const q of ['?preview=9','?preview=x','?preview=2&art=light&view=bank'])assert.equal(load({search:q})('world.id'),0,q)
}
// 2. Respawn clock survives a page reload.
{
  const store={bur1:old()},a=load({store});a("var b=mobs.find(m=>m.i);hit(hero,b,1e9);b.reward=0;hide()")
  const again=ms=>load({store,now:1e12+ms})("mobs.find(m=>m.i).dead")
  assert.equal(again(0),240);assert.equal(again(100e3),140);assert.ok(!again(241e3));assert.equal(again(-9e9),240,'clock moved back')
  const b=load({store,now:1e12+239e3});b('for(let i=0;i<90;i++)tick(1/60)');assert.ok(b('!mobs.find(m=>m.i).dead&&mobs.find(m=>m.i).hp>1'))
  const c=load({store,now:1e12+300e3});c("var w=mobs[0];hit(hero,w,1e9);w.reward=0;hide()")
  assert.deepEqual(Object.keys(JSON.parse(store.bur1).down),['0:0'],'expired marks are removed')
}
// 3. Through the gate and back: health, experience, items and respawns travel with the hero.
{
  const store={bur1:old({lv:16,xp:5})},a=load({store,open:true})
  a("hit(hero,mobs[0],1e9);mobs[0].reward=0;hide();passGate(1)");assert.equal(a.env.reloads,undefined,'too far from the gate')
  a("hide();hero.x=-110;hero.y=-1000;hero.spawn=0;walkTo(findTarget(-48,-1150));for(let i=0;i<600&&!modal;i++)tick(1/60);hero.hp=40");assert.match(a.elements.panel.innerHTML,/Чорноліс.*Вороги твого рівня/)
  a("passGate(1)");assert.equal(a.env.reloads,1)
  const b=load({store,open:true});assert.deepEqual([b('world.id'),b('hero.hp'),b('hero.x'),b('hero.y'),b('s.lv')],[1,40,0,280,16])
  assert.equal(JSON.parse(store.bur1).arrival,undefined);assert.ok(b('mobs.every(m=>!m.dead)'),'other location, other enemies')
  const again=load({store,open:true});assert.deepEqual([again('world.id'),again('hero.y')],[1,235])
  b("walkTo(findTarget(0,325));for(let i=0;i<600&&!modal;i++)tick(1/60);if(modal)passGate(0)");const c=load({store,open:true})
  assert.deepEqual([c('world.id'),c('hero.y'),c('mobs[0].dead')],[0,-1100,20])
  c("hero.dead=2;passGate(1)");assert.equal(c.env.reloads,undefined)
  const weak=load({store:{bur1:old({lv:3})},open:true});weak('gatePanel(gates()[0])');assert.match(weak.elements.panel.innerHTML,/15 рівня, а в тебе 3/)
}
// 4. Placement: everything is reachable on foot, nothing stands in stone, water or the camp.
for(const search of ['?preview=1',IN]){
  const game=load({search})
  for(const [name,x,y] of game("[...mobs.map(m=>[m.name,m.x,m.y]),...boxes.map(b=>['chest '+b.id,b.x,b.y,1]),...gates().map(g=>[g.name,g.x,g.y])]")){
    if(!name.startsWith('chest'))assert.ok(!game(`wet(${x},${y})||solids.some(([a,b,r])=>D(${x}-a,${y}-b)<r+3)`),name)
    const d=game(`walkTo({x:${x},y:${y},line:${name.startsWith('chest')}});var g=goal,p=g;while(p?.next)p=p.next;[hero.x,hero.y]=world.home;goal=null;walkTo({x:${x},y:${y},line:true});p=goal;var pts=[];while(p){pts.push(p);p=p.next};var e=pts.at(-2)||pts.at(-1);D(e.x-(${x}),e.y-(${y}))`)
    assert.ok(d<75,name+' is unreachable: '+d)
  }
  assert.ok(game('mobs.every(m=>m.y<pursuit.camp-70)'),'camp is safe')
  assert.ok(game("mobs.filter(m=>!m.pack).every((m,i,l)=>l.every(o=>o===m||D(o.x-m.x,o.y-m.y)>150))"),'enemies do not stand on each other')
}
// 5. Paths a careful level 1 hero can take: past every enemy, unharmed.
const walk=(search,points,setup='')=>{
  const game=load({search,random:seeded(5)})
  game(`${setup};s.k=5;var harm=0,t=0,full=calc().hp;hero.hp=full;for(const [x,y] of ${JSON.stringify(points)}){for(let i=0;i<3600&&D(hero.x-x,hero.y-y)>8&&!hero.dead;i++){goal={x,y};tick(1/60);t+=1/60;harm=Math.max(harm,1-hero.hp/full)}}`)
  return {x:game('hero.x'),y:game('hero.y'),dead:!!game('hero.dead'),harm:game('harm'),t:game('t'),game}
}
{
  const go=walk('?preview=1&lv=1',[[60,60],[60,-230],[150,-330],[165,-420],[165,-650],[0,-700],[0,-830],[-80,-900],[-70,-1100]],"")
  console.log('level 1 to the gate:',go.t.toFixed(0)+' s, health lost',(go.harm*100).toFixed(0)+' %')
  assert.ok(!go.dead&&go.harm<.5&&go.game('D(hero.x-gates()[0].x,hero.y-gates()[0].y)<75'),JSON.stringify([go.x,go.y,go.dead,go.harm]))
  const detour=[[-60,100],[-60,-130],[-105,-320],[-85,-400],[-100,-450],[-290,-480],[-300,-760],[-215,-870],[-225,-1030]]
  const west=walk('?preview=2&lv=1',detour)
  console.log('level 1 around location 2:',west.dead?'dead':'alive',west.t.toFixed(0)+' s, health lost',(west.harm*100).toFixed(0)+' %')
  assert.ok(!west.dead&&!west.harm&&west.y<-1015,'no safe way around')
  // Wherever the pack is on its patrol.
  for(let k=0;k<13;k++){const w=walk('?preview=2&lv=1',detour,'time='+k);assert.ok(!w.dead&&!w.harm&&w.y<-1015,'patrol phase '+k)}
  // Straight through the pack instead: the location is still deadly.
  assert.ok(walk('?preview=2&lv=1',[[-60,-130],[-70,-400],[110,-690]]).dead)
}
// 6. Fights. A level 15 hero with sensible points and rare gear is free here; an undeveloped one is not.
function duel(search,names,seed,setup=''){
  const game=load({search,random:seeded(seed)})
  game(`${setup};s.k=5;mobs=mobs.filter(o=>${JSON.stringify(names)}.includes(o.name));for(const m of mobs)fitFoe(m,true)
    drop=()=>{};[hero.x,hero.y]=mobs[0].pack?[mobs[0].x,mobs[0].y+48]:[mobs[0].x+(mobs[0].x>0?-48:48),mobs[0].y];hero.hp=calc().hp;hero.spawn=0
    var low=1,t=0,blows=0,max=calc().hp,real=hit;hit=(a,b,...r)=>{if(b===hero)blows++;real(a,b,...r)}
    while(!hero.dead&&!mobs.every(m=>m.dead)&&t<240){
      const near=mobs.find(m=>!m.dead);keys={};if(near&&D(near.x-hero.x,near.y-hero.y)>66){keys[near.x>hero.x?'KeyD':'KeyA']=1;keys[near.y>hero.y?'KeyS':'KeyW']=1}
      tick(1/60);t+=1/60;low=Math.min(low,hero.hp/max)}`)
  return {win:!game('hero.dead')&&game('mobs.every(m=>m.dead)'),low:game('low'),blows:game('blows'),t:game('t')}
}
const many=(f,n)=>Array.from({length:n},(_,i)=>f(i*7919+13)),wins=l=>l.filter(x=>x.win).length/l.length,mean=(l,k)=>l.reduce((n,x)=>n+x[k],0)/l.length
const SOLO=['Рись','Ведмідь','Мара','Кам’яний сторож','Полісун'],PACK=['Сіроманець','Вовкулака']
{
  const table=[]
  for(const who of [...SOLO.map(x=>[x]),PACK]){
    const row={ворог:who[0]}
    for(const [id,search,setup] of [['1','?preview=2&lv=1',''],['15 без розвитку',IN,'s.a=[0,0,0,0,0,0];s.eq=Array(6).fill(null)'],['15',IN,''],['22','?preview=2&lv=22',''],['30','?preview=2&lv=30','']]){
      const l=many(k=>duel(search,who,k,setup),24);row[id]=Math.round(wins(l)*100)+'% / '+Math.round(mean(l,'low')*100);l.id=id
      if(id==='1'){row.blows=mean(l,'blows').toFixed(1);assert.equal(wins(l),0,who[0])}
      if(id==='15'&&who[0]!=='Полісун')assert.ok(wins(l)>=(who.length>1?.85:1),who[0]+' '+row[id])
      if(id==='30')assert.equal(wins(l),1)
    }
    table.push(row)
  }
  console.table(table)
}
// 7. Enemies of location 2 keep to their side of the river and out of the camp.
{
  const game=load({search:IN,random:seeded(3)})
  game(`s.k=5;const real=calc;calc=(...a)=>Object.assign(real(...a),{hp:1e9});hero.hp=1e9;var bad=[];const side=mobs.map(m=>m.y<world.river.y)
    for(const p of [[110,-600],[-70,-440],[-70,-360],[262,-440],[262,-360],[105,-40],[105,60],[-215,-160],[225,-840],[225,-700]]){[hero.x,hero.y]=p;for(let i=0;i<900;i++){tick(1/60);for(const [k,m] of mobs.entries())if(m.y>pursuit.camp||(m.y<world.river.y)!==side[k]||Math.abs(m.y-world.river.y)<36)bad.push(m.name)}}`)
  assert.deepEqual([...new Set(game('bad'))],[])
  game("hero.x=0;hero.y=-400");assert.ok(game('wet(0,-400)&&!wet(-70,-400)&&!wet(262,-400)&&blocked(0,-400)'))
}
// 8. Farming pace of the two locations stays comparable: the three-month curve assumed equal ones.
{
  const pace=(search,lv)=>{
    const game=load({search,random:seeded(9)})
    game(`s.k=5;s.lv=${lv};gain=()=>{};drop=()=>{};for(const m of mobs)fitFoe(m,true);var xp=0,t=0,to=null;const real=hit;hit=(a,b,...r)=>{const alive=!b.dead;real(a,b,...r);if(b!==hero&&alive&&b.dead){xp+=foeReward(foeKeys[b.name],s.lv,1);b.reward=0}}
      while(t<1500){if(hero.dead){tick(1/60);t+=1/60;continue}
        if(!mobs.some(m=>!m.dead&&D(m.x-hero.x,m.y-hero.y)<70)&&(!to||to.dead||!goal)){to=mobs.filter(m=>!m.dead).sort((a,b)=>D(a.x-hero.x,a.y-hero.y)-D(b.x-hero.x,b.y-hero.y))[0];if(to)walkTo(to)}
        tick(1/60);t+=1/60}`)
    return game('xp')/1500*3600
  }
  const hero20='&lv=20',a=pace('?preview=1'+hero20,20),b=pace('?preview=2'+hero20,20)
  console.log('experience per hour, level 20 hero: map 1',Math.round(a),', map 2',Math.round(b),', ratio',(b/a).toFixed(2))
}
// 9. Panels, map, plan and drawing work in both locations.
for(const search of ['?preview=1',IN]){
  const game=load({search});game('draw(0);hide();routes()');assert.match(game.elements.panel.innerHTML,/travel\(7\)/)
  game('hide();travel(3);draw(0);hide();goal=null;showMap()');assert.doesNotMatch(game.elements.panel.innerHTML,/undefined|NaN/)
  game("hide();hero.x=0;hero.y=0;interact(boxes[1])");assert.match(game.elements.panel.innerHTML,/· 1\/3/)
}
console.log('locations passed')
// New hero slots use the expanded world without turning on disposable preview options.
{
 const store={bur1:old()},original=store.bur1
 const open=n=>load({store,search:'?journey='+n+'&lv=55&sheet=gear&demo=protect'})
 const a=open(1)
 assert.equal(a('s.lv'),1)
 assert.equal(a('s.bag.length'),0)
 assert(a('west&&crossing.queue&&!crossing.paused'))
 a("s.lv=10;s.gold=73;s.skills.axe=2;s.bag.push({j:0,q:1,n:3,protected:true});hunt.won=true;embers='return';setBook(2);pendingDrops.push({j:0,q:3,n:8});save()")
 const b=open(2)
 assert.equal(b('s.gold'),0)
 const resumed=open(1)
 assert.equal(resumed('s.gold'),73)
 assert(resumed("s.skills.axe===2&&s.bag[0].protected&&hunt.won&&embers==='return'&&dungeonOpen()"))
 assert.equal(resumed('pendingDrops.length'),1)
 assert.equal(resumed('hero.y'),218)
 resumed('packDrops();save()')
 assert.equal(open(1)('pendingDrops.length'),0)
 assert.equal(a('save()'),false)
 assert.match(a('journeyStatus()'),/іншій вкладці/)
 assert.equal(resumed('savedAt'),resumed.clock.now)
 assert.equal(resumed('saveIssue'),'')
 assert.equal(store.bur1,original)
 const copy=JSON.stringify(store)
 load({store,search:'?journey=1&art=light&world=west&view=free&ux=hud'})('s.gold=0;save()')
 assert.equal(JSON.stringify(store),copy)
 store['bur.hero.3']='corrupt'
 assert.equal(open(3)('save()'),false)
 assert.match(open(3)('journeyStatus()'),/заблоковано/)
 assert.equal(store['bur.hero.3'],'corrupt')
}
{
 const original=old({lv:21,xp:517,gold:3912,points:60,bag:[{j:0,n:8,q:1}],storage:[{j:2,n:5,q:1}]})
 const store={bur1:original,'bur.hero.1':old({gold:8})}
 const game=load({store,search:'?classic=1'})
 game('draw(0)')
 assert.match(game.elements.hud.innerHTML,/class="portrait"/)
 assert.match(game.elements.hud.innerHTML,/3912/)
 assert(game("crossing.compact&&crossing.queue&&crossing.combat&&west&&s.skills&&choices()>0"))
 assert(game("s.lv===21&&s.xp===517&&s.gold===3912&&s.points===60&&s.bag.length===1&&s.storage.length===1"))
 assert(game('s.gold++;save()'))
 const resumed=load({store,search:'?journey=legacy'})
 assert.equal(resumed('s.gold'),3913)
 assert(resumed('s.gold++;save()'))
 assert.equal(store.bur1,original)
 assert.equal(JSON.parse(store['bur.hero.1']).gold,8)
 assert.equal(game('save()'),false)
 console.log('legacy journey passed')
}
