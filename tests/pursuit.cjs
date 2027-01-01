// CORE-02. Run with node tests/pursuit.cjs. Drives the real tick() without GPU or DOM.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0])
  .filter(f=>f!=='three.min.js'&&f!=='scene.js').map(read).join('\n')
function load(search='',random=()=>.99){
  const noop=()=>{},saved=[]
  const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>({addColorStop:noop}))})
  const el=()=>({style:{setProperty:noop},getContext:()=>ctx,width:220,height:220,innerHTML:'',textContent:''})
  const math=Object.create(Math);math.random=random
  const elements={}
  const env={Math:math,document:{getElementById:id=>elements[id]??=el(),createElement:el},location:{search},URLSearchParams,
    localStorage:{get bur1(){return ''},set bur1(v){saved.push(v)}},innerWidth:393,innerHeight:852,devicePixelRatio:1,
    performance,requestAnimationFrame:noop,console:{...console,warn:noop},createScene(){throw Error('2D')}}
  vm.createContext(env);vm.runInContext(source,env)
  const game=code=>vm.runInContext(code,env)
  game(`function frame(real){let dt=Math.min(.05,real);if(impact>0){let slow=Math.min(dt,impact);impact-=slow;dt-=slow*.69}tick(dt);return dt}
    function only(name){mobs=mobs.filter(o=>o.name===name);return mobs[0]}
    function toward(x,y){let dx=x-hero.x,dy=y-hero.y;keys={};if(Math.abs(dx)>4)keys[dx>0?'KeyD':'KeyA']=1;if(Math.abs(dy)>4)keys[dy>0?'KeyS':'KeyW']=1}
    if(crossing)crossing.paused=false`)
  game.saved=saved
  return game
}
const SOLO=['Іклан','Вепр','Крижаний дух','Вартовий руїн','Вартовий криги']

// 1. Same number of blows at any frame rate, for the hero and the enemy.
{
  const frames={30:()=>1/30,60:()=>1/60,90:()=>1/90,120:()=>1/120}
  let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  frames.uneven=()=>{const x=rnd();return x<.85?1/60:x<.98?.025+rnd()*.02:.1+rnd()*.15}
  for(const haste of [0,110,1000]){
    const rate=.8+1.7*haste/(haste+110),wind=.35/rate,ideal=Math.floor((60-wind)*rate+1e-6)+1
    for(const [name,next] of Object.entries(frames)){
      const game=load()
      game(`calc0=calc;heroStats0=heroStats;s.k=5;prefix[4][2]=${haste}*itemPower(30)/itemPower(1);s.eq[0]={j:0,n:1,q:1,pre:4,level:1};var m=only('Іклан');m.hp=m.max=1e9;m.atk=0;hero.x=m.x+46;hero.y=m.y
        var own=0,foe=0,real=hit;hit=(a,b,n,c)=>{a===hero?own++:foe++;real(a,b,n,c);hero.hp=calc().hp}`)
      const step=game('frame');let t=0;while(t<60)t+=step(next())
      assert.ok(Math.abs(game('own')-ideal)<=1,`hero ${rate}/s ${name}: ${game('own')} / ${ideal}`)
      assert.ok(Math.abs(game('foe')-57)<=1,`enemy ${name}: ${game('foe')}`)
    }
  }
  console.log('strike pace is frame-rate independent')
}
// 2. Pause keeps the blow readable, menus cannot stall it.
{
  const game=load()
  game(`s.k=5;var m=only('Іклан');m.hp=m.max=1e9;hero.x=m.x+46;hero.y=m.y;hero.hp=1e6
    var n=0,real=hit;hit=(a,b,k,c)=>{if(b===hero)n++;real(a,b,k,c)}
    for(let i=0;i<200&&!(m.wind>0&&m.wind<.05);i++)tick(1/120)
    var before=n;openPanel('x','');hide();var left=m.wind`)
  assert.ok(game('left')>=.2-1e-9,'visible windup')
  game(`var t=0;while(n===before&&t<2){openPanel('x','');hide();tick(1/60);t+=1/60}`)
  assert.ok(game('t')<.4,'menu stall '+game('t'))
}
// 3. The enemy follows a fleeing hero about 140 units and lets go; heals only afterwards.
for(const name of SOLO){
  const game=load()
  game(`s.k=5;var m=only('${name}');hero.x=m.x+(m.x>0?-60:60);hero.y=m.y+(m.y<-900?0:0);hero.hp=1e6;calc0=calc;calc=(...a)=>Object.assign(calc0(...a),{hp:1e6})
    for(let i=0;i<30;i++)tick(1/60);m.hp=m.max*.5
    var start=[m.x,m.y],healed=false,let_go=null,far=0,hp0=m.hp,dirx=m.x>0?-1:1
    for(let i=0;i<60*8&&let_go===null;i++){keys={};keys[dirx>0?'KeyD':'KeyA']=1;hero.hp=1e6
      const hpBefore=m.hp;tick(1/60);far=Math.max(far,D(m.x-start[0],m.y-start[1]))
      if(m.state==='chase'&&m.hp>hpBefore)healed=true
      if(m.state==='home')let_go=i/60}`)
  assert.equal(game('healed'),false,name)
  assert.notEqual(game('let_go'),null,name+' let the hero go')
  assert.ok(game('far')>100&&game('far')<215,name+' followed '+game('far'))
}
// 4. Coming back restarts the leash, so only the tether stops a long drag across the map.
{
  const game=load()
  game(`s.k=5;var m=only('Вартовий руїн');m.hp=m.max=1e9;hero.x=m.x+60;hero.y=m.y;calc0=calc;calc=(...a)=>Object.assign(calc0(...a),{hp:1e6})
    var restarts=0,far=0,prev='',out=true
    for(let i=0;i<60*60;i++){hero.hp=1e6
      const d=D(hero.x-m.x,hero.y-m.y),run=m.state==='chase'?D(m.x-m.anchor[0],m.y-m.anchor[1]):0
      if(out&&(run>90||m.state==='home'))out=false;else if(!out&&d<66)out=true
      if(out)toward(345,-1150);else toward(m.x,m.y)
      tick(1/60);if(prev==='chase'&&m.state==='fight')restarts++;prev=m.state
      far=Math.max(far,D(m.x-m.home[0],m.y-m.home[1]))}`)
  assert.ok(game('restarts')>=2,'restarts '+game('restarts'))
  assert.ok(game('far')>400&&game('far')<=423,'tether '+game('far'))
}
// 5. Stepping out right before the blow no longer kills anyone for free.
for(const [name,a,n] of [['Вартовий руїн',[0,0,0,0,0,0],5],['Вартовий криги',[5,5,5,4,4,4],10],['Вартовий криги',[27,0,0,0,0,0],10]]){
  const game=load()
  game(`s.a=${JSON.stringify(a)};s.k=5;s.eq=[0,1,2,3,4,5].map(j=>({j,n:${n},q:0}));var m=only('${name}'),taken=0,real=hit,away=false,i=0
    hero.x=m.x+(m.x>0?-66:66);hero.y=m.y;hero.hp=calc().hp
    hit=(p,q,k,c)=>{if(q===hero)taken+=k;real(p,q,k,c)}
    for(;i<60*180&&!hero.dead&&!m.dead;i++){
      const gap=D(hero.x-m.x,hero.y-m.y),side=Math.sign(hero.x-m.x)
      if(!away&&m.wind&&m.wind<.12)away=true;else if(away&&gap>=70)away=false
      keys=away?{[side>0?'KeyD':'KeyA']:1}:gap>66?{[side>0?'KeyA':'KeyD']:1}:{};frame(1/60)}`)
  assert.ok(game('taken')>0,name+' was killed for free')
}
// 6. Every enemy, dragged in eight directions, gets home: no river, no camp, no sticking, no jumps.
let worst=0
for(const search of ['','?art=pass&view=bank'])for(const name of [...SOLO,'Сивогрив'])for(let k=0;k<8;k++){
  const game=load(search)
  game(`s.k=5;var m=only('${name}');m.hp=m.max=1e9;calc0=calc;calc=(...a)=>Object.assign(calc0(...a),{hp:1e6});tick(1/60)
    const a=${k}*Math.PI/4;hero.x=m.x+60*Math.cos(a);hero.y=Math.min(-30,m.y+60*Math.sin(a));hero.hp=1e6
    var jump=0,bad='',home=null,t=0,snapped=false
    for(let i=0;i<60*45&&home===null;i++){
      if(t<5)toward(hero.x+100*Math.cos(a),hero.y+100*Math.sin(a));else{keys={};hero.x=350;hero.y=300;vx=vy=0}
      const x=m.x,y=m.y;hero.hp=1e6;tick(1/60);t+=1/60
      const moved=D(m.x-x,m.y-y);if(moved>20)snapped=true;else jump=Math.max(jump,moved)
      if(m.y>-9)bad='camp';const bank=sectionAt(m.x);if(Math.abs(m.y-bank.y)<bank.half+1.9)bad='river'
      if(!Number.isFinite(m.x+m.y))bad='NaN'
      if(t>5&&m.state==='idle')home=t-5
    }`)
  const id=[search,name,k].join()
  assert.equal(game('bad'),'',id);assert.ok(game('jump')<6,id+' jump '+game('jump'))
  assert.notEqual(game('home'),null,id+' never came home');assert.equal(game('snapped'),false,id+' had to be moved home')
  worst=Math.max(worst,game('home'))
}
// A prop exactly on the way home: slide around it, no teleport.
{
  const game=load()
  game(`s.k=5;var m=only('Крижаний дух');tick(1/60);solids.push([m.home[0]-90,m.home[1],45]);m.x=m.home[0]-180;m.y=m.home[1];goHome(m);hero.y=300
    var t=0,jump=0;while(m.state!=='idle'&&t<20){const x=m.x,y=m.y;tick(1/60);t+=1/60;jump=Math.max(jump,D(m.x-x,m.y-y))}`)
  assert.ok(game('t')<8&&game('jump')<6,'prop on the way '+[game('t'),game('jump')])
}
console.log('slowest way home',worst.toFixed(1),'s')
// 7. The camp is safe, death clears windups, respawn happens at home.
{
  const game=load()
  game(`s.k=5;var m=only('Іклан');m.hp=m.max=1e9;hero.x=m.x;hero.y=m.y+50;hero.hp=1e6;for(let i=0;i<30;i++)tick(1/60)
    for(let i=0;i<240;i++){keys={KeyS:1};tick(1/60)}`)
  assert.equal(game("hero.y>0&&m.state!=='fight'&&m.state!=='chase'"),true)
  game(`keys={};hero.x=m.x+46;hero.y=m.y;vx=vy=0;hero.hp=1;m.cd=0;for(let i=0;i<120&&!hero.dead;i++){hero.hp=Math.min(hero.hp,1);tick(1/60)}`)
  assert.ok(game('hero.dead>0'));assert.equal(game('m.wind'),0)
  game(`var h=m.home.slice();hero.dead=0;hero.hp=1e6;m.x+=70;m.hp=1;hero.x=m.x+46;hero.y=m.y;hit(hero,m,5);m.reward=0;hero.y=200;for(let i=0;i<60*21;i++)tick(1/60)`)
  assert.deepEqual([...game('[m.dead,m.x,m.y]')],[0,...game('h')])
}
// 8. Pack: notices, chases, lets go, returns to its patrol. Save format is unchanged.
{
  const game=load()
  game(`s.k=5;mobs=mobs.filter(o=>o.pack);for(const m of mobs)m.hp=m.max=1e9;hero.x=0;hero.y=-440;hero.hp=1e6;calc0=calc;calc=(...a)=>Object.assign(calc0(...a),{hp:1e6})
    var seen=false;for(let i=0;i<300&&!mobs.every(m=>m.state==='fight');i++){hero.hp=1e6;tick(1/60);seen||=alertPack}
    var fought=mobs.filter(m=>m.state==='fight').length
    for(let i=0;i<60*8;i++){hero.hp=1e6;toward(0,-60);tick(1/60)}
    for(let i=0;i<60*12;i++)tick(1/60);save()`)
  assert.ok(game('seen'));assert.ok(game('fought')>=2,'fought '+game('fought'))
  assert.equal(game('alertPack'),false);assert.ok(game("mobs.every(m=>m.state==='idle')"))
  assert.deepEqual(Object.keys(JSON.parse(game.saved.at(-1))).sort(),['a','bag','boss','deaths','eq','found','gold','k','lv','place','points','potion','potionWait','potions','stats','storage','v','xp'])
}
console.log('pursuit checks passed')
