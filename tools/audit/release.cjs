// CORE-10.2. One hero from level 1 to 30 with each loot profile: what falls, what is worth wearing, when the first epic, unique and set come.
// The hero of progression.cjs, who besides keeps set pieces, buys the missing ones from Лада and seeks out both named enemies.
// node tools/audit/release.cjs [--seeds 5] [--profile name] [--difficulty 0] [--trophies 0]     → docs/data/core10/release-loot.json
const {game,arg,write,round,BASE}=require('./common.cjs'),{world,PLACES}=require('./expeditions.cjs'),{GROW}=require('./progression.cjs')
const TO=30,BANDS=[1,5,10,15,20,25],NAMED=[{name:'Сиволап',from:15,at:[-2680,-2310]},{name:'Дзвонар',from:27,at:[-1410,-4200]}]
const LEDGER=`
 // Twenty seconds of a fight: what he has, what mends in it and what he steals.
 if(modern)score=eq=>{const v=calc(eq),dps=v.atk*v.rate*(1+(v.power/100-1)*Math.min(100,v.crit)/100);return dps*(v.hp+20*(Math.max(0,v.regen-v.raw.natural)*rules.battle.gained+dps*.8*v.leech/100))/(1-v.armor/100)/(1-v.block/200)/(1-v.dodge/100)}
 var log={first:{},firstPlain:{},named:{},bands:{},trip:0},hoursNow=()=>(clock+run.time)/3600,bandOf=lv=>[25,20,15,10,5,1].find(b=>lv>=b)
 var band=()=>log.bands[bandOf(s.lv)]??={time:0,field:0,trips:0,deaths:0,items:0,kills:0,q:[0,0,0,0,0,0],over:0,most:0,worn:0,big:0,trophyWorn:0,flasks:0,potion:0,leech:0,regen:0,taken:0,poured:0,flaskGold:0,dry:0,belts:0,coins:0,sold:0,repair:0,bought:0,boughtGold:0,forged:0,forgedGold:0,needy:0,full:[]}
 var once=(key,o)=>{const at={h:hoursNow(),lv:s.lv};log.first[key]??={...at,by:o?.trophy||''};if(!o?.trophy)log.firstPlain[key]??=at}
 // Pieces of a set that still count: the rule of wantedPiece(), ten levels behind is too old.
 var ledger=collections.map(()=>[0,0,0,0,0,0]),plain=collections.map(()=>[0,0,0,0,0,0]),gathered=list=>list.some(set=>set.every(lv=>lv>Math.max(0,s.lv-10)))
 var note=(o,list)=>{list[o.set][o.j]=Math.max(list[o.set][o.j],o.level||1)}
 collectDrop=u=>{fallen.push(u.name);const b=band();b.kills++
  if(modern){const had=flasksIn();potionFrom(u);b.poured+=flasksIn()-had}
  for(const o of [...lootFrom(u),...(modern?fortuneFrom(u):[])].filter(Boolean)){if(o.belt){b.belts++;pendingDrops.push(o);b.items++;continue}if((u.bell||u.silver)&&!log.named[u.name]){o.trophy=u.name;log.named[u.name]={h:hoursNow(),lv:s.lv,q:o.q,set:o.set,value:resale(o)}}
   pendingDrops.push(o);b.items++;b.q[o.q]++;log.trip++
   if(log.trip===36)b.full.push(run.time)
   if(o.q>=3)once('q'+o.q,o)
   if(o.q===4){note(o,ledger);if(!o.trophy)note(o,plain);if(gathered(ledger))once('setByLuck');if(gathered(plain))log.firstPlain.setByLuck??={h:hoursNow(),lv:s.lv}}}}
 {const old=coinsFrom;coinsFrom=u=>{const n=old(u);band().coins+=n;return n}}
 var camp=()=>{const b=band(),t0=clock;b.trips++;for(const k of ['flasks','potion','leech','regen','taken']){b[k]+=healed[k];healed[k]=0}if(modern&&!flasksIn())b.dry++;if(log.trip>36)b.over++;b.most=Math.max(b.most,log.trip);log.trip=0;if(s.eq.some(o=>o?.wear>=50))b.needy++
  // Repairs come first, or he would trade a good thing for a worse one that is only less worn.
  const mend=()=>{for(const o of s.eq.filter(Boolean).sort((x,y)=>repairCost(x)-repairCost(y))){const c=repairCost(o);if(c>s.gold)continue;s.gold-=c;b.repair+=c;o.wear=0;delete o.wearCarry}};mend()
  if(modern){for(const o of pendingDrops.filter(o=>o.belt&&allows(o))){const old=s.eq[6];if(beltCells(o)>beltCells(old)){s.eq[6]=o;pendingDrops.splice(pendingDrops.indexOf(o),1);if(old)pendingDrops.push(old);fitCells()}}
   for(let i=pendingDrops.length-1;i>=0;i--)if(pendingDrops[i].belt){const p=resale(pendingDrops[i]);s.gold+=p;b.sold+=p;pendingDrops.splice(i,1)}}
  const fresh=new Set(pendingDrops),all=[...pendingDrops,...s.storage],loose=new Set(all);let fine=0
  for(const o of pendingDrops)if(o.q>1)fine++
  for(const o of all){if(!allows(o))continue;const e=s.eq.slice();e[o.j]=o;const better=score(e)/score(s.eq);if(better>1.005){const old=s.eq[o.j];s.eq[o.j]=o;loose.delete(o);if(old)loose.add(old);if(fresh.has(o)){b.worn++;if(better>1.05)b.big++;if(o.trophy)b.trophyWorn++}}}
  // The best piece for every place of every set goes to the chest, the rest is sold.
  s.storage=[];for(const o of [...loose].sort((x,y)=>(y.level||1)-(x.level||1)||y.n-x.n)){
   if(o.q===4&&(o.level||1)>s.lv-10&&!s.eq.some(e=>e?.set===o.set&&e.j===o.j&&(e.level||1)>=(o.level||1))&&!s.storage.some(e=>e.set===o.set&&e.j===o.j))s.storage.push(o)
   else{const p=resale(o);s.gold+=p;b.sold+=p}}
  s.bag=[];pendingDrops.length=0;mend()
  // Flasks before anything that only makes him stronger: the best kind he may drink, as many as the purse bears.
  if(modern&&drinks){hero.x=0;hero.y=216;hero.dead=0;const type=bestPotion(s.lv),free=s.potions.filter(p=>!p).length,n=free?quotePotions(type,free).affordable:0;if(n){const gold=s.gold;buyPotion(type,n);b.flaskGold+=gold-s.gold}}
  // Лада has the missing piece of the set he is gathering; a new one appears as soon as this one is bought. From level 5, as nobody saves up earlier.
  for(let i=0;i<6&&s.lv>=5;i++){const want=wantedPiece(0);if(!want||pieceValue(s.lv)>s.gold)break
   const o=generateItem({level:s.lv,quality:4,slot:want.slot,set:want.set,...(want.slot?{}:{weapon:weaponType(s.eq)==='sword'?'sword':'axe'})}),price=buyPrice({...o,ware:true});if(price>s.gold)break
   s.gold-=price;b.bought++;b.boughtGold+=price;const e=s.eq.slice();e[o.j]=o;if(score(e)>score(s.eq)*1.005){const old=s.eq[o.j];s.eq[o.j]=o;if(old?.q===4)s.storage.push(old);else if(old)s.gold+=resale(old)}else s.storage.push(o)}
  if(collections.some((_,set)=>[0,1,2,3,4,5].every(j=>[...s.eq,...s.storage].some(o=>o?.set===set&&o.j===j&&(o.level||1)>Math.max(0,s.lv-10)))))once('set')
  if(s.eq.slice(0,6).every(o=>o?.q===4&&o.set===s.eq[0].set))once('setWorn')
  // Forging only with what the next piece does not need, or once a set is there.
  if(modern&&!drinks)s.potions.fill(null)
  const spare=()=>log.first.set?s.gold*.25:s.gold*.1
  for(const o of s.eq)if(o&&(o.plus||0)<forgeCap(o)&&(o.level||1)>=s.lv-2&&forgePrice(o)<spare()){const p=forgePrice(o);s.gold-=p;b.forgedGold+=p;o.plus=(o.plus||0)+1;o.n++;b.forged++}
  const t=45+3*fine;menu+=t;clock+=t;b.time+=t;for(const u of mobs)if(u.dead)u.dead=Math.max(.01,u.dead-t);hero.hp=calc().hp;hero.x=0;hero.y=216;hero.dead=0;run.time=0}`
function career(profile,seed,difficulty=0,maxHours=60,setup=''){
 const g=world();g(GROW);g(`newborn=(old=>p=>{old(p);s.difficulty=${difficulty};for(const u of mobs)fitFoe(u,true)})(newborn)`);g.reseed(seed);g(`newborn('${profile}')`);g(LEDGER);if(setup)g(setup)
 const order=[[-57,-200],[-560,20],...['Лісопильня','Старі вуглярні','Хребет Вітрів','Глухий бір','Біла Варта','Пролом','Долина полеглих'].map(n=>PLACES[n])],tried={}
 let reach=0,visits=0
 for(;;){
  const lv=g('s.lv');if(lv>=TO||g('clock')/3600>maxHours)break
  const hunt=NAMED.find(n=>lv>=n.from&&!g.json('log.named')[n.name]&&tried[n.name]!==lv)
  const top=Math.min(order.length-1,reach),k=lv<3?Math.min(top,1):top-(visits++%2)*(top>2?1:0)
  if(hunt)tried[hunt.name]=lv
  const r=g.json(`(()=>{const b=band(),r=outing(${JSON.stringify(hunt?hunt.at:order[Math.max(0,k)])},'clear');b.time+=r.time;b.field+=r.time;if(r.dead)b.deaths++;run.time=0;camp();return {dead:r.dead,least:r.least}})()`)
  if(!hunt){if(r.dead)reach=Math.max(0,k-1);else if(r.least>.35)reach=Math.max(reach,k+1)}
 }
 return {profile,seed,difficulty,hours:g('clock')/3600,gold:g('s.gold'),deaths:g('deaths'),belt:g('s.eq[6]?.belt'),setup:setup||undefined,...g.json('log'),marks:g.json('marks'),eq:g.json('s.eq.map(o=>o&&[o.q,o.level,o.plus||0,o.set])')}
}
module.exports={career,BANDS}
if(require.main===module){
 const seeds=+arg('seeds',5),from=+arg('first',1),difficulty=+arg('difficulty',0),profiles=arg('profile','')?[arg('profile')]:['development','release','proposal'],runs=[],setup=arg('setup','')
 for(const p of profiles)for(let k=0;k<seeds;k++){const r=career(p,from+k,difficulty,60,setup);runs.push(r);process.stderr.write(p+' '+r.hours.toFixed(1)+'h ')}
 write('release-loot.json',{base:BASE,runs})
}
