// CORE-03. Run with node tests/rules.cjs. Rules against the balance model, saves and real fights.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8')
const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/rules.json'),'utf8'))
const source=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0])
  .filter(f=>f!=='three.min.js'&&f!=='scene.js').map(read).join('\n')
function load({save='',random=Math.random,search='',full=false}={}){
  const noop=()=>{},store={bur1:save},ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>({addColorStop:noop,width:40}))}),elements={}
  const el=()=>({style:{setProperty:noop},classList:{toggle:noop},getContext:()=>ctx,width:220,height:220,innerHTML:'',textContent:''})
  const math=Object.create(Math);math.random=random
  if(full)Object.defineProperty(store,'bur1_v1',{set(){throw Error('quota')},get(){}})
  const env={Math:math,document:{getElementById:id=>elements[id]??=el(),createElement:el},location:{search},URLSearchParams,localStorage:store,
    innerWidth:393,innerHeight:852,devicePixelRatio:1,performance,requestAnimationFrame:noop,console:{...console,warn:noop},createScene(){throw Error('2D')}}
  vm.createContext(env);vm.runInContext(source,env)
  const game=(code,...args)=>{const f=vm.runInContext(code,env);return args.length?f(...args):f}
  return Object.assign(game,{store,elements})
}
const close=(a,b,id)=>assert.ok(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(b)),`${id}: ${a} / ${b}`)
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
const plain=o=>JSON.parse(JSON.stringify(o))

// 1. Same numbers as the simulator.
{
  const game=load(),stats=game('(lv,a,eq)=>{const x=heroStats(lv,a,eq);return {...x,raw:x.raw}}')
  const foe=game("(key,lv,z)=>foeStats(key,lv,z)"),blow=game('(lv,a,eq,f)=>{const h=heroStats(lv,a,eq);return [strikeDamage(h,f,false),strikeDamage(h,f,true),takenDamage(h,f,false),takenDamage(h,f,true),evasion(h,f)]}')
  expected.heroes.forEach((x,i)=>{
    const y=stats(x.lv,x.a,x.eq),e=x.stats
    for(const k of ['hp','atk','pierce','rate','speed','crit','power','block','regen','leech'])close(y[k],e[k],i+k)
    close(y.raw.armor,e.armor,i+'armor');close(y.raw.evade,e.evade,i+'evade');close(y.raw.wind,e.wind,i+'wind');close(y.raw.leechCap,e.leechCap,i+'cap')
    const b=blow(x.lv,x.a,x.eq,foe(x.key,x.lv,x.zone));assert.deepEqual([...b.slice(0,4)],[...x.strike,...x.taken],'blow '+i);close(b[4],x.dodge,i+'dodge')
  })
  for(const x of expected.foes){
    const y=foe(x.key,x.lv,x.zone),id=[x.key,x.zone,x.lv].join()
    assert.equal(y.max,x.hp,id);close(y.atk,x.atk,id);close(y.armor,x.armor,id);assert.deepEqual([y.lv,y.dodge,y.delay],[x.level,x.dodge,x.delay])
    assert.equal(game('(k,l,z)=>foeReward(k,l,z)',x.key,x.lv,x.zone),x.xp,id)
  }
  expected.need.forEach((n,i)=>assert.equal(game('experience',i+1),n,'level '+(i+1)))
  console.log('rules match the model:',expected.heroes.length,'heroes,',expected.foes.length,'enemies')
}
// 2. Old save: level, items, gold stay; points come back once; untouched backup.
{
  const item={j:0,n:21,q:4,level:19,stat:0,min:2,pre:1,post:0},gear={j:5,n:17,q:3,level:15,stat:3,min:1,pre:0,post:1,plus:2}
  const old={a:[20,9,8,7,6,7],eq:[item,null,null,null,null,gear],bag:[{j:2,n:9,q:2,level:7,pre:3,post:1}],lv:21,xp:310,points:3,gold:1234,k:412,deaths:5,boss:9,storage:[{j:1,n:5,q:0}],found:[1]}
  const raw=JSON.stringify(old),game=load({save:raw}),now=JSON.parse(game.store.bur1)
  assert.equal(game.store.bur1_v1,raw)
  assert.deepEqual(now,{...old,eq:[...old.eq,{j:6,q:0,n:4,level:1,belt:'worn'}],potions:Array(4).fill('minor'),potion:'minor',potionWait:0,a:[0,0,0,0,0,0],points:60,v:2,place:0})
  assert.equal(game('refunded'),57);assert.equal(game('modal'),true)
  game('hide();s.a[0]=5;s.points=55;save()')
  const again=load({save:game.store.bur1}),kept=JSON.parse(again.store.bur1)
  assert.equal(again('refunded'),0);assert.deepEqual([kept.a[0],kept.points],[5,55]);assert.equal(again.store.bur1_v1,undefined)
  assert.ok(game('calc().atk')>0&&game("mobs.every(m=>m.lv===21)"))
  const tight=load({save:raw,full:true});assert.deepEqual([tight('s.lv'),tight('s.points'),tight('s.gold')],[21,60,1234],'no room for a backup')
  const rich=load({save:JSON.stringify({...old,xp:1e9})});assert.equal(rich('s.xp'),rich('need()')-1,'no levels from leftover experience')
  const high=load({save:JSON.stringify({...old,lv:72,xp:900})});high('gain(1e9)');assert.equal(high('s.lv'),72,'levels above the cap stay')
  assert.equal(load({save:'{broken'})('s.lv'),1);assert.equal(load({save:'null'})('s.lv'),1)
}
// 3. Experience: 10 ordinary enemies for level 2, 100 for level 3, cap 60.
{
  const game=load();game(`var n=0;const kill=()=>{gain(foeReward('fang',s.lv));n++};while(s.lv<2)kill();var first=n;while(s.lv<3)kill();var second=n-first`)
  assert.deepEqual([game('first'),game('second'),game('s.points')],[10,100,6])
  game('s.lv=59;s.xp=0;gain(1e12)');assert.deepEqual([game('s.lv'),game('s.xp')],[60,0])
}
// 4. Items: new affixes only in their slots, item level equals the hero's, odds of ordinary and boss loot unchanged.
{
  const game=load({random:seeded(11)}),roll=game('(b,lv)=>{s.k=9;s.lv=lv;return roll(b)}'),pre=game('prefix'),post=game('suffix'),seen=new Set()
  const share={0:[.54,.31,.11,.023,.015,.002],1:[0,0,.33,.23,.32,.12],2:[.10,.35,.35,.14,.05,.01]}
  for(const b of [0,1,2]){
    const count=[0,0,0,0,0,0],N=60000
    for(let i=0;i<N;i++){
      const o=roll(b,20);count[o.q]++;assert.equal(o.level,20)
      if(o.pre!=null){assert.ok(pre[o.pre][3].includes(o.j));seen.add('p'+o.pre)}
      if(o.post!=null){assert.ok(post[o.post][3].includes(o.j));seen.add('s'+o.post)}
    }
    count.forEach((c,q)=>assert.ok(Math.abs(c/N-share[b][q])<.008,[b,q,c/N].join()))
  }
  assert.equal(seen.size,11)
  assert.equal(game("title({j:0,q:1,pre:4})"),'Стрімка сокира ловця')
}
// 5. Tempo, speed and life steal ignore attributes.
{
  const game=load(),x=plain(game('calc()')),y=plain(game('calc(s.eq,[90,90,90,90,90,90])'))
  assert.deepEqual([x.rate,x.speed,x.leech],[y.rate,y.speed,y.leech]);assert.equal(x.rate,.8);assert.ok(y.hp>x.hp&&y.atk>x.atk&&y.armor>x.armor&&y.dodge>x.dodge)
}
// 6. Real fights through tick().
function duel(setup,names,seed,seconds=240){
  const game=load({random:seeded(seed)})
  game(`${setup};s.k=5;mobs=mobs.filter(o=>${JSON.stringify(names)}.includes(o.name));for(const m of mobs)fitFoe(m,true)
    drop=()=>{};const spot=mobs[0].pack?[mobs[0].x,mobs[0].y+48]:[mobs[0].x+(mobs[0].x>0?-48:48),mobs[0].y];[hero.x,hero.y]=spot;hero.hp=calc().hp;hero.spawn=0
    var low=1,t=0,max=calc().hp;while(!hero.dead&&!mobs.every(m=>m.dead)&&t<${seconds}){let dt=1/60;if(impact>0){let q=Math.min(dt,impact);impact-=q;dt-=q*.69}
      const near=mobs.find(m=>!m.dead);keys={};if(near&&D(near.x-hero.x,near.y-hero.y)>66){keys[near.x>hero.x?'KeyD':'KeyA']=1;keys[near.y>hero.y?'KeyS':'KeyW']=1}
      tick(dt);t+=1/60;low=Math.min(low,hero.hp/max)}`)
  return {win:!game('hero.dead')&&game('mobs.every(m=>m.dead)'),low:game('low'),t:game('t')}
}
const PACK=['Сивогрив','Вовк'],many=(f,n=20)=>Array.from({length:n},(_,i)=>f(i*7919+13))
{
  const start='s.lv=1'
  for(const one of ['Іклан','Вепр','Крижаний дух'])assert.ok(many(k=>duel(start,[one],k)).filter(x=>x.win).length>=19,one)
  assert.equal(many(k=>duel(start,PACK,k)).filter(x=>x.win).length,0,'level 1 beats the pack')
  assert.equal(many(k=>duel(start,['Вартовий криги'],k),6).filter(x=>x.win).length,0)
  const gear=(lv,q)=>`s.lv=${lv};s.eq=[0,1,2,3,4,5].map(j=>({j,q:${q},n:Math.round(itemPower(${lv})*rules.item.quality[${q}]),level:${lv},pre:[4,3,3,4,4,3][j],post:[4,1,1,5,3,1][j]}))`
  const strong=many(k=>duel(gear(60,4)+';s.a=[44,54,0,79,0,0]',PACK,k),10)
  assert.ok(strong.every(x=>x.win&&x.low>.8),'endgame '+JSON.stringify(strong.map(x=>x.low)))
  assert.equal(many(k=>duel('s.lv=60',PACK,k),8).filter(x=>x.win).length,0,'level 60 without points and gear')
  console.log('level 1 loses to the pack; endgame lowest health',Math.min(...strong.map(x=>x.low)).toFixed(2))
}
// 7. Life steal is capped, a long fight enrages the enemy, enemies follow the hero's level.
{
  const game=load({random:()=>.99})
  game(`s.k=5;s.lv=30;mobs=mobs.filter(o=>o.name==='Вартовий руїн');var m=mobs[0];fitFoe(m,true);m.hp=m.max=1e12;prefix[4][2]=1000;s.eq[0]={j:0,q:5,n:9000,level:30,pre:4,post:4};hero.x=m.x+48;hero.y=m.y
    var max=calc().hp,blow1=0,blow2=0,real=hit;hit=(a,b,n,c,d)=>{if(b===hero){blow1||=n;blow2=n}real(a,b,n,c,d)}
    hero.hp=max;for(let i=0;i<30;i++)tick(1/60);hero.hp=1;var gained=0;var stolen=0;for(let i=0;i<600;i++){m.wind=0;m.atk=0;hero.hp=1;tick(1/60);const g=hero.hp-1;gained+=Math.max(0,g);if(g>max*.005)stolen++};fitFoe(m,true);m.hp=m.max=1e12
    for(let i=0;i<60*80;i++){hero.hp=max;tick(1/60)}`)
  // Ten seconds: at most 3 % of health per second plus one stored second, and regeneration (1.5 % a second, a quarter of it in combat).
  assert.ok(game('stolen')>=7,'life steal works on every strike: '+game('stolen'))
  assert.ok(game('gained')<=game('max')*(.03*11+.02*10),'healed '+game('gained')/game('max'));assert.ok(game('blow2')>game('blow1')*1.5)
  game("hero.x=300;hero.y=200;var hp0=m.max,part=(m.hp=m.max*.5)/m.max;s.lv=31;for(let u of mobs)fitFoe(u)");assert.equal(game('m.lv'),31);close(game('m.hp/m.max'),.5,'share')
}
// Only the pack leader uses the intermediate loot table.
for(const [name,table] of [['Сивогрив',2],['Вартовий криги',1],['Вартовий руїн',0],['Іклан',0]]){
  const game=load({random:()=>.0})
  game(`s.k=5;s.lv=60;mobs=mobs.filter(o=>o.name==='${name}');const m=mobs[0];var asked=-1;roll=b=>(asked=b,{});drop=u=>enemyReward(u);m.hp=1;s.eq[0]={j:0,q:5,n:9000,level:60};hero.x=m.x+(m.x>0?-48:48);hero.y=m.y;hero.hp=1e6;for(let i=0;i<600&&asked<0;i++)tick(1/60)`)
  assert.equal(game('asked'),table,name)
}
// 8. Hero and item sheets open with the new numbers.
for(const search of ['','?art=light&ux=hud']){
  const game=load({search})
  game("s.points=9;s.lv=30;s.bag=[{j:0,q:3,n:23,level:30,min:0,pre:4,post:4},{j:3,q:3,n:23,level:30,min:0,pre:2,post:5},{j:1,q:5,n:25,level:30}];stats()")
  assert.match(game.elements.panel.innerHTML,/Ухилення/);assert.doesNotMatch(game.elements.panel.innerHTML,/NaN|undefined/)
  for(const i of [0,1,2]){game(`item(${i})`);const html=game.elements.panel.innerHTML;assert.doesNotMatch(html,/NaN|undefined|\+0[^,\d]/,'item '+i);if(!i)assert.match(html,/Атак\/с(<.span><b>| )\+\d/)}
}
console.log('rules, saves and fights passed')
