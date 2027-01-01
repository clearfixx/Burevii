// CORE-12B. Hunting Сиволап and Дзвонар again, and the six things only they leave. Nothing here draws: docs/CORE_12_UI_API.md.
// s.hunts lives in the save: how often a boss has fallen, how much active play is left until he returns, how many throws
// in a row brought nothing, and which of his things have ever been found. The story flags in west.js are never touched here.
const huntRules={
 respawn:huntWaitMax,     // seconds of active play
 idle:30,                 // longer without a step or a fight is not play
 apart:450,               // he never returns while the hero is this close to his ground
 chance:.2,miss:.037,most:.5, // the throw: the first one, more after every miss, never more than this
 // A boss of a repeated hunt against the formula of the game. share: how much of the hero's levels above the first level
 // of the boss goes into his strength; with more, a new level would make the fight harder (docs/BOSS_HUNTING.md).
 hp:2.5,atk:1.2,share:.65
}
const quarry={
 silver:{name:'Сиволап',land:'grove',things:['silverfang','silverhide','silverstep']},
 bell:{name:'Дзвонар',land:'chapel',things:['lastpeal','bellseal','bellvow']}
}
const quarryOf=u=>u.silver?'silver':u.bell?'bell':null
const storyWon=id=>{const w=west||outside?.west;return id==='bell'?!!w?.bell?.silent:!!w?.tracking?.won}
const quarryFoe=id=>(outside?.mobs||mobs).find(u=>u[id]&&quarryOf(u)===id)
// A hero who had beaten a boss before these rules: the victory counts, and the whole wait lies ahead.
function restoreHunts(){
 for(const id in quarry)if(storyWon(id)&&!s.hunts?.[id])(s.hunts??={})[id]={wins:1,left:huntRules.respawn,misses:0,found:[]}
}

// ---- His strength. The level on his name and of what he leaves is the hero's, never below his first one.
function huntStats(u,land){
 const first=land.min,level=Math.max(first,s.lv),at=s.lv<first?s.lv:Math.round(first+(level-first)*huntRules.share)
 const f=foeStats(foeKeys[u.name],at,zoneOf(world.id),{...land,max:rules.cap})
 return {...f,lv:level,max:Math.round(f.max*huntRules.hp),atk:f.atk*huntRules.atk}
}

// ---- The return.
let lull=0,surgeLeft=0
function riseQuarry(u){
 Object.assign(u,{hunted:true,dead:0,raised:false,fury:0,wind:0,swing:0,cd:0,stun:0,stride:0,spawn:.8})
 ;[u.x,u.y]=u.home
 resetPatrol(u);fitFoe(u,true)
}
function stepHunts(dt){
 if(surgeLeft>0)surgeLeft=Math.max(0,surgeLeft-dt)
 lull=hero.walk||hero.strife>0?0:lull+dt
 if(!s.hunts)return
 const plays=lull<=huntRules.idle&&!document.hidden
 for(const id in s.hunts){
  const h=s.hunts[id]
  if(h.left>0){if(plays)h.left=Math.max(0,h.left-dt);continue}
  if(!west)continue // he waits until the hero has left the caves
  const u=quarryFoe(id)
  if(!u?.dead||groundDistance(u)<huntRules.apart)continue
  riseQuarry(u);emitSurvival('bossReady',{boss:id,name:quarry[id].name,level:u.lv,x:u.x,y:u.y})
 }
}
// A victory, before the loot and in the same save with it.
function slayQuarry(u){
 const id=quarryOf(u)
 if(!id)return
 const h=(s.hunts??={})[id]??={wins:0,left:0,misses:0,found:[]}
 h.wins++;h.left=huntRules.respawn
 emitSurvival('bossSlain',{boss:id,name:quarry[id].name,level:u.lv,wins:h.wins,first:h.wins===1})
}

// ---- His own things: a throw apart from all other loot. With a thing already found the dice are thrown once more.
const huntChance=misses=>Math.min(huntRules.most,huntRules.chance+huntRules.miss*misses)
function exclusiveFrom(enemy,random=rand){
 const id=quarryOf(enemy),h=s.hunts?.[id]
 if(!h)return []
 if(random()>=huntChance(h.misses)){h.misses++;return []}
 h.misses=0
 const {things}=quarry[id],pick=()=>things[Math.floor(random()*things.length)]
 let key=pick();if(h.found.includes(key))key=pick()
 const fresh=!h.found.includes(key)
 if(fresh)h.found.push(key)
 const level=spoilsLevel(enemy),o=generateItem({unique:key,ilvl:Math.min(100,level+challengeRules().levels),...wornFrom(level)},random)
 emitSurvival('exclusiveFound',{boss:id,item:{...o},id:key,name:title(o),fresh,found:h.found.length,total:things.length})
 return [o]
}

// ---- Properties the game had no place for. Numbers stand in `uniques` (loot.js), what they do is here.
const specials={
 beast:{mark:'armor',name:'Захист від звірів',text:n=>'−'+n+'% шкоди'},
 surge:{mark:'speed',name:'Розгін після перемоги',text:n=>'+'+n+'% · '+specialRules.surge+' с'},
 stun:{mark:'power',name:'Оглушення',text:n=>n+'% · '+tenth(specialRules.stun)+' с'},
 lasting:{mark:'regen',name:'Втома й перезарядка зілля',text:n=>'−'+n+'% часу'},
 vow:{mark:'armor',name:'Захист нижче 35% здоров’я',text:n=>'−'+n+'% шкоди'}
}
const tenth=n=>String(+n.toFixed(1)).replace('.',',')
const specialRules={surge:4,stun:1.2,hardy:.5,rest:4,vowAt:.35}
const beasts=new Set(['fang','wolf','boar','leader','bear','silver'])
// What is left of a blow: the hide against beasts, the vow when little health is left.
function warded(a,foe){
 const r=a.raw,wild=r.beast&&beasts.has(foeKeys[foe.name])?1-r.beast/100:1
 return wild*(r.vow&&hero.hp<a.hp*specialRules.vowAt?1-r.vow/100:1)
}
// Everything that hampers the hero for a while passes through here, so a new hindrance needs no change of the seal.
const hinder=(seconds,a)=>seconds*(1-(a.raw.lasting||0)/100)
const surging=a=>surgeLeft>0&&a.raw.surge?1+a.raw.surge/100:1
// A landed blow may stun: no step and no blow. The named ones shake it off twice as fast, and nobody is stunned twice in a row.
function stunFoe(enemy,a){
 if(!a.raw?.stun||enemy.dead||time<enemy.steady||rand()*100>=a.raw.stun)return
 const seconds=specialRules.stun*(['miniboss','boss'].includes(lootRank({name:enemy.name}))?specialRules.hardy:1)
 enemy.stun=seconds;enemy.wind=0;enemy.steady=time+seconds+specialRules.rest
 emitSurvival('enemyStunned',{seconds,enemy:{name:enemy.name,x:enemy.x,y:enemy.y}})
}
function afterKill(){
 const n=calc().raw.surge
 if(!n)return
 surgeLeft=specialRules.surge;emitSurvival('surgeStarted',{percent:n,seconds:surgeLeft,x:hero.x,y:hero.y})
}
survivalEvents.push('bossReady','bossSlain','exclusiveFound','enemyStunned','surgeStarted')
// Until they have marks of their own, cards show them with the nearest existing one.
for(const key in specials){statNames[key]=specials[key].name;bonusMarks[key]=bonusMarks[specials[key].mark]}

// ---- What a book of trophies asks. Always copies.
function getBoss(id){
 const q=Object.hasOwn(quarry,id)?quarry[id]:null
 if(!q)return null
 const land=regions.find(r=>r.id===q.land),h=s.hunts?.[id],won=storyWon(id),u=quarryFoe(id)
 const alive=!!u&&!u.dead,state=!won?'story':alive?'alive':h?.left>0?'waiting':'near'
 return {id,name:q.name,land:{id:land.id,name:land.name},home:u?.home?.slice()??null,storyWon:won,wins:h?.wins||0,
  level:won?Math.max(land.min,s.lv):clamp(s.lv,land.min,land.max),firstLevel:land.min,state,available:won&&alive,
  respawn:{left:won?h?.left??0:null,total:huntRules.respawn},chance:huntChance(h?.misses||0),
  things:q.things.map(key=>getExclusive(key)),found:h?.found.length||0,total:q.things.length}
}
function getExclusive(key){
 const u=Object.hasOwn(uniques,String(key))?uniques[key]:null,boss=Object.keys(quarry).find(id=>quarry[id].things.includes(key))
 if(!u||!boss)return null
 return {id:key,name:u.name,boss,slot:u.slot,slotName:slots[u.slot],found:!!s.hunts?.[boss]?.found.includes(key),
  owned:[...s.eq,...s.bag,...s.storage||[],...pendingDrops].some(o=>o?.relic===key),
  traits:u.traits.map(([name,stat,value])=>({name,stat,value,special:!!specials[stat],about:specials[stat]?.name||statNames[({haste:'rate',evade:'dodge'})[stat]||stat]}))}
}
const hunting={on:onSurvival,events:['bossReady','bossSlain','exclusiveFound','enemyStunned','surgeStarted'],rules:{...huntRules},
 getBosses:()=>Object.keys(quarry).map(getBoss),getBoss,getExclusive}
globalThis.hunting=hunting
