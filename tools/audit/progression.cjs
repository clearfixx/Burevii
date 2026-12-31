// CORE-08.4. How long the levels take, how strength grows and what a hero earns without a player.
// node tools/audit/progression.cjs [--what grow|curve|afk|night|all] [--seeds 3] [--to 30]     → docs/data/progression.json
const fs=require('node:fs'),path=require('node:path')
const {game,arg,write,spread,round,LEVELS,BUILDS,BASE}=require('./common.cjs')
const {world,PLACES}=require('./expeditions.cjs')
const STOP=45,READ=3

// ---- A hero grows from nothing: real experience, real levels, wears what he finds, sells the rest, repairs, forges with what is left.
// He starts naked, walks from the camp to a place he can bear and back, and begins again.
const GROW=`
 var clock=0,marks={},deaths=0,kept=[],menu=0,kills0=0
 var score=eq=>{const v=calc(eq);return v.atk*v.rate*(1+(v.power/100-1)*Math.min(100,v.crit)/100)*v.hp*(1+v.regen/v.hp*6)/(1-v.armor/100)/(1-v.block/200)/(1-v.dodge/100)}
 var newborn=(profile)=>{begin(heroOf(1,0,${JSON.stringify(BUILDS['врівноважений'])}),0);s.k=0;s.skills={axe:1};lootSettings.profile=profile;clock=0;marks={1:0};deaths=0;menu=0
  gain=n=>{if(s.lv>=rules.cap)return;s.xp+=n;while(s.xp>=need()){s.xp-=need();s.lv++;s.points+=3;marks[s.lv]=clock+run.time;
    for(let k=0;k<3;k++){s.a[[0,1,4][(s.lv*3+k)%3]]++;s.points--}
    if(s.lv===3)s.skills.stamina=1;if(s.lv===6)s.skills.recovery=1
    while(practice()>0){const id=['axe','stamina','recovery'].filter(id=>s.skills[id]).sort((a,b)=>s.skills[a]-s.skills[b])[0];s.skills[id]++}
    for(const u of mobs)fitFoe(u)}}
  collectDrop=u=>{fallen.push(u.name);pendingDrops.push(...lootFrom(u).filter(Boolean))}
  if(modern){for(const u of mobs)fitFoe(u,true)}}
 var run={time:0}
 // At the camp: try on, sell, repair, forge.
 var home=()=>{const all=[...s.bag,...pendingDrops];let fine=0,sold=0,spent=0
  for(const o of all)if(o.q>1)fine++
  for(const o of all){if(!allows(o))continue;const e=s.eq.slice();e[o.j]=o;if(score(e)>score(s.eq)*1.005){const old=s.eq[o.j];s.eq[o.j]=o;if(old)sold+=resale(old);o.worn=1}}
  for(const o of all)if(!o.worn)sold+=resale(o);for(const o of s.eq)if(o)delete o.worn
  s.bag=[];pendingDrops.length=0;s.gold+=sold;let unpaid=0
  for(const o of s.eq.filter(Boolean).sort((a,b)=>repairCost(a)-repairCost(b))){const c=repairCost(o);if(c>s.gold){unpaid++;continue}s.gold-=c;spent+=c;o.wear=0;delete o.wearCarry}
  let forged=0;for(const o of s.eq)if(o&&(o.plus||0)<forgeCap(o)&&o.level>=s.lv-2&&forgePrice(o)<s.gold*.25){s.gold-=forgePrice(o);o.plus=(o.plus||0)+1;o.n++;forged++}
  const t=${STOP}+${READ}*fine;menu+=t;clock+=t;for(const u of mobs)if(u.dead)u.dead=Math.max(.01,u.dead-t);hero.hp=calc().hp;hero.x=0;hero.y=216;hero.dead=0
  return {sold,spent,unpaid,forged}}
 var outing=(to,mode)=>{fallen=[];hero.x=0;hero.y=216;scatterBodies();crowd.seen=-1;run.time=0
  const old=step;step=out=>{old(out);run.time=out.time};const r=travel(to,mode,1500);step=old;clock+=r.time;if(r.dead){deaths++;clock+=3}return r}`
function grow(profile,to,seed,maxHours=60){
 const g=world();g(GROW);g.reseed(seed);g(`newborn('${profile}')`)
 // Close places first; farther ones as the hero gets stronger. After two deaths in one place he takes a nearer one for a while.
 const lands=g("typeof regions!=='undefined'"),names=lands?['Лісопильня','Старі вуглярні','Хребет Вітрів','Глухий бір','Біла Варта','Пролом','Долина полеглих']:['Лісопильня','Східний увал','Глухий бір','Долина полеглих']
 const order=[[-57,-200],[-560,20],...names.map(n=>PLACES[n])]
 let reach=0,visits=0,trips=0;const log=[]
 for(;;){
  const lv=g('s.lv'),hours=g('clock')/3600;if(lv>=to||hours>maxHours)break
  const top=Math.min(order.length-1,reach),k=lv<3?Math.min(top,1):top-(visits++%2)*(top>2?1:0)
  const before=g.json('[s.lv,s.xp,s.gold,clock]'),r=g.json(`outing(${JSON.stringify(order[Math.max(0,k)])},'clear')`),h=g.json('home()');trips++
  if(r.dead)reach=Math.max(0,k-1);else if(r.least>.35)reach=Math.max(reach,k+1)
  log.push([k,r.dead?1:0,r.kills,h.sold,h.spent,h.unpaid])
 }
 return {profile,seed,trips,hours:g('clock')/3600,menu:g('menu')/3600,deaths:g('deaths'),marks:g.json('marks'),gold:g('s.gold'),kills:log.reduce((n,x)=>n+x[2],0),sold:log.reduce((n,x)=>n+x[3],0),repairs:log.reduce((n,x)=>n+x[4],0),unpaid:log.filter(x=>x[5]).length,q:g.json('s.eq.map(o=>o&&o.q)'),stats:g.json('calc()')}
}

// ---- Strength of a hero against an ordinary enemy of his level. No dice: the averages of the game's formulas.
function curve(){
 const g=game(),rows=[]
 for(const gear of [0,1,2])for(const lv of [1,5,10,15,20,25,30,40,50,60])rows.push({gear,lv,...g.json(`(()=>{
  const h=heroOf(${lv},${gear},${JSON.stringify(BUILDS['врівноважений'])});Object.assign(s,JSON.parse(JSON.stringify(h)),{k:9,difficulty:0});const v=calc(),foe={...foeStats('knight',s.lv,0),name:'Вартовий руїн'}
  const dps=strikeDamage(v,foe,false)*v.rate*(1+(v.power/100-1)*v.crit/100),harm=takenDamage(v,foe,false)*(1-v.block/200)*(1-evasion(v,foe)/100)/1.05
  return {hp:v.hp,dps,harm,heal:v.regen*.25+Math.min(v.raw.leechCap,dps*v.leech/100),kill:foe.max/dps,stand:v.hp/harm,edge:v.hp/harm/(foe.max/dps),reward:foeReward('knight',s.lv,0),need:experience(s.lv)}})()`)})
 return rows}
// ---- Nobody touches the screen: the hero stands where enemies come to him by themselves.
function afk(minutes,seeds){
 const g=world(),spots=g.json(`(()=>{for(const u of mobs)u.home??=[u.x,u.y];const wake=(u,x,y)=>u.western&&D(u.home[0]-x,u.home[1]-y)<(u.kind==='bear'?128:157)&&(y-sectionAt(x).y)*(u.home[1]-sectionAt(u.home[0]).y)>0
   const best={};for(const u of mobs)if(u.western&&!u.bell&&!u.silver)for(let a=-128;a<=128;a+=32)for(let b=-128;b<=128;b+=32){const x=u.home[0]+a,y=u.home[1]+b;if(blocked(x,y))continue
    const w=mobs.filter(m=>wake(m,x,y)),n=w.length,rate=w.reduce((k,m)=>k+1/m.delay,0),near=w.reduce((k,m)=>k+D(m.home[0]-x,m.home[1]-y),0)/n;if(w.some(m=>m.bell||m.silver))continue
    if(n&&(!best[n]||rate>best[n].rate+1e-9||rate>best[n].rate-1e-9&&near<best[n].near))best[n]={n,x,y,rate,near,names:w.map(m=>m.name)}}
   return Object.values(best)})()`)
 const rows=[]
 for(const spot of spots)for(const lv of LEVELS)for(const gear of [1,2])for(const difficulty of [0,2]){
  const runs=Array.from({length:seeds},(_,k)=>{g.reseed(k+1);return g.json(`(()=>{begin(heroOf(${lv},${gear},${JSON.stringify(BUILDS['врівноважений'])}),${difficulty});hero.x=${spot.x};hero.y=${spot.y};scatterBodies();crowd.seen=-1
   let t=0,least=1;while(t<${minutes*60}&&!hero.dead){tick(1/30);t+=1/30;least=Math.min(least,hero.hp/calc().hp)}
   const out={time:t,dead:!!hero.dead,least,kills:fallen.length,xp:earned.xp,coins:s.gold,repair:s.eq.reduce((n,o)=>n+(o?repairCost(o):0),0),wear:Math.max(...s.eq.map(o=>o?.wear||0))};out.loot=spoils('development').value;hero.dead=0;return out})()`)})
  rows.push({foes:spot.n,at:[spot.x,spot.y],lv,gear,difficulty,n:seeds,survived:runs.filter(r=>!r.dead).length,time:spread(runs.map(r=>r.time/60),1),kills:spread(runs.map(r=>r.kills*3600/r.time),0),xpHour:spread(runs.map(r=>r.xp*3600/r.time),0),coinsHour:spread(runs.map(r=>r.coins*3600/r.time),0),lootHour:spread(runs.map(r=>r.loot*3600/r.time),0),repair:spread(runs.map(r=>r.repair),0),wear:spread(runs.map(r=>r.wear),0),least:spread(runs.map(r=>r.least))})
 }
 return {minutes,spots,rows}
}
// The same for a whole night, one hero in one place.
function night(hours=8){
 const g=world(),rows=[]
 for(const [foes,x,y] of [[1,-879,-459],[2,-770,87]])for(const lv of [10,20,30]){
  g.reseed(1);rows.push({foes,at:[x,y],lv,gear:1,difficulty:0,seed:1,...g.json(`(()=>{begin(heroOf(${lv},1,${JSON.stringify(BUILDS['врівноважений'])}),0);hero.x=${x};hero.y=${y};crowd.seen=-1;let t=0,least=1
   while(t<${hours*3600}&&!hero.dead){tick(1/30);t+=1/30;least=Math.min(least,hero.hp/calc().hp)}
   const r={hours:t/3600,dead:!!hero.dead,least,kills:fallen.length,xp:earned.xp,levels:earned.xp/experience(${lv}),coins:s.gold,repair:s.eq.reduce((n,o)=>n+repairCost(o),0),development:spoils('development').value,proposal:spoils('proposal').value,piece:pieceValue(${lv})};hero.dead=0;return r})()`)})}
 return {hours,rows}
}
module.exports={GROW,grow,curve,afk,night}
if(require.main===module){
 const what=arg('what','all'),seeds=+arg('seeds',3),to=+arg('to',30),only=arg('profile',''),out={base:BASE}
 if(what==='all'||what==='curve')out.curve=curve()
 if(what==='all'||what==='afk')out.afk=afk(20,seeds)
 if(what==='all'||what==='night')out.night=night()
 if(what==='all'||what==='grow')out.grow=(only?[only]:['development','proposal']).flatMap(p=>Array.from({length:seeds},(_,k)=>{const r=grow(p,to,+arg('first',1)+k);process.stderr.write(p+' '+r.hours.toFixed(1)+'h ');return r}))
 write('progression.json',out)
}
