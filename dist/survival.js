// CORE-11. Belts, healing potions and the events of survival. Nothing here draws: docs/CORE_11_UI_API.md is for whoever does.
// The tables beltKinds and potionKinds stand in save-format.js, because the title screen checks saves without the game.
const potionRules={instant:.4,over:3,wait:potionWaitMax}

// ---- Life steal. Only weapons (0) and trinkets (4), only set pieces (4) and uniques (5): bounds in whole percent of the damage done.
const leechRange={4:[5,10],5:[8,15]}
const steals=o=>(o.j===0||o.j===4)&&(o.q===4&&suffix[o.post]?.[1]==='leech'||o.q===5&&!o.storm&&(o.relic?!!uniques[o.relic]?.traits?.some(t=>t[1]==='leech'):o.j===0))
// The same thing always gets the same number, on every device and at every loading.
// The rows of the time when this was first rolled, so moving a table changes nobody's thing.
const oldRow=(kind,o)=>{if(o[kind]==null)return '';const id=catalogue[kind][o[kind]],row=order3[kind].indexOf(id);return row<0?id:row}
function thingSeed(o){return lootSeed([o.j,o.q,o.n-(o.plus||0),o.level||1,o.ilvl||0,oldRow('pre',o),oldRow('set',o),o.weapon||'',o.relic||''].join())}
function leechRoll(o){const [low,high]=leechRange[o.q];return low+Math.floor(thingSeed(o)()*(high-low+1))}
const leechOf=o=>steals(o)?o.leech??leechRoll(o):0
// Things of the time before these rules. Forbidden life steal becomes a property the slot may have, chosen by its slot alone:
// recovery on a shield, power of critical blows on a weapon or a trinket. Quality, level, strength, forging and set are not touched.
const leechHeirs={0:'fury',2:'surge',4:'fury'}
function renewItem(o){
 if(o?.j===6&&!rules.beltWear&&(o.wear!=null||o.wearCarry!=null)){delete o.wear;delete o.wearCarry;return true}
 if(!o||o.relic&&!Object.hasOwn(uniques,o.relic))return false // a thing of a newer game is left as it is
 if(steals(o)){if(o.leech!=null)return false;o.leech=leechRoll(o);return true}
 delete o.leech
 if(suffix[o.post]?.[1]!=='leech')return false
 if(leechHeirs[o.j])o.post=rowOf('post',leechHeirs[o.j]);else delete o.post
 return true
}
function renewItems(h){
 let count=0
 for(const list of [h.eq,h.bag,h.storage,h.pendingDrops])for(const o of list||[])if(renewItem(o))count++
 return count
}
// Called for every landed blow with the health it really took. source: which blow it was.
let blowSerial=0
function stealLife(enemy,dealt,a,source){
 blowSerial++
 if(!(dealt>0)||!(a.leech>0)||hero.dead)return 0
 const healed=healHero(dealt*a.leech/100,a.hp,'leech')
 if(healed>0)emitSurvival('lifestealHeal',{amount:healed,damage:dealt,percent:a.leech,enemy:{name:enemy.name,x:enemy.x,y:enemy.y},hero:{x:hero.x,y:hero.y},source:{blow:blowSerial,move:source,weapon:weaponType(s.eq)}})
 return healed
}
// Where the percentage comes from: worn things with their wear counted, and bonuses of sets.
function getLifestealStats(){
 const v=calc(),sources=[]
 s.eq.forEach((o,slot)=>{
  if(!o)return
  for(const [name,key,n] of mods(o))if(key==='leech')sources.push({kind:'item',slot,name:title(o),property:name,percent:n*condition(o),whole:n})
 })
 collections.forEach((set,id)=>{const count=pieces(s.eq,id);bonuses(id).forEach(([key,n],i)=>{if(key==='leech'&&count>=2*(i+1))sources.push({kind:'set',set:id,name:set.name,percent:n,whole:n})})})
 return {percent:v.leech,sum:v.raw.leech,cap:rules.leechCap,sources}
}

// ---- Events. A listener that fails must never spoil a fight.
const survivalEvents=['potionUsed','potionHeal','potionAcquired','potionDiscarded','potionSelected','beltChanged','lifestealHeal']
const survivalListeners=new Map()
function onSurvival(type,listener){
 if(!survivalEvents.includes(type)||typeof listener!=='function')throw Error('survival event: '+type)
 if(!survivalListeners.has(type))survivalListeners.set(type,new Set())
 survivalListeners.get(type).add(listener)
 return ()=>{survivalListeners.get(type).delete(listener)}
}
let survivalHeld=null
const holdSurvival=list=>{survivalHeld=list}
function emitSurvival(type,data){
 if(survivalHeld)return void survivalHeld.push([type,data])
 for(const f of [...survivalListeners.get(type)||[]])try{f({type,time,...data})}catch(e){console.warn(e)}
}

// ---- Reasons. A code for the program and words for the player.
const survivalReasons={
 dead:'Герой лежить.',noBelt:'Спершу вдягни пояс.',empty:'Такого зілля в поясі немає.',cooldown:'Ще не минула перезарядка.',healthy:'Здоров’я повне.',
 level:'Для цього зілля замалий рівень.',unknown:'Немає такого зілля.',cell:'Немає такої комірки.',beltSmall:'У новий пояс не вмістяться всі зілля.',
 beltNotEmpty:'Спершу звільни пояс від зіль.',beltFull:'Пояс повний.',storage:'Не вдалося зберегти. Дію скасовано.',range:'Неправильна кількість.',far:'Рута продає зілля лише в таборі.',gold:'Бракує золота.'
}
const refuse=reason=>({ok:false,reason,message:survivalReasons[reason]})

// ---- The belt: the seventh thing on the hero. The flasks belong to the hero, their number is bounded by the belt he wears.
const beltCells=o=>o?beltKinds[o.belt].cells:0
const beltFor=lv=>Object.keys(beltKinds).filter(kind=>beltKinds[kind].from<=lv).at(-1)
const flasksIn=()=>(s.potions||[]).filter(Boolean).length
// n repeats the number of cells, so every list of items shows it. A belt has no affixes and cannot be forged.
function makeBelt(kind=beltFor(s.lv),level=beltKinds[kind].from,quality=0){
 return {j:6,q:quality,n:beltKinds[kind].cells,level,belt:kind}
}
// Every hero of six things gets his belt and four flasks here, once: afterwards he has seven places for good, with or without a belt.
function outfitBelt(h){
 if(h.eq.length>6)return false
 h.eq.push(makeBelt('worn',1))
 h.potions=Array(beltKinds.worn.cells).fill('minor');h.potion='minor';h.potionWait=0
 return true
}
// Why this belt (or none at all) cannot take the place of the worn one. null: it can.
function beltRefusal(next){
 const count=flasksIn()
 return count<=beltCells(next)?null:next?'beltSmall':'beltNotEmpty'
}
// After the belt has changed: the flasks keep their cells where there is room for that, otherwise they close up.
function fitCells(){
 const size=beltCells(s.eq[6]),old=s.potions||[]
 const kept=old.slice(size).some(Boolean)?old.filter(Boolean):old
 s.potions=Array.from({length:size},(_,i)=>kept[i]||null)
 emitSurvival('beltChanged',getBeltState())
}

// ---- Potions.
let flask=null // the one that is working now: what is left to heal, how fast, what has been healed since the last event
function stopPotion(){flask=null}
const potionCount=type=>(s.potions||[]).filter(p=>p===type).length
const bestPotion=lv=>Object.keys(potionKinds).filter(type=>potionKinds[type].level<=lv).at(-1)
function canUsePotion(type=s.potion){
 if(!Object.hasOwn(potionKinds,type??''))return refuse('unknown')
 if(hero.dead)return refuse('dead')
 if(!s.eq[6])return refuse('noBelt')
 if(!potionCount(type))return refuse('empty')
 if(s.lv<potionKinds[type].level)return refuse('level')
 if(s.potionWait>0)return {...refuse('cooldown'),wait:s.potionWait}
 // The bar shows whole points, so a hero who looks healthy never wastes a flask.
 if(Math.ceil(hero.hp)>=calc().hp)return refuse('healthy')
 return {ok:true}
}
function healHero(amount,max=calc().hp,way='potion'){
 const was=hero.hp
 hero.hp=Math.max(was,Math.min(max,was+amount))
 tallyHeal(way,hero.hp-was)
 return hero.hp-was
}
function usePotion(type=s.potion){
 const can=canUsePotion(type)
 if(!can.ok)return can
 const cell=s.potions.indexOf(type),{heal}=potionKinds[type]
 s.potions[cell]=null;s.potionWait=hinder(potionRules.wait,calc())
 const healed=healHero(heal*potionRules.instant),rest=heal*(1-potionRules.instant)
 flask={type,left:rest,rate:rest/potionRules.over,done:0,since:0}
 emitSurvival('potionUsed',{potion:type,cell,x:hero.x,y:hero.y,left:potionCount(type)})
 emitSurvival('potionHeal',{potion:type,phase:'instant',amount:healed,x:hero.x,y:hero.y})
 save()
 return {ok:true,potion:type,cell,healed}
}
// Part of every tick(), on the clock of the game: an open panel stops the cooldown and the healing together with the enemies.
function stepPotions(dt,max){
 if(s.potionWait>0)s.potionWait=Math.max(0,s.potionWait-dt)
 if(!flask)return
 if(hero.dead||hero.hp<=0)return stopPotion()
 const part=Math.min(flask.left,flask.rate*dt)
 flask.left-=part;flask.since+=dt;flask.done+=healHero(part,max)
 const over=flask.left<=1e-9
 if(over||flask.since>=.5){
  if(flask.done>0)emitSurvival('potionHeal',{potion:flask.type,phase:'over',amount:flask.done,x:hero.x,y:hero.y})
  flask.done=flask.since=0
 }
 if(over)stopPotion()
}
// Puts flasks into free cells and says how many went in. Whoever calls it saves, together with whatever the flasks cost.
function addPotions(type,count=1,source='find'){
 let put=0
 for(let i=0;i<(s.potions||[]).length&&put<count;i++)if(!s.potions[i]){s.potions[i]=type;put++}
 if(put){if(!potionCount(s.potion))s.potion=type;emitSurvival('potionAcquired',{potion:type,count:put,source})}
 return put
}
function selectPotion(type){
 if(!Object.hasOwn(potionKinds,type??''))return refuse('unknown')
 s.potion=type;save();emitSurvival('potionSelected',{potion:type})
 return {ok:true,potion:type}
}
function discardPotion(cell){
 if(!Number.isInteger(cell)||cell<0||cell>=(s.potions||[]).length)return refuse('cell')
 const type=s.potions[cell]
 if(!type)return refuse('empty')
 s.potions[cell]=null
 if(save()===false){s.potions[cell]=type;return refuse('storage')}
 emitSurvival('potionDiscarded',{potion:type,cell})
 return {ok:true,potion:type,cell}
}

// ---- Рута sells flasks. All or nothing: gold leaves the purse only together with flasks that have found their cells.
const healerHere=()=>!hero.dead&&inCamp()&&people.some(u=>u.role==='heal')
function getPotionPrice(type,quantity=1){
 return Object.hasOwn(potionKinds,type??'')?potionKinds[type].price*quantity:null
}
// What a purchase would cost and why it may be refused. Changes nothing.
function quotePotions(type,quantity=1){
 if(!Object.hasOwn(potionKinds,type??''))return refuse('unknown')
 const each=potionKinds[type].price,free=(s.potions||[]).filter(p=>!p).length
 const info={potion:type,quantity,each,total:each*quantity,gold:s.gold,free,affordable:Math.min(free,Math.floor(s.gold/each))}
 const reason=hero.dead?'dead':!healerHere()?'far':!s.eq[6]?'noBelt':s.lv<potionKinds[type].level?'level':
  !Number.isInteger(quantity)||quantity<1?'range':!free||quantity>free?'beltFull':info.total>s.gold?'gold':null
 return reason?{...info,...refuse(reason)}:{ok:true,...info}
}
function buyPotion(type=s.potion,quantity=1){
 const quote=quotePotions(type,quantity)
 if(!quote.ok)return quote
 const cells=s.potions.slice(),chosen=s.potion,gold=s.gold
 s.gold-=quote.total
 const held=[]
 // The event waits for the save: nobody is told about flasks that were taken back.
 holdSurvival(held);const put=addPotions(type,quantity,'healer');holdSurvival(null)
 if(put!==quantity||save()===false){s.gold=gold;s.potions=cells;s.potion=chosen;return {...quote,...refuse('storage')}}
 tallyGold('out.potions',quote.total)
 for(const [event,data] of held)emitSurvival(event,data)
 return {...quote,gold:s.gold,bought:put}
}
// Every free cell with one kind. If the purse is too thin nothing is bought; `affordable` says how many would do.
function fillBelt(type=s.potion){
 return buyPotion(type,Math.max(1,(s.potions||[]).filter(p=>!p).length))
}

// ---- What an interface asks. Always copies: a screen cannot change the hero by accident.
function getPotionTypes(){
 return Object.entries(potionKinds).map(([id,p])=>({id,...p,open:s.lv>=p.level,count:potionCount(id)}))
}
function getPotionCooldown(){return {left:s.potionWait||0,total:Math.max(s.potionWait||0,hinder(potionRules.wait,calc())),ready:!(s.potionWait>0)}}
function getActivePotion(){
 const type=s.potion??null
 return type&&{id:type,...potionKinds[type],count:potionCount(type),can:canUsePotion(type)}
}
function getBeltState(){
 const o=s.eq[6],cells=(s.potions||[]).slice(),counts=Object.fromEntries(Object.keys(potionKinds).map(type=>[type,potionCount(type)]))
 return {belt:o?{kind:o.belt,name:beltKinds[o.belt].name,quality:o.q,level:o.level,wear:o.wear||0,wears:wears(o)}:null,
  capacity:beltCells(o),cells,used:cells.filter(Boolean).length,free:cells.filter(p=>!p).length,counts,active:s.potion??null,cooldown:getPotionCooldown(),
  healing:flask&&{potion:flask.type,left:flask.left,perSecond:flask.rate}}
}
function canWearBelt(o){
 if(o&&!allows(o))return refuse('level')
 const reason=beltRefusal(o)
 return reason?refuse(reason):{ok:true}
}
const survival={on:onSurvival,events:survivalEvents.slice(),reasons:survivalReasons,getBeltState,getPotionTypes,getPotionCooldown,getActivePotion,
 selectPotion,canUsePotion,usePotion,discardPotion,canWearBelt,getLifestealStats,getPotionPrice,quotePotions,buyPotion,fillBelt}
globalThis.survival=survival
