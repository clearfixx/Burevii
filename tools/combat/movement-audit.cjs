// Movement audit on the real tick(). node tools/combat/movement-audit.cjs
// Counts what a player would see: shoving, stacking, walking on the spot, lost enemies, a hero who cannot leave.
const {load,seeded}=require('../../tests/runtime.js')
const WEST='?art=light&world=west&ux=hud&view=free&lv=30'
const watch=`
 hide();if(crossing)crossing.paused=false
 const base=calc;calc=(...a)=>Object.assign(base(...a),{hp:1e9});hero.hp=1e9;wearGear=()=>{};drop=()=>{}
 const radius=u=>u.kind==='bear'?46:u.i?43:u.kind==='troll'||u.kind==='mage'?38:32
 var R={frames:0,shoved:0,stacked:0,worstGap:1e9,inHero:0,treadmill:0,longest:0,jumps:0,wall:0,jitter:0,lost:0}
 const still=new Map(),track=new Map()
 function step(dt,input){
  const X=hero.x,Y=hero.y,before=mobs.map(m=>[m.x,m.y,!!m.dead])
  tick(dt);R.frames++
  if(!input&&!goal&&!hero.dead&&D(vx,vy)<1&&D(hero.x-X,hero.y-Y)>.01)R.shoved++
  mobs.forEach((m,i)=>{
   if(m.dead||before[i][2]){still.delete(m);return}
   const moved=D(m.x-before[i][0],m.y-before[i][1])
   if(moved>12)R.jumps++
   const t=m.walk&&moved<dt*4?(still.get(m)||0)+dt:0
   still.set(m,t);if(t>.4)R.treadmill+=dt;R.longest=Math.max(R.longest,t)
   // A second of steps that lead nowhere is trembling, not walking.
   let k=track.get(m);if(!k||k.t>=1){if(k&&k.path>12&&D(m.x-k.x,m.y-k.y)<3)R.jitter++;k={x:m.x,y:m.y,path:0,t:0};track.set(m,k)}
   k.path+=moved;k.t+=dt
   if(world.halls&&!inHalls(m.x,m.y,12))R.wall++
   if(!hero.dead&&D(m.x-hero.x,m.y-hero.y)<radius(m)-1)R.inHero++
   for(let j=i+1;j<mobs.length;j++){const o=mobs[j];if(o.dead)continue
    const d=D(m.x-o.x,m.y-o.y);if(d<24)R.stacked++;R.worstGap=Math.min(R.worstGap,d)}
  })
 }
 function press(x,y,seconds,dt=1/60){keys={};if(x>.4)keys.KeyD=1;if(x<-.4)keys.KeyA=1;if(y>.4)keys.KeyS=1;if(y<-.4)keys.KeyW=1
  for(let t=0;t<seconds;t+=dt)step(dt,true);keys={}}
 function stand(seconds,dt=1/60){for(let t=0;t<seconds;t+=dt)step(dt,false)}
 // Enemies that never came to their senses although the hero is long gone.
 function gone(seconds=25){hero.x=world.home[0];hero.y=world.home[1];stop();stand(seconds);R.lost+=mobs.filter(m=>!m.dead&&(m.western?m.intent==='chase':m.state!=='idle')).length}
 function caves(){hide();s.quests={book:2};clearRubble();const g=gates().find(g=>g.to===2);hero.x=g.x;hero.y=g.y+40;passGate(2);hide();hero.hp=1e9}
 function put(x,y){hide();stop();hero.x=x;hero.y=y;cx=x;cam=y}
`
const G=(search,setup,seed=3)=>{const g=load({search,random:seeded(seed)});g(watch);g(setup);const r=JSON.parse(g('JSON.stringify(R)'));r.extra=g('typeof extra==="undefined"?"":extra');return r}
const cases={
 'pass: pack, hero stands':'put(-60,-480);stand(20);gone()',
 'pass: pack, runs away and back':'put(-60,-480);stand(3);press(1,0,2.2);press(-1,0,2);press(0,1,3);stand(12);gone()',
 'pass: pack, hero crosses the bridge':'put(-20,-650);stand(1);goal={x:0,y:-850};stand(8);gone()',
 'pass: pack left behind the river':'put(-60,-640);stand(1.5);hero.x=-60;hero.y=-800;stand(20);gone()',
 'west: bears and boars':'for(const m of mobs.filter(m=>m.western).slice(0,14)){put(m.x+90,m.y+20);stand(5);press(1,0,1.5);stand(3)}gone()',
 'cave: troll guard, front':'caves();put(60,-890);stand(20);gone()',
 'cave: troll guard, corridor':'caves();put(0,-800);stand(3);press(0,1,2);stand(15);gone()',
 'cave: troll guard, side door':'caves();put(400,-950);stand(15);gone()',
 'cave: thieves den':'caves();put(-268,-745);stand(12);press(0,1,2);stand(12);gone()',
 'cave: patrols meet nobody':'caves();stand(150)',
 'cave: chase round a corner':'caves();put(0,-460);for(const [n,k] of [0,1,2,3].entries()){mobs[k].home=[mobs[k].x=-20+n*14,mobs[k].y=-560-n*30];mobs[k].band="x"};stand(1);press(0,1,.8);press(1,0,1.4);press(0,1,.2);stand(12);gone()',
 'cave: bones patrol in the ribs':'caves();put(680,-415);for(const [n,k] of [16,17].entries()){mobs[k].x=555+n*24;mobs[k].y=-415};stand(15);gone()',
}
if(require.main===module){
 const rows={};for(const [n,c] of Object.entries(cases)){const r=G(WEST,c);delete r.extra;delete r.frames;r.treadmill=+r.treadmill.toFixed(1);r.longest=+r.longest.toFixed(2);r.worstGap=Math.round(r.worstGap);rows[n]=r}
 console.table(rows)
}
// Can a surrounded hero leave? n enemies stand around him at striking distance; he walks each of eight ways for two seconds.
function escape(n,name,place='caves();put(680,-415)'){
 const g=load({search:WEST,random:seeded(5)});g(watch)
 return g(`${place};var X=hero.x,Y=hero.y,best=0,ways=0;for(let w=0;w<8;w++){
  stop();hero.x=X;hero.y=Y;vx=vy=0;const f=foeKeys['${name}'];mobs.forEach((m,i)=>{if(i>=${n}){m.dead=1e6;return}
   Object.assign(m,{dead:0,name:'${name}',kind:{goblin:'goblin',troll:'troll'}[f]||m.kind,band:'x',i:0,still:false,route:null,pack:false,western:false,spawn:0,wind:0,cd:0,state:'fight',x:X+51*Math.cos(i*2*Math.PI/${n}+.2),y:Y+51*Math.sin(i*2*Math.PI/${n}+.2)});m.home=[m.x,m.y];m.anchor=[m.x,m.y];m.hp=m.max=1e9})
  const a=w*Math.PI/4;press(Math.cos(a),Math.sin(a),2);const d=D(hero.x-X,hero.y-Y);best=Math.max(best,d);if(d>90)ways++}[ways,Math.round(best)]`)
}
if(require.main===module)for(const name of ['Гоблін','Троль'])console.log('escape,',name,[2,3,4,5,6,7,8].map(n=>n+': '+[...escape(n,name)].join(' ways, best ')).join(' | '))
module.exports={G,cases,WEST,watch,escape}
