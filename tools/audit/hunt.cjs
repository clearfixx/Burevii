// CORE-12A. A study, nothing of it is in the game: what if Сиволап and Дзвонар could be hunted again after the story.
// trips: the road from the camp to a boss, the fight and the way home, played by the bot of expeditions.cjs with the real game code.
// model: victories until the first exclusive thing and until all three, for every respawn time and chance. Exact for the plain chance, 200 000 throws for the rest.
// node tools/audit/hunt.cjs --what trips|model [--seeds 6] [--part 0/1] [--out file]     → docs/data/core12/
const {arg,write,spread,round,seeded,BUILDS}=require('./common.cjs'),{world}=require('./expeditions.cjs')
const BOSSES={'Сиволап':{at:[-2680,-2310],levels:[12,15,18,20,25,30,40]},'Дзвонар':{at:[-1410,-4200],levels:[20,25,27,30,40]}},DRAWS=400
function trips(seeds,[part,parts]){
 const g=world(),rows=[];let i=0
 g(`var paid=null;{const old=hit;hit=(a,b,n,...x)=>{const boss=b!==hero&&!b.dead&&(b.bell||b.silver),xp=earned.xp,gold=s.gold;if(boss&&!paid?.start)paid={name:b.name,start:time,lv:b.lv};old(a,b,n,...x);if(boss&&!b.hp)Object.assign(paid,{end:time,xp:earned.xp-xp,coins:s.gold-gold,hp:hero.hp/calc().hp})}}`)
 for(const [name,{at,levels}] of Object.entries(BOSSES))for(const lv of levels)for(const gear of [1,2])for(const difficulty of [0,2])for(const mode of ['pass','clear']){
  if(i++%parts!==part)continue
  const runs=Array.from({length:seeds},(_,k)=>{g.reseed(k+1);g(`begin(heroOf(${lv},${gear},${JSON.stringify(BUILDS['врівноважений'])}),${difficulty});s.potions.fill(bestPotion(${lv}));paid=null;healed.flasks=0`)
   const r=g.json(`(()=>{const r=travel(${JSON.stringify(at)},'${mode}',2400);return {...r,paid:paid?.end&&paid.name==='${name}'?paid:null,flasks:healed.flasks}})()`);return r})
  const won=runs.filter(r=>r.paid&&!r.dead),of=f=>spread(won.map(f))
  rows.push({name,lv,gear,difficulty,mode,n:runs.length,won:won.length,died:runs.filter(r=>r.dead).length,bossLevel:won[0]?.paid.lv,time:of(r=>r.time),reach:of(r=>r.paid.end),fight:of(r=>r.paid.end-r.paid.start),kills:of(r=>r.kills),xp:of(r=>r.xp),coins:of(r=>r.coins),bossXp:of(r=>r.paid.xp),bossCoins:of(r=>r.paid.coins),flasks:of(r=>r.flasks),need:g('experience('+lv+')')})
  process.stderr.write(rows.length+' ')
 }
 // What a boss leaves besides: thrown by the game itself. The fortune channel is counted for a boss met right after other fights.
 const loot=[];if(!part)for(const name of Object.keys(BOSSES))for(const lv of BOSSES[name].levels)for(const profile of ['development','release'])loot.push({name,lv,profile,...g.json(`(()=>{begin(heroOf(${lv},1,${JSON.stringify(BUILDS['врівноважений'])}),0);const u=mobs.find(u=>u.name==='${name}'),was=lootSettings.profile;lootSettings.profile='${profile}';const q=[0,0,0,0,0,0];let value=0,items=0,level=0
  for(let i=0;i<${DRAWS};i++)for(const o of lootFrom(u)){q[o.q]++;items++;value+=resale(o);level=o.level}
  const F=fortuneRules,bonus=[3,4,5].map(k=>F.kinds[k].victory*F.rank.miniboss*staleness(u)*(lootProfiles['${profile}'].fortune||0));lootSettings.profile=was
  return {level,items:items/${DRAWS},value:value/${DRAWS},q:q.map(n=>n/${DRAWS}),bonus}})()`)})
 write('trips.json',{seeds,rows,loot})
}
// ---- The throws.
const RESPAWN=[10,15,20,30],CHANCE=[.05,.1,.15,.2],THREE=3,THROWS=200000
const at=(sorted,p)=>sorted[Math.min(sorted.length-1,Math.floor(p*sorted.length))]
// patience: the growing chance of fortune.js with its own numbers; sure: after so many misses it comes; step: every miss adds this share of the chance (20 % and 3,7 points a miss in the game); look: one more throw when the thing is there already.
const GUARDS={'без захисту':{},'зростання шансу':{patience:true},'зростання шансу й другий погляд':{patience:true,look:true},'гарантія після 2/p невдач':{sure:2},'затверджено в CORE-12B':{step:.185,look:true}}
function throwsOf(p,{patience,look,sure,step},random,P){
 const own=new Set();let n=0,miss=0,debt=0,first=0,copies=0,got=0,firstCopy=false
 while(own.size<THREE){n++
  const chance=patience?Math.min(P.most,p*(P.from+P.grow*debt)):step?Math.min(.5,p*(1+step*miss)):p
  if(random()<chance||sure&&miss+1>=Math.ceil(sure/p)){miss=debt=0;got++;let k=Math.floor(random()*THREE);if(look&&own.has(k))k=Math.floor(random()*THREE)
   if(own.has(k)){copies++;if(got===2)firstCopy=true}own.add(k);first||=n}
  else{miss++;debt=Math.min(P.debt,debt+p)}}
 return {first,all:n,copies,firstCopy}
}
function model(){
 const P=world().json('fortuneRules.patience'),rows=[]
 for(const [guard,rule] of Object.entries(GUARDS))for(const p of CHANCE){
  const dice=seeded(Math.round(p*1000)+7),random=()=>dice();for(let i=0;i<9;i++)random()
  const runs=Array.from({length:THROWS},()=>throwsOf(p,rule,random,P)),list=k=>runs.map(r=>r[k]).sort((a,b)=>a-b),mean=k=>runs.reduce((n,r)=>n+r[k],0)/THROWS,first=list('first'),all=list('all')
  const q=v=>({median:at(v,.5),p90:at(v,.9),p95:at(v,.95),p99:at(v,.99)})
  rows.push({guard,p,first:{mean:mean('first'),...q(first)},all:{mean:mean('all'),...q(all)},copies:mean('copies'),secondIsCopy:runs.filter(r=>r.firstCopy).length/THROWS,anyCopy:runs.filter(r=>r.copies).length/THROWS,
   // The same without dice, for the plain chance.
   ...(guard==='без захисту'?{exact:{mean:1/p,median:Math.ceil(Math.log(.5)/Math.log(1-p)),p95:Math.ceil(Math.log(.05)/Math.log(1-p)),all:5.5/p}}:{})})
 }
 write('model.json',{respawn:RESPAWN,chance:CHANCE,things:THREE,throws:THROWS,rows})
}
if(require.main===module){arg('what','model')==='model'?model():trips(+arg('seeds',6),arg('part','0/1').split('/').map(Number))}
module.exports={BOSSES,throwsOf,GUARDS,RESPAWN,CHANCE}
