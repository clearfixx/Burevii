// Economy survey. Plays the real game code headlessly; nothing in dist/ is changed.
// node tools/economy/simulate.cjs [--trials|--compare] [--minutes 40] [--seeds 5] [--part 0/2] [--out file.json]
const path=require('node:path'),fs=require('node:fs')
const {load,seeded}=require(path.join(__dirname,'../../tests/runtime.js'))
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const minutes=+arg('minutes',40),seeds=+arg('seeds',5),[part,parts]=arg('part','0/1').split('/').map(Number)

const LEVELS=[1,10,21,40,60],DIFFICULTY=['Мандрівник','Ветеран','Буревій']
// What-if switches live only here: price multiplies repairs, wear thins every loss, limit is the wear that sends the hero home.
// visit and read are the seconds spent per stop at the smith and per rare or better item; cap is the queue that sends the hero home.
// profile is a loot profile of dist/loot.js; plus is how many times the smith has worked on every piece ('cap': as many as he can); worn is the wear of his gear at the start. coins multiplies the gold that enemies carry (dist/gold.js); 0 is the game before CORE-05.7, as the older surveys measured it.
function journey({lv,difficulty,quality,place,queue,seed,price=1,wear=1,limit=50,visit=0,read=0,cap=Infinity,profile='development',coins=0,plus=0,worn=0}){
 const base={a:[0,0,0,0,0,0],eq:Array(6).fill(null),bag:[],storage:[],lv,xp:0,points:0,gold:0,k:9,deaths:0,boss:0,v:2,skills:{},found:[],quests:{book:lv>=10?4:0},difficulty,place:0}
 const g=load({store:{'bur.hero.1':JSON.stringify(base)},search:'?journey=1',random:seeded(seed*7919+13)})
 return JSON.parse(g(`(()=>{
  const LV=${lv},Q=${quality},CAVE=${place==='caves'},QUEUE=${queue},DIFF=${difficulty},LIMIT=${minutes*60},DT=1/30
  // Points: a third each to might, vigour and resistance-like growth, the same spread as the preview hero.
  const spread=previewHero(LV,0);s.a=spread.a;s.points=0
  s.skills=LV>1?{axe:Math.ceil((LV-1)/2),stamina:Math.max(1,Math.floor((LV-1)/2))}:{}
  s.eq=[0,1,2,3,4,5].map(j=>({j,q:Q,n:Math.max(1,Math.round(itemPower(LV)*rules.item.quality[Q])),level:LV,...(Q&&Q!==5?{pre:[4,3,3,4,0,3][j]}:{}),...(Q>=2&&Q!==5?{post:[4,1,1,1,0,1][j]}:{}),...(Q===4?{set:0}:{})}))
  for(const o of s.eq){const k=${plus==='cap'?'forgeCap(o)':plus};if(k){o.plus=k;o.n+=k}if(${worn})o.wear=${worn}}
  if(${price}!==1){const cost=repairCost;repairCost=o=>Math.ceil(cost(o)*${price})}
  if(${wear}!==1){const wearOut=wearGear;let part=0;wearGear=n=>{part+=${wear};if(part>=1){part--;wearOut(n)}}}
  gain=n=>{out.xp+=n}
  lootSettings.profile='${profile}';const purse=coinsFrom;coinsFrom=u=>{const g=Math.round(${coins}*purse(u));out.coins+=g;return g}
  const take=collectDrop;collectDrop=enemy=>{const n=pendingDrops.length;take(enemy);for(const o of pendingDrops.slice(n))out.loot[o.q]++}
  hide();if(crossing)crossing.paused=false
  for(const m of mobs)fitFoe(m,true)
  if(CAVE){const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+45;passGate(2);hide()}
  hero.hp=calc().hp;hero.spawn=0
  const out={seconds:0,kills:0,items:0,income:0,repair:0,unpaid:0,trips:0,wearTrips:0,bagTrips:0,deaths:0,walk:0,wearGained:0,hits:0,queueMax:0,condition:0,best:0,idle:0,stuck:0,xp:0,loot:[0,0,0,0,0,0],sold:0,paid:0,capTrips:0,menu:0,coins:0,ranks:{}}
  const realHit=hit;hit=(a,b,n,...r)=>{const was=b.dead,w=s.eq.reduce((x,o)=>x+(o.wear||0)+(o.wearCarry||0)/10,0);realHit(a,b,n,...r)
   if(b===hero&&n>0){out.hits++;out.wearGained+=(s.eq.reduce((x,o)=>x+(o.wear||0)+(o.wearCarry||0)/10,0)-w)/6;if(!was&&hero.dead)out.deaths++}
   else if(b!==hero&&!was&&b.dead&&!b.raised){out.kills++;out.ranks[lootRank(b)]=(out.ranks[lootRank(b)]||0)+1}}
  const worn=()=>Math.max(...s.eq.map(o=>o.wear||0))
  const worthOf=o=>quote('sell',o).price
  let to=null,going=false,resting=false,why='',mark=[0,0,0],nudge=0,wait=0,limit=${limit}
  const bill=()=>s.eq.reduce((x,o)=>x+repairCost(o),0),haul=()=>[...s.bag,...pendingDrops].reduce((x,o)=>x+quote('sell',o).price,0)
  // Would the hero survive this enemy with everyone who joins him? Uses the game's own damage numbers.
  function safe(m){
   const v=calc(),crew=m.pack?mobs.filter(o=>o.pack&&!o.dead):m.band?mobs.filter(o=>o.band===m.band&&!o.dead):[m]
   let time=0,harm=0
   for(const o of crew){time+=o.hp/(strikeDamage(v,o,false)*v.rate*(1+v.crit/100*.8));harm+=takenDamage(v,o,false)*(1-evasion(v,o)/100)*(1-v.block/200)/foeInterval(o)}
   return time*harm*(crew.length>1?.65:1)<hero.hp*.7
  }
  // Time that passes away from the fight. The world goes on: the fallen come back meanwhile.
  const pass=t=>{out.seconds+=t;time+=t;for(const m of mobs)if(m.dead)m.dead=Math.max(.01,m.dead-t)}
  // With visit and read at zero selling and repairs happen at once, and the clock counts only travel and combat.
  function trade(){
   const stop=${visit}+${read}*[...s.bag,...pendingDrops].filter(o=>o.q>=2).length;out.menu+=stop;pass(stop)
   for(;;){
    out.items+=s.bag.length
    for(const o of s.bag){const p=worthOf(o);out.income+=p;out.sold+=p;out.best=Math.max(out.best,p);s.gold+=p}
    s.bag.length=0
    if(!pendingDrops.length)break
    s.bag.push(...pendingDrops.splice(0,36))
   }
   // Cheapest pieces first while the purse lasts. A hero who cannot pay goes back out and returns when his haul covers the bill.
   let short=false
   for(const o of s.eq.slice().sort((a,b)=>repairCost(a)-repairCost(b))){
    const cost=repairCost(o)
    if(cost>s.gold){short=true;continue}
    s.gold-=cost;out.repair+=cost;out.paid+=cost;o.wear=0;delete o.wearCarry
   }
   if(short)out.unpaid++
   limit=short?Infinity:${limit}
  }
  const camp={x:0,y:120},exit=()=>gates().find(g=>g.to===0)
  while(out.seconds<LIMIT){
   if(modal)hide()
   if(!hero.dead&&out.seconds>=nudge){
    if(pendingDrops.length&&s.bag.length<36)s.bag.push(...pendingDrops.splice(0,36-s.bag.length))
    out.queueMax=Math.max(out.queueMax,pendingDrops.length)
    if(!QUEUE&&pendingDrops.length)pendingDrops.length=0
    const full=!QUEUE&&s.bag.length>=36,over=pendingDrops.length>=${cap===Infinity?'Infinity':Math.max(1,cap)}
    if(!going&&(worn()>=limit||full||over||limit===Infinity&&s.gold+haul()>=bill()&&haul()>0)){going=true;why=full?'bagTrips':over?'capTrips':'wearTrips';to=null;goal=null}
    const close=mobs.some(m=>!m.dead&&D(m.x-hero.x,m.y-hero.y)<150&&(m.state==='chase'||m.state==='fight'||m.intent==='chase'))
    if(going){
     if(CAVE){
      // The door is the camp for the cave route: a minute and a half covers the way to the smith and back.
      const e=exit();if(D(hero.x-e.x,hero.y-e.y)<75){out.trips++;out[why]++;trade();going=false;goal=null;pass(90)}
      else if(!goal)walkTo({x:e.x,y:e.y-20})
     }else if(D(hero.x-camp.x,hero.y-camp.y)<70){out.trips++;out[why]++;trade();going=false;goal=null}
     else if(!goal)walkTo(camp)
    }else{
     if(hero.hp<calc().hp*.45&&!close)resting=true
     if(resting&&(hero.hp>calc().hp*.9||close))resting=false
     if(resting)goal=null
     else if(out.seconds>=wait&&(!to||to.dead||!goal&&D(to.x-hero.x,to.y-hero.y)>70)){
      // The path ended short of a living target: leave it alone for a while.
      if(to&&!to.dead)to.avoid=out.seconds+45
      wait=out.seconds+.4
      const alive=mobs.filter(m=>!m.dead&&!(m.avoid>out.seconds)&&safe(m)).sort((a,b)=>D(a.x-hero.x,a.y-hero.y)-D(b.x-hero.x,b.y-hero.y))
      to=alive[0]||null;goal=null;if(to)walkTo(to);else out.idle+=.4
     }
    }
   }else if(hero.dead){to=null;goal=null;resting=false}
   const x=hero.x,y=hero.y
   tick(DT);out.seconds+=DT;out.condition+=s.eq.reduce((n,o)=>n+condition(o),0)/6*DT
   const step=D(hero.x-x,hero.y-y);if(step<20)out.walk+=step
   // A bump can drop a turn of the path and leave the hero against a bank or a chest.
   // A player pulls the stick aside for a moment; so does this one.
   if(hero.dead||resting||!goal&&!going||mobs.some(m=>!m.dead&&D(m.x-hero.x,m.y-hero.y)<70)||D(hero.x-mark[0],hero.y-mark[1])>40)mark=[hero.x,hero.y,out.seconds]
   if(out.seconds<nudge){if(out.seconds+DT>=nudge){keys={};mark=[hero.x,hero.y,out.seconds]}}
   else if(out.seconds-mark[2]>2.5){
    out.stuck++;goal=null;nudge=out.seconds+.7;const a=Math.floor(rand()*8)
    keys={...(a%8<3?{KeyD:1}:a>3&&a<7?{KeyA:1}:{}),...(a>1&&a<5?{KeyS:1}:a>5||a===0?{KeyW:1}:{})}
   }
  }
  // Gold in hand is one thing, what the unsold bag might bring is another.
  out.gold=s.gold;out.unsold=haul();out.due=bill()
  // Close the books: what is carried is sold, what is worn is priced.
  out.income+=[...s.bag,...pendingDrops].reduce((n,o)=>n+worthOf(o),0);out.items+=s.bag.length+pendingDrops.length
  out.left=s.bag.length+pendingDrops.length
  out.repair+=s.eq.reduce((n,o)=>n+repairCost(o),0)
  out.condition/=out.seconds
  out.fullRepair=s.eq.reduce((n,o)=>n+repairCost({...o,wear:100}),0)
  return JSON.stringify(out)
 })()`))
}
const survey=[]
for(const lv of LEVELS)for(const difficulty of [0,1,2]){
 for(const quality of [0,2,4])survey.push({lv,difficulty,quality,place:'pass',queue:true})
 survey.push({lv,difficulty,quality:2,place:'pass',queue:false})
 if(lv>=10)survey.push({lv,difficulty,quality:2,place:'caves',queue:true})
}
module.exports={journey,cases:survey,DIFFICULTY,LEVELS}
// Second survey: the queue when wear is ignored, and two candidate settings.
const trials=[]
for(const lv of LEVELS.slice(1))for(const difficulty of [0,1,2]){
 const base={lv,difficulty,quality:2,place:'pass',queue:true}
 trials.push({...base,label:'ціна ×0,7',price:.7})
 if(!difficulty)trials.push({...base,label:'черга',limit:1000},{...base,label:'без черги',limit:1000,queue:false})
}
// Third survey, CORE-04.4: the pass against the caves at a human pace, the pace itself, and a queue that calls the hero home.
const PACE={бот:{visit:0,read:0},звичайний:{visit:45,read:3},неквапливий:{visit:120,read:8}},compare=[]
for(const lv of [10,20,30,40,60])for(const difficulty of [0,1,2])for(const quality of [2,4])for(const place of ['pass','caves'])
 compare.push({label:'темп звичайний',lv,difficulty,quality,place,queue:true,...PACE['звичайний']})
for(const lv of [10,30,60])for(const place of ['pass','caves'])for(const pace of ['бот','неквапливий'])
 compare.push({label:'темп '+pace,lv,difficulty:0,quality:2,place,queue:true,...PACE[pace]})
for(const lv of [10,30,60])for(const limit of [50,1000])for(const cap of [1,12,24,1e6]){
 if(limit===50&&cap===1e6)continue // the same as the first table
 compare.push({label:'межа',lv,difficulty:0,quality:2,place:'pass',queue:true,...PACE['звичайний'],limit,cap})
}
// Fourth survey, CORE-05.6: loot profiles. The proposal comes with coins; the last rows show it without them and with cheap repairs instead.
const profiles=[],human=PACE['звичайний']
for(const profile of ['development','release','proposal'])for(const difficulty of [0,1,2]){
 const base={difficulty,queue:true,...human,profile,coins:profile==='proposal'?1:0}
 for(const lv of [1,5,10,15,20,30,40,50,60])for(const place of lv<10?['pass']:['pass','caves'])profiles.push({label:'профіль',lv,quality:lv<10?1:2,place,...base})
 for(const lv of [40,50,60])profiles.push({label:'комплект',lv,quality:4,place:'pass',...base})
}
for(const lv of [10,20,30,40,60])for(const [label,price] of [['без монет',1],['ремонт ×0,4',.4]])profiles.push({label,lv,difficulty:0,quality:2,place:'pass',queue:true,...human,profile:'proposal',price})
// Fifth survey, CORE-05.7: the game with coins, in the profile it has and in the scarce one that is meant for the release.
const gold=[]
for(const profile of ['development','proposal'])for(const difficulty of [0,1,2])for(const lv of [1,10,20,30,40,60])for(const place of lv<10?['pass']:['pass','caves'])
 gold.push({label:'золото',lv,difficulty,quality:lv<10?1:2,place,queue:true,...human,profile,coins:1})
// Sixth survey, the final check: does a hero with more than three forgings break the repairs and the income.
const forged=[]
for(const profile of ['development','proposal'])for(const difficulty of [0,2])for(const lv of [10,30,60])for(const plus of [0,3,'cap'])
 forged.push({label:'кузня',lv,difficulty,quality:4,place:'pass',queue:true,...human,profile,coins:1,plus})
for(const difficulty of [0,1,2])for(const lv of [1,10,20,30,60])forged.push({label:'розбите спорядження, 0 золота',lv,difficulty,quality:lv<10?1:4,place:'pass',queue:true,...human,profile:'proposal',coins:1,worn:100})
if(require.main===module){
 const cases=process.argv.includes('--forged')?forged:process.argv.includes('--gold')?gold:process.argv.includes('--profiles')?profiles:process.argv.includes('--compare')?compare:process.argv.includes('--trials')?trials:module.exports.cases
 const rows=[]
 cases.forEach((c,i)=>{
  if(i%parts!==part)return
  const t=Date.now(),runs=Array.from({length:seeds},(_,k)=>journey({...c,seed:k+1}))
  rows.push({...c,runs});process.stderr.write([i,c.lv,c.difficulty,c.quality,c.place,c.queue,((Date.now()-t)/1000).toFixed(1)+'s',JSON.stringify(runs[0])].join(' ')+'\n')
 })
 fs.writeFileSync(arg('out','economy.json'),JSON.stringify({minutes,seeds,rows}))
}
