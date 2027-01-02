// CORE-05. Loot mathematics: who drops, how much, of what quality, and how an item is made. Nothing here draws or stores.
// docs/LOOT_ENGINE.md explains the profiles. The names and values of affixes, relics and sets stay in items.js.
const lootRanks=['ordinary','strong','elite','miniboss','boss']
const lootProfiles={
 // The game as it is played now: every enemy drops, quality up to rare comes from roll(), everything better from fortune.js.
 // fortune: the share of the full number of epic things, set pieces and uniques. Profiles without it throw them the old way.
 development:{name:'Development',always:true,fortune:1},
 // The starting numbers of CORE-05. An experiment: nothing in the game switches it on.
 release:{name:'Release',
  chance:{ordinary:.15,strong:.30,elite:.60,miniboss:1,boss:1},count:{boss:[2,3]},
  quality:[50,30,15,4,.8,.2],
  luck:{ordinary:1,strong:1.15,elite:1.4,miniboss:2,boss:3}},
 // What the simulations of CORE-05.6 suggest instead: docs/ECONOMY_BALANCE.md. Also only an experiment.
 proposal:{name:'Пропозиція',
  chance:{ordinary:.15,strong:.25,elite:.45,miniboss:1,boss:1},count:{boss:[2,3]},
  quality:[52,31.5,14,1.75,.7,.05],
  luck:{ordinary:1,strong:1.15,elite:1.4,miniboss:2,boss:3}}
}
// The workshop changes these on a copy of the hero. A new page always starts from here.
const lootDefault='development'
const lootSettings={profile:lootDefault,amount:1,minQuality:0}

// Every unique item there is. `only` binds it to its owners in all profiles.
// Things of single bosses stand at the end: key:{slot,only:[owner],name,traits:[[title,stat,value],…]}. An item with traits
// remembers its key as `relic`, so several of them can share a slot. Life steal in traits: slots 0 and 4 only, 8…15 percent.
const uniques={
 tooth:{slot:0,only:['Сивогрив']},cuirass:{slot:1},gate:{slot:2},trail:{slot:3},silence:{slot:4},crown:{slot:5},
 storm:{slot:4,storm:true,only:['Вінець Бурі']},
 // CORE-12B. Only by the throw of exclusiveFrom() in hunt.js: no other table, channel or trader knows them. Keys are for ever.
 silverfang:{slot:4,exclusive:true,only:['Сиволап'],name:'Ікло Сиволапа',traits:[['Спрага','leech',12],['Хватка','crit',30]]},
 silverhide:{slot:1,exclusive:true,only:['Сиволап'],name:'Шкура ватажка',traits:[['Загривок','beast',20],['Міць','hp',45]]},
 silverstep:{slot:3,exclusive:true,only:['Сиволап'],name:'Вовчий крок',traits:[['Погоня','surge',30],['Лють','haste',40]]},
 lastpeal:{slot:0,exclusive:true,only:['Дзвонар'],name:'Останній передзвін',traits:[['Передзвін','stun',15],['Відлуння','atk',5]]},
 bellseal:{slot:4,exclusive:true,only:['Дзвонар'],name:'Печатка мовчання',traits:[['Мовчання','lasting',30],['Спокій','regen',30]]},
 bellvow:{slot:5,exclusive:true,only:['Дзвонар'],name:'Обітниця Дзвонаря',traits:[['Обітниця','vow',30],['Віра','armor',18]]}
}
// CORE-10.1. What a named enemy of a story certainly leaves, in every profile and on every difficulty. The weights go by the
// quality number of an item: 2 rare, 3 epic, 4 a piece of a set, 5 unique. docs/MINIBOSS_LOOT.md
const trophyQuality=[0,0,65,25,2,8]
// Tables of single enemies: `always` replaces the roll, `uniques` come up in half of the unique drops of their owner,
// `share` instead of the half, `trophy` is the quality of the first thing he leaves. Something only he owns is added to `uniques` here and there.
const lootTables={
 'Дзвонар':{trophy:trophyQuality,uniques:[]},
 'Сиволап':{trophy:trophyQuality,uniques:[]},
 'Вінець Бурі':{always:['storm']},
 'Сивогрив':{uniques:['tooth']}
}
function lootRank(u){
 const base={bear:1,troll:1,knight:2,thief:2,leader:3,crown:3,mage:3,bell:3,silver:3,guardian:4}[foeKeys[u.name]]||0
 return lootRanks[base<3&&u.might?base+1:base]
}
function owns(id,name){
 const only=uniques[id].only
 return !only||only.includes(name)
}

// The same seed gives the same items on every device.
function lootSeed(seed){
 let a=typeof seed==='string'?[...seed].reduce((h,ch)=>Math.imul(h^ch.codePointAt(0),16777619),2166136261):seed|0
 return ()=>{
  a=a+0x6d2b79f5|0
  let t=Math.imul(a^a>>>15,1|a)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return ((t^t>>>14)>>>0)/4294967296
 }
}
const affixFits=(list,j,q)=>list.map((x,i)=>x[3].includes(j)&&(q==null||!x[4]||x[4].includes(q))?i:-1).filter(i=>i>=0)
// Everything a finished item must satisfy. An empty list means a sound item.
function itemFaults(o){
 const bad=[],int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
 if(!o||typeof o!=='object')return ['item']
 if(!int(o.j,0,6))bad.push('slot')
 if(o.j===6?!Object.hasOwn(beltKinds,String(o.belt))||o.q>3||o.n!==beltKinds[o.belt].cells||(o.level||1)<beltKinds[o.belt].from:o.belt!=null)bad.push('belt')
 if(!int(o.q,0,5))bad.push('quality')
 if(!int(o.n,1,99999))bad.push('power')
 if(o.level!=null&&!int(o.level,1,rules.cap))bad.push('level')
 if(o.ilvl!=null&&!int(o.ilvl,1,100))bad.push('ilvl')
 if(o.pre!=null&&!(o.q>=1&&o.q<=4&&prefix[o.pre]?.[3].includes(o.j)))bad.push('prefix')
 if(o.post!=null&&!(o.q>=2&&o.q<=4&&suffix[o.post]?.[3].includes(o.j)))bad.push('suffix')
 if(o.post!=null&&suffix[o.post]?.[4]&&!suffix[o.post][4].includes(o.q))bad.push('suffix')
 if(steals(o)?!int(o.leech,...leechRange[o.q]):o.leech!=null)bad.push('leech')
 if(o.set!=null&&!(o.q===4&&int(o.set,0,collections.length-1)))bad.push('set')
 if(o.storm&&!(o.q===5&&o.j===uniques.storm.slot))bad.push('unique')
 if(o.relic!=null&&!(o.q===5&&Object.hasOwn(uniques,String(o.relic))&&uniques[o.relic].traits&&uniques[o.relic].slot===o.j))bad.push('unique')
 if(o.weapon!=null&&!(o.weapon==='sword'&&o.j===0&&o.q!==5))bad.push('weapon')
 if(o.wear!=null&&!int(o.wear,0,100))bad.push('wear')
 if(o.wearCarry!=null&&!int(o.wearCarry,0,9))bad.push('wear')
 if(o.plus!=null&&!int(o.plus,0,forgeCap(o)))bad.push('plus')
 return bad
}
// Whatever the request leaves out is rolled; whatever contradicts the rules is refused, never silently mended.
// slot, level, ilvl, quality, power, weapon ('axe' | 'sword'), prefix, suffix (index or null), set, unique, wear, plus.
function generateItem(spec={},random=rand){
 if(typeof random!=='function')random=lootSeed(random)
 const fail=code=>{throw Object.assign(Error('item: '+code),{code})}
 const known=['slot','level','ilvl','quality','power','weapon','prefix','suffix','set','unique','wear','plus','belt','leech']
 for(const key of Object.keys(spec))if(!known.includes(key))fail(key)
 const relic=spec.unique!=null?(Object.hasOwn(uniques,spec.unique)?uniques[spec.unique]:fail('unique')):null
 if(relic&&(spec.quality!=null&&spec.quality!==5||spec.slot!=null&&spec.slot!==relic.slot))fail('unique')
 const level=spec.level??s.lv,ilvl=spec.ilvl??level
 if(spec.belt!=null||spec.slot===6){
  if(spec.belt!=null&&!Object.hasOwn(beltKinds,String(spec.belt)))fail('belt')
  const o=makeBelt(spec.belt??beltFor(level),level,spec.quality??0)
  if(spec.wear&&wears(o))o.wear=spec.wear
  const faults=['power','weapon','prefix','suffix','set','plus','leech'].filter(k=>spec[k])
  if(spec.slot!=null&&spec.slot!==6)faults.push('slot')
  faults.push(...itemFaults(o));if(faults.length)fail(faults[0])
  return o
 }
 const q=relic?5:spec.quality??lootQuality(lootProfiles.release.quality,1,random)
 const j=relic?relic.slot:spec.slot??Math.floor(random()*6)
 const natural=itemPower(ilvl)*rules.item.quality[q]*(1+rules.item.spread*(random()+random()-1))
 const o={j,q,...(ilvl!==level?{ilvl}:{}),n:spec.power??Math.max(1,Math.round(natural)),level,stat:[0,1,4,2,5,3][j],min:Math.max(0,q-2)}
 const pick=(list,want)=>{
  if(want!==undefined)return want
  const fit=affixFits(list,j,q);return fit[Math.floor(random()*fit.length)]
 }
 if(spec.weapon==='sword')o.weapon='sword'
 else if(spec.weapon!=null&&(spec.weapon!=='axe'||j!==0))fail('weapon')
 else if(spec.weapon==null&&s.skills&&j===0&&q!==5&&random()<.5)o.weapon='sword'
 if(spec.set!=null)o.set=spec.set
 else if(q===4&&crossing?.queue)o.set=Math.floor(random()*collections.length)
 const pre=q&&q!==5||spec.prefix!=null?pick(prefix,spec.prefix):null
 const post=q>=2&&q!==5||spec.suffix!=null?pick(suffix,spec.suffix):null
 if(pre!=null)o.pre=pre
 if(post!=null)o.post=post
 if(relic?.storm)o.storm=true
 if(relic?.traits)o.relic=spec.unique
 if(steals(o)){const [low,high]=leechRange[q];o.leech=spec.leech??low+Math.floor(random()*(high-low+1))}
 else if(spec.leech!=null)fail('leech')
 if(spec.wear)o.wear=spec.wear
 if(spec.plus){o.plus=spec.plus;o.n+=spec.plus}
 const faults=itemFaults(o)
 if(faults.length)fail(faults[0])
 return o
}
// Six weights, common first. Luck multiplies the odds of the better end and never spoils the worse one.
function lootQuality(weights,luck,random){
 const sample=random(),r=sample/(luck-(luck-1)*sample),sum=weights.reduce((a,b)=>a+b,0)
 let edge=0
 for(let q=5;q>0;q--){edge+=weights[q]/sum;if(r<edge)return q}
 return 0
}

// Development quality. boss: 0 — ordinary enemy, 1 — boss, 2 — Сивогрив with his own table.
function roll(boss,random=rand,level=s.lv,most=5){
 if(s.k===1)return firstWeapon()
 const tier=s.difficulty||0
 // Odds adjustment preserves the low end of every loot table, including bosses.
 const sample=random(),boost=boss?1+.2*tier:challengeRules().quality
 const r=sample/(boost-(boost-1)*sample)
 const q=boss===2?(r<.01?5:r<.06?4:r<.20?3:r<.55?2:r<.90?1:0):boss?(r<.12?5:r<.44?4:r<.67?3:2):r<.002?5:r<.017?4:r<.04?3:r<.15?2:r<.46?1:0
 return generateItem({ilvl:level+challengeRules().levels,...wornFrom(level),quality:Math.max(Math.min(q,most),lootSettings.minQuality)},random)
}
// Things of a weaker land ask for less and are worth less.
const wornFrom=level=>level<s.lv?{level}:{}
// The very first victory always brings a decent weapon.
function firstWeapon(){
 return {j:0,n:8+[0,2,4][s.difficulty||0],...(s.difficulty?{level:s.lv,ilvl:s.lv+[0,3,7][s.difficulty]}:{}),q:1,pre:rowOf('pre','frost'),...(s.skills&&weaponType(s.eq)==='sword'?{weapon:'sword'}:{})}
}
function stormEye(level=s.lv){
 const ilvl=level+challengeRules().levels
 return {j:4,ilvl,n:Math.round(itemPower(ilvl)*rules.item.quality[5]),q:5,storm:true,level:Math.min(level,s.lv)}
}
function enemyReward(enemy,most=5){
 if(enemy.crowned)return stormEye(spoilsLevel(enemy))
 const o=roll(enemy.loot??(enemy.leader?2:enemy.i),rand,spoilsLevel(enemy),most)
 // A relic that belongs to somebody else gives way to one of the free relics.
 if(o.q!==5||owns(Object.keys(uniques)[o.j],enemy.name))return o
 const free=Object.keys(uniques).filter(id=>!uniques[id].only)
 return generateItem({level:o.level,ilvl:o.ilvl??o.level,unique:free[Math.floor(rand()*free.length)]})
}

// A unique thing of this enemy: his own ones in half of the cases, otherwise any that is not bound to somebody else.
function uniqueFrom(enemy,spec,random){
 const own=(lootTables[enemy.name]?.uniques||[]).filter(id=>owns(id,enemy.name))
 const pool=own.length&&random()<(lootTables[enemy.name].share??.5)?own:Object.keys(uniques).filter(id=>!uniques[id].storm&&!uniques[id].exclusive&&owns(id,enemy.name))
 return generateItem({...spec,unique:pool[Math.floor(random()*pool.length)]},random)
}
// The level is that of his land, as with everything else, so the hero who won can always wear it.
function trophyFrom(enemy,random){
 const level=spoilsLevel(enemy),spec={ilvl:Math.min(100,level+challengeRules().levels),...wornFrom(level)}
 const q=Math.max(lootQuality(lootTables[enemy.name].trophy,1,random),lootSettings.minQuality)
 return q===5?uniqueFrom(enemy,spec,random):generateItem({...spec,quality:q},random)
}

// A scarce profile: chance by rank, then quality by rank, difficulty and the gap between enemy and hero.
function scarceItem(enemy,P,random){
 const gap=(enemy.lv||s.lv)-s.lv,near=clamp(1+.02*gap,.5,1.4)
 const q=Math.max(lootQuality(P.quality,P.luck[lootRank(enemy)]*challengeRules().quality*near,random),lootSettings.minQuality)
 const from=enemy.region?spoilsLevel(enemy):s.lv+clamp(gap,-5,3),worn=enemy.region?wornFrom(from):{}
 const ilvl=Math.min(100,Math.max(1,from+challengeRules().levels))
 return q<5?generateItem({ilvl,...worn,quality:q},random):uniqueFrom(enemy,{ilvl,...worn},random)
}
// The one entrance for the game: what this enemy leaves behind, an array that may be empty.
function lootFrom(enemy,random=rand){
 if(enemy.raised)return []
 const P=lootProfiles[lootSettings.profile],whole=x=>Math.floor(x)+(x%1&&random()<x%1?1:0)
 // A named enemy falls once in a campaign and never leaves the hero with empty hands: his first thing has a table of its own.
 const least=lootTables[enemy.name]?.trophy&&!enemy.hunted?1:0,things=(count,make)=>Array.from({length:Math.max(least,count)},(_,i)=>i<least?trophyFrom(enemy,random):make())
 if(P.always)return things(whole(lootSettings.amount),()=>enemyReward(enemy,P.fortune?2:5))
 if(s.k===1&&!least)return [firstWeapon()]
 if(lootTables[enemy.name]?.always)return Array.from({length:Math.max(1,whole(lootSettings.amount))},()=>stormEye(spoilsLevel(enemy)))
 const rank=lootRank(enemy),[low,high]=P.count?.[rank]||[1,1]
 return things(whole(P.chance[rank]*(low+Math.floor(random()*(high-low+1)))*lootSettings.amount),()=>scarceItem(enemy,P,random))
}
