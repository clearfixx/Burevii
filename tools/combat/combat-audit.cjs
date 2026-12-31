// Combat audit on the real loop(), tick() and formulas. node tools/combat/combat-audit.cjs
const {load,seeded}=require('../../tests/runtime.js')
const WEST='?art=light&world=west&ux=hud&view=free&lv=20'
const start=`hide();if(crossing)crossing.paused=false;draw=()=>{};drop=()=>{};gain=()=>{};collectDrop=()=>{};wearGear=()=>{}
 function arena(names,x=680,y=-415){hide();if(!outside){s.quests={book:2};clearRubble();const g=gates().find(g=>g.to===2);hero.x=g.x;hero.y=g.y+40;passGate(2);hide()}
  mobs=names.map((name,i)=>({name,kind:{goblin:'goblin',troll:'troll',thief:'goblin'}[foeKeys[name]],i:0,cd:0,dir:1,band:'x',x:x+50*Math.cos(i*2),y:y+50*Math.sin(i*2)}));for(const m of mobs)fitFoe(m,true)
  hero.x=x;hero.y=y;hero.hp=calc().hp;hero.spawn=0;hero.cd=hero.wind=0}
 // Real seconds through the page's own loop, at a steady frame rate.
 var clock=1000;last=1000;function play(seconds,fps,stopWhen=()=>false){let t=0;while(t<seconds&&!stopWhen()){t+=1/fps;clock+=1000/fps;loop(clock)}return t}
`
const fresh=(seed=3,search=WEST)=>{const g=load({search,random:seeded(seed)});g(start);return g}
const FPS=[15,30,60,120]
function pace(fps){
 const g=fresh(4);g(`arena(['Гоблін']);mobs[0].hp=mobs[0].max=1e9;mobs[0].atk=0;impactOff=0;var own=0,foe=0;const real=hit;hit=(a,b,...r)=>{a===hero?own++:foe++;real(a,b,...r);impact=0;hero.hp=calc().hp};play(60,${fps})`)
 const w=fresh(4);w(`hide();hero.x=0;hero.y=218;for(const m of mobs)m.dead=1e6;const x=hero.x;goal={x:0,y:-1e5};hero.y=100;goal=null;keys={KeyS:0,KeyD:1};hero.x=-300;hero.y=30;const X=hero.x;play(2,${fps});var walked=hero.x-X`)
 return {hero:g('own'),foe:g('foe'),expected:[g('60*calc().rate'),60/g('foeInterval(mobs[0])')].map(x=>+x.toFixed(1)).join(' / '),'walk 2 s':Math.round(w('walked'))}
}
function outcomes(fps,names,n=60,lv=20){
 let win=0,time=0,left=0
 for(let i=0;i<n;i++){const g=fresh(i*7919+13);g(`s.lv=${lv};arena(${JSON.stringify(names)});var t=play(180,${fps},()=>hero.dead||mobs.every(m=>m.dead))`);const w=!g('hero.dead');win+=w;time+=g('t');left+=w?g('hero.hp/calc().hp'):0}
 return [win/n,time/n,left/n]
}
// Standable pairs within reach whose straight line leaves the floor or crosses a big prop.
function corners(){
 const g=fresh();return g(`arena([]);var all=0,bad=0,hits=0,worst=null
  for(let x=-880;x<=880;x+=16)for(let y=-1176;y<=360;y+=16)if(!blocked(x,y))for(let a=0;a<8;a++){const p=x+66*Math.cos(a*Math.PI/4),q=y+66*Math.sin(a*Math.PI/4);if(blocked(p,q))continue;all++
   let out=false;for(let i=1;i<16;i++)if(!onFloor(x+(p-x)*i/16,y+(q-y)*i/16))out=true;if(out){bad++;worst??=[x,y,Math.round(p),Math.round(q)]}}
  [all,bad,worst]`)
}
function through(pair){
 const g=fresh();return g(`arena(['Гоблін'],${pair[0]},${pair[1]});var m=mobs[0];m.hp=m.max=1e9;m.still=true;var n=0;const real=hit;hit=(...r)=>{n++;real(...r);hero.hp=1e9};m.x=${pair[2]};m.y=${pair[3]};m.home=[m.x,m.y];play(20,60);n`)
}
function chances(){
 const g=fresh(9);return JSON.parse(g(`arena(['Гоблін']);s.a[2]=60;var m=mobs[0];m.hp=m.max=1e9;var N=0,crit=0,ev=0,bl=0,foe=0,dc=[],dn=[],db=[],dh=[];const real=hit,mi=miss;hit=(a,b,n,c,k)=>{if(a===hero){N++;if(c){crit++;dc.push(n)}else dn.push(n)}else{foe++;if(k){bl++;db.push(n)}else dh.push(n)};real(a,b,n,c,k);impact=0;hero.hp=calc().hp;m.fury=0};miss=(a,b)=>{if(b===hero){ev++;foe++};mi(a,b)}
  for(let i=0;i<60*3600;i++)tick(1/60);const v=calc(),avg=l=>l.reduce((a,b)=>a+b,0)/l.length
  JSON.stringify({crit:[crit/N*100,v.crit],evasion:[ev/foe*100,evasion(v,m)],block:[bl/(foe-ev)*100,v.block],critDamage:[avg(dc)/avg(dn),strikeDamage(v,m,true)/strikeDamage(v,m,false)],blockedDamage:[avg(db)/avg(dh),takenDamage(v,m,true)/takenDamage(v,m,false)]})`))
}
function recovery(fps){
 const g=fresh(2);return JSON.parse(g(`arena([]);const v=calc();hero.hp=1;play(10,${fps});const calm=(hero.hp-1)/10/v.regen
  arena(['Гоблін']);mobs[0].hp=mobs[0].max=1e12;mobs[0].atk=0;s.eq[0]={...s.eq[0],q:4,set:0,post:4,leech:10};var stolen=0,due=0,b=barbarianStrike;barbarianStrike=(m,a)=>{hero.hp=1;const h=hero.hp,was=m.hp;b(m,a);stolen+=hero.hp-h;due+=(was-m.hp)*a.leech/100;impact=0};play(20,${fps})
  JSON.stringify([calm,stolen/due])`))
}
// Raised goblins must not become a mine: leave and return while the mage keeps raising.
function farm(rounds=12){
 const g=load({search:WEST.replace('lv=20','lv=40'),random:seeded(6)});g('hide();crossing.paused=false;wearGear=()=>{};'+"s.quests={book:2};clearRubble();var xp=0,looted=0;gain=n=>{xp+=n};collectDrop=()=>{looted++};const enter=()=>{hide();const g=gates().find(g=>g.to===2);hero.x=g.x;hero.y=g.y+40;passGate(2);hide()},leave=()=>{hero.x=0;hero.y=270;passGate(0);hide()}")
 const log=[];for(let i=0;i<rounds;i++)log.push(g(`enter();var b=xp;for(const m of mobs)if(m.raisable&&!m.dead)hit(hero,m,1e9);for(let k=0;k<60*11;k++)tick(1/60);leave();xp-b`))
 return {xpPerVisit:log,loot:g("looted")}
}
if(require.main===module){
 console.log('Blows a minute and steps in 2 s of real time');console.table(Object.fromEntries(FPS.map(f=>[f+' FPS',pace(f)])))
 for(const [names,lv] of [[['Троль','Гоблін','Гоблін'],14],[['Троль','Троль','Троль'],10]])console.table(Object.fromEntries(FPS.map(f=>{const [w,t,l]=outcomes(f,names,60,lv);return [f+' FPS '+names.join('+')+' lv '+lv,{wins:Math.round(w*100)+' %',seconds:+t.toFixed(1),'health left':Math.round(l*100)+' %'}]})))
 const [all,bad,pair]=corners();console.log('pairs in reach through a wall:',bad,'of',all,(bad/all*100).toFixed(2)+' %','example',[...(pair||[])].join(),'blows in 20 s:',pair?through(pair):0)
 console.log('measured / formula',JSON.stringify(chances(),(k,v)=>typeof v==='number'?+v.toFixed(2):v))
console.log('experience for the three goblins on 12 quick visits, 11 s each',JSON.stringify(farm()));
 console.log('regeneration and life steal against their limits',FPS.map(f=>f+': '+recovery(f).map(x=>x.toFixed(2)).join(' ')).join(' | '))
}
module.exports={start,fresh,pace,outcomes,corners,through,chances,recovery,farm,FPS,WEST}
