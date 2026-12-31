// CORE-11D. What makes a day: epic things, pieces of sets and uniques. They are thrown apart from the ordinary loot,
// so the ordinary loot may later become scarce without taking them along. docs/LOOT_DISTRIBUTION.md
// pace: how many an hour of moving and fighting brings by itself; blow: what every victory adds to that.
const fortuneRules={
 kinds:{3:{pace:7,victory:.012},4:{pace:2.8,victory:.005},5:{pace:1,victory:.0016}},
 pause:75, // more than so many seconds since the last victory count for nothing: waiting is no work
 rank:{ordinary:1,strong:1.1,elite:1.4,miniboss:3,boss:4},
 difficulty:[1,1.15,1.3],
 // The longer it does not come, the likelier it gets; the average stays the same and nothing is ever promised.
 patience:{from:.35,grow:.918,most:.5,debt:5},
 // Lands left far behind: free levels, loss for each further one, what always remains.
 stale:[3,.08,.25],
 belt:{pace:.5,victory:.001,missing:5,quality:[50,30,15,5]},
 potion:{ordinary:.012,strong:.02,elite:.04,miniboss:.5,boss:.3,best:.75}
}
const FORTUNE_UNIT=1e4 // debts are kept in the save as whole numbers
let toil=0 // seconds of moving and fighting since the last victory
function stepFortune(dt){if(hero.walk||hero.strife>0)toil=Math.min(fortuneRules.pause,toil+dt)}
// A guard made stronger by his place is still a guard: lootRank() calls him a miniboss, and there are dozens of them.
function fortuneRank(enemy){
 const rank=lootRank(enemy)
 return rank==='miniboss'&&lootRank({name:enemy.name})!=='miniboss'?'elite':rank
}
function staleness(enemy){
 const [free,loss,least]=fortuneRules.stale
 return Math.max(least,1-loss*Math.max(0,s.lv-spoilsLevel(enemy)-free))
}
// Expected number of things of this kind for one victory, before patience.
function fortuneBase(kind,enemy,seconds){
 const F=fortuneRules
 return (kind.pace/3600*seconds+kind.victory)*F.rank[fortuneRank(enemy)]*F.difficulty[s.difficulty||0]*staleness(enemy)*lootSettings.amount
}
const patience=debt=>fortuneRules.patience.from+fortuneRules.patience.grow*debt
// One throw. debt: what has been expected in vain so far. Returns whether it came and the new debt.
function fortuneThrow(base,debt,random){
 const P=fortuneRules.patience,came=random()<Math.min(P.most,base*patience(debt))
 return [came,came?0:Math.min(P.debt,debt+base)]
}
// Has he got this very thing already, not yet outgrown?
const ownsPiece=(j,test)=>[...s.eq,...s.bag,...s.storage||[],...pendingDrops].some(o=>o&&o.j===j&&test(o)&&(o.level||1)>s.lv-10)
function specialThing(q,enemy,random){
 const level=spoilsLevel(enemy),spec={ilvl:Math.min(100,level+challengeRules().levels),...wornFrom(level)}
 const pick=q===4?()=>{const slot=Math.floor(random()*6),set=Math.floor(random()*collections.length);return [generateItem({...spec,quality:4,slot,set},random),ownsPiece(slot,o=>o.set===set)]}:
  q===5?()=>{const o=uniqueFrom(enemy,spec,random);return [o,ownsPiece(o.j,e=>e.q===5&&!e.storm===!o.storm&&e.relic===o.relic)]}:()=>[generateItem({...spec,quality:3},random),false]
 // A second look for sets and uniques he already has: fewer copies, but no promise.
 const [first,copy]=pick()
 return copy?pick()[0]:first
}
function beltFrom(enemy,seconds,random){
 const B=fortuneRules.belt,level=Math.min(s.lv,spoilsLevel(enemy)),kind=beltFor(level),better=o=>o?.belt&&beltKinds[o.belt].cells>=beltKinds[kind].cells
 const base=fortuneBase(B,enemy,seconds)*([...s.eq,...s.bag,...s.storage||[],...pendingDrops].some(better)?1:B.missing)
 return random()<base?makeBelt(kind,level,lootQuality([...B.quality,0,0],1,random)):null
}
// Called once for a victory, besides lootFrom(). Spends the time worked and moves the debts of the hero.
function fortuneFrom(enemy,random=rand){
 if(enemy.raised)return []
 const seconds=toil,found=[];toil=0
 const P=lootProfiles[lootSettings.profile]
 if(P.fortune){
  const debts=s.fortune??=[0,0,0]
  for(const q of [5,4,3]){
   const [came,debt]=fortuneThrow(fortuneBase(fortuneRules.kinds[q],enemy,seconds)*P.fortune,debts[q-3]/FORTUNE_UNIT,random)
   debts[q-3]=Math.round(debt*FORTUNE_UNIT)
   if(came)found.push(specialThing(q,enemy,random))
  }
 }
 const belt=beltFrom(enemy,seconds,random)
 if(belt)found.push(belt)
 return found
}
// A flask goes straight into a free cell. With a full belt none falls, so none is ever lost.
function potionFrom(enemy,random=rand){
 const F=fortuneRules.potion
 if(enemy.raised||!s.eq[6]||!s.potions.includes(null)||random()>=F[fortuneRank(enemy)])return null
 const open=Object.keys(potionKinds).filter(type=>potionKinds[type].level<=Math.min(s.lv,spoilsLevel(enemy)))
 const type=open[Math.max(0,open.length-(random()<F.best?1:2))]
 return addPotions(type,1,'loot')?type:null
}
