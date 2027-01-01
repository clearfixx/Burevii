// CORE-11G. What really happened in the game: time, victories, loot, gold, health. For testing the balance.
// It only counts. Nothing in the game reads these numbers, no random draws are made here, nothing leaves the device.
// s.stats lives in the save of the hero; the session begins with the page. docs/STATISTICS.md, docs/CORE_11_UI_API.md.
const statsRules={idle:30,least:60} // seconds without a step or a fight that still count; active seconds before a rate means anything
const bossIds=[...new Set(Object.entries(foeKeys).filter(([name])=>['miniboss','boss'].includes(lootRank({name}))).map(([,id])=>id))]
const goldIn=['coins','sales','rewards'],goldOut=['potions','repair','forge','goods','other'],healWays=['regen','potion','leech','other']
const flaskKinds=Object.keys(potionKinds)
const statKeys=new Set(['active','battle','victories','deaths','dealt','taken','belts',...[0,1,2,3,4,5].map(q=>'loot.'+q),
 ...goldIn.map(k=>'in.'+k),...goldOut.map(k=>'out.'+k),...healWays.map(k=>'heal.'+k),
 ...['used','found','bought'].flatMap(k=>flaskKinds.map(id=>k+'.'+id)),...bossIds.map(id=>'boss.'+id)])
const statsSince=()=>({level:s.lv,victories:s.k})
let session={since:null,n:{}},idleFor=0,healthSeen=null
// Whatever the save holds, only known counters with sound numbers get in. A damaged record costs the record, never the hero.
function soundStats(old){
 const count=x=>Number.isSafeInteger(x)&&x>=0,n={}
 for(const [k,x] of Object.entries(old?.n||{}))if(statKeys.has(k)&&Number.isFinite(x)&&x>0&&x<1e15)n[k]=x
 return {v:1,since:count(old?.since?.level)&&count(old?.since?.victories)?{level:old.since.level,victories:old.since.victories}:statsSince(),purse:count(old?.purse)?old.purse:s.gold,n}
}
let soundRecord=null
function record(){
 if(s.stats!==soundRecord||!soundRecord)s.stats=soundRecord=soundStats(s.stats)
 return soundRecord
}
function tally(key,amount=1){
 if(!(amount>0))return
 session.since??=statsSince()
 for(const n of [session.n,record().n])n[key]=(n[key]||0)+amount
}
// ---- Gold. The purse as the record knows it: whatever changed without a name is found by the difference,
// so rewards of quests and caches need no call of their own and in − out is always what the purse has gained.
function tallyGold(key,amount){
 if(!(amount>0))return
 tally(key,amount);record().purse+=key.startsWith('in.')?amount:-amount
}
function settleGold(){
 const left=s.gold-record().purse
 if(left)tallyGold(left>0?'in.rewards':'out.other',Math.abs(left))
}
// ---- Health.
function tallyHeal(way,amount){tally('heal.'+way,amount);healthSeen=hero.hp}
function tallyBlow(victim,lost){
 tally(victim===hero?'taken':'dealt',lost)
 if(victim!==hero)return
 healthSeen=hero.hp
 if(hero.hp<=0)tally('deaths')
}
function tallyVictory(enemy){
 tally('victories')
 const id=foeKeys[enemy.name]
 if(bossIds.includes(id))tally('boss.'+id)
}
function tallyLoot(list){for(const o of list)tally(o.belt?'belts':'loot.'+o.q)}
// Before every step of the game. No step is made in a menu or on pause, so none of that gets here.
function stepStats(dt){
 // Health that came by no known way: Рута, or whatever is added later. Getting up after a death is not among it.
 if(healthSeen!=null&&hero.hp>healthSeen)tally('heal.other',hero.hp-healthSeen)
 healthSeen=hero.hp
 settleGold()
 idleFor=hero.walk||hero.strife>0?0:idleFor+dt
 if(idleFor>statsRules.idle||document.hidden)return
 tally('active',dt)
 if(hero.strife>0&&!hero.dead)tally('battle',dt)
}
onSurvival('potionUsed',e=>tally('used.'+e.potion))
onSurvival('potionAcquired',e=>tally((e.source==='healer'?'bought.':'found.')+e.potion,e.count))

// ---- What a screen asks. Always copies.
function statsView(n,since){
 const of=k=>n[k]||0,group=(name,keys)=>Object.fromEntries(keys.map(k=>[k,of(name+'.'+k)])),sum=o=>Object.values(o).reduce((a,b)=>a+b,0)
 const hour=x=>of('active')<statsRules.least?null:x/of('active')*3600
 const earned=group('in',goldIn),spent=group('out',goldOut),healed=group('heal',healWays),loot=[0,1,2,3,4,5].map(q=>of('loot.'+q))
 return {since,time:{active:of('active'),battle:of('battle')},victories:of('victories'),victoriesPerHour:hour(of('victories')),deaths:of('deaths'),
  bosses:bossIds.map(id=>({id,name:Object.keys(foeKeys).find(name=>foeKeys[name]===id),victories:of('boss.'+id)})),
  loot:{byQuality:loot.map((count,quality)=>({quality,name:tiers[quality],count,perHour:hour(count)})),belts:of('belts'),total:sum(loot)+of('belts')},
  gold:{earned:sum(earned),spent:sum(spent),bySource:earned,byPurpose:spent,earnedPerHour:hour(sum(earned)),spentPerHour:hour(sum(spent))},
  potions:flaskKinds.map(id=>({id,name:potionKinds[id].name,used:of('used.'+id),found:of('found.'+id),bought:of('bought.'+id)})),
  healing:{total:sum(healed),...healed},damage:{dealt:of('dealt'),taken:of('taken')}}
}
function getStatistics(){
 settleGold()
 return {session:statsView(session.n,session.since||statsSince()),hero:statsView(record().n,{...record().since})}
}
function resetSession(){session={since:statsSince(),n:{}}}
// Text for a file. No name of the hero and nothing about the player or his device.
function exportStatistics(){
 return JSON.stringify({format:'burevii-stats-1',made:Date.now(),level:s.lv,difficulty:challengeRules().name,profile:lootSettings.profile,test:!!crossing?.lab,...getStatistics()},null,1)
}
const statistics={get:getStatistics,export:exportStatistics,resetSession,rules:{...statsRules}}
globalThis.statistics=statistics
