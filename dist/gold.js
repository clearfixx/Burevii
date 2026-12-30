// CORE-05.7. Where gold comes from and what it is worth. Every number of the money economy is here; docs/GOLD.md explains it.
const goldRules={
 // A victory pays (base + level * growth) * sqrt(weight of the enemy) * might * difficulty * place.
 coins:{base:10,growth:.125,difficulty:[1,1.4,2.1],place:{2:1.6}},
 // pieceValue(level): the price of one set piece, a little over an hour of play. All other prices are shares of it.
 piece:[300,170,3.7],
 wares:{2:.1,3:.3,4:1},
 forge:{first:.04,growth:1.8,quality:[.5,.65,.8,1,1,1.15],cap:3,every:10},
 hours:4 // how long Лада keeps the same goods
}
function coinsFrom(u){
 const c=goldRules.coins,weight=rules.foes[foeKeys[u.name]]?.[4]||1
 return Math.max(1,Math.round((c.base+s.lv*c.growth)*Math.sqrt(weight)*(u.might||1)*c.difficulty[s.difficulty||0]*(c.place[world.id]||1)))
}
function pieceValue(lv){
 const [a,b,c]=goldRules.piece
 return a+b*lv+c*lv*lv
}
const tidy=n=>n<200?Math.max(1,Math.round(n)):n<2000?Math.round(n/5)*5:Math.round(n/50)*50
// Three steps up to level 19, as it always was: with a fourth one a level 10 hero in a full set would beat the troll mage's guard.
// Then one more for every ten levels of the item. Each step still adds one point.
function forgeCap(o){return goldRules.forge.cap+Math.max(0,Math.floor((o.level||1)/goldRules.forge.every)-1)}
function forgePrice(o){
 const f=goldRules.forge
 return tidy(pieceValue(o.level||1)*f.first*f.growth**(o.plus||0)*f.quality[o.q])
}
function buyPrice(o){return o.ware?tidy(pieceValue(o.level||1)*goldRules.wares[o.q]):20}

// Лада's better goods: a rare thing, an epic thing and a piece of the set the hero is gathering.
function wantedPiece(turn){
 const own=[...s.eq,...s.bag,...s.storage,...pendingDrops].filter(o=>o?.set!=null)
 const best=collections.map((_,set)=>slots.map((_,j)=>Math.max(0,...own.filter(o=>o.set===set&&o.j===j).map(o=>o.level||1))))
 // A piece ten levels behind the hero counts as missing, so the gathering never quite ends while he grows.
 const have=best.map(list=>list.filter(lv=>lv>Math.max(0,s.lv-10)).length)
 const open=have.map((n,set)=>set).filter(set=>have[set]<6)
 if(!open.length)return null
 const most=Math.max(...open.map(set=>have[set])),leaders=open.filter(set=>have[set]===most)
 const worn=leaders.find(set=>s.eq.some(o=>o?.set===set)),set=worn??leaders[turn%leaders.length]
 const missing=best[set].map((lv,j)=>lv>Math.max(0,s.lv-10)?-1:j).filter(j=>j>=0)
 return {set,slot:missing[turn%missing.length]}
}
function showcase(turn){
 const seed=[turn,s.lv,crossing?.journey].join(),r=lootSeed(seed),weapon=weaponType(s.eq)==='sword'?'sword':'axe'
 const item=(quality,slot,more={})=>({...generateItem({level:s.lv,quality,slot,...(slot?{}:{weapon}),...more},r),ware:true})
 const list=[item(2,Math.floor(r()*6)),item(3,Math.floor(r()*6))],want=wantedPiece(turn)
 if(want)list.push(item(4,want.slot,{set:want.set}))
 return list
}
let waresKey=''
// Called whenever the counter is opened: the same goods stay the same objects until something about them changes.
function refreshWares(){
 if(!crossing?.queue)return
 const turn=Math.floor(Date.now()/36e5/goldRules.hours),want=wantedPiece(turn),key=[turn,s.lv,want?.set,want?.slot,weaponType(s.eq)].join()
 if(key===waresKey)return
 waresKey=key
 for(let i=stock.length-1;i>=0;i--)if(stock[i].ware)stock.splice(i,1)
 stock.push(...showcase(turn))
}
