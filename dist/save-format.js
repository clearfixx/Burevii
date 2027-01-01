// Shared by the title screen, journey loader and backup importer.
// Larger than anything a browser lets the game keep in localStorage, so every hero that could be saved can be carried away.
const maxBackup=16*1024*1024
// The one rule for forging: the smith, the generator, the workshop and every loaded save ask here.
// It stands in this file because the title screen checks backups without the rest of the game.
// Three steps up to level 19: with a fourth one a level 10 hero in a full set would beat the troll mage's guard.
// Then one more for every ten levels of the item. Each step adds one point.
function forgeCap(o){return o.j===6?0:3+Math.max(0,Math.floor((o.level||1)/10)-1)}
// CORE-11. The belt is the seventh thing on the hero. Its kind alone decides how many flasks he can carry.
const beltKinds={
  worn:{name:'Потертий шкіряний пояс',cells:4,from:1},
  hunter:{name:'Мисливський пояс',cells:8,from:10},
  warrior:{name:'Пояс дружинника',cells:12,from:20},
  warlord:{name:'Бойовий пояс воєводи',cells:16,from:30}
}
const potionKinds={
  minor:{name:'Мале лікувальне зілля',heal:35,level:1,price:8},
  regular:{name:'Лікувальне зілля',heal:80,level:10,price:40},
  major:{name:'Велике лікувальне зілля',heal:160,level:20,price:100},
  superior:{name:'Вишукане лікувальне зілля',heal:280,level:30,price:200}
}
const potionWaitMax=5,huntWaitMax=1200
function decodeHeroData(text){
  return JSON.parse(text,(key,value)=>{
    if(['__proto__','prototype','constructor'].includes(key)||/[<>"`&]/.test(key)||
      (typeof value==='string'&&/[<>"`&]/.test(value))||
      (typeof value==='number'&&!Number.isFinite(value)))throw Error()
    return value
  })
}
function parseBackup(text){
  if(text.length>maxBackup)throw Error()
  const file=decodeHeroData(text)
  if(file.format!=='burevii-hero-1')throw Error()
  // The record of a slot taken by hand is no file: its queue lies elsewhere.
  if(file.hero.parts?.length)throw Error()
  delete file.hero.parts;delete file.hero.gen;delete file.hero.seal
  return validateHero(strictNames(file.hero))
}
// CORE-14C. The number of the format a hero is written in. 1: the first game. 2: one text with the whole queue. 3: generations, docs/SAVE_STORAGE.md
// Every step knows only the format before it. Step 1 needs the rules of the game and stays there: migrate().
// 4: things name their set and their affixes instead of giving the number of a table row. docs/SAVE_NAMES.md
const heroFormat=4,heroSteps={
  2(h){h.v=3}, // the same hero, only kept in another way
  3(h){for(const o of thingsOf(h))for(const kind in order3)if(o[kind]!=null)o[kind]=order3[kind][o[kind]]??-1;h.v=4}
}
// CORE-15B. While the game runs, a thing holds numbers of rows; a record and a file hold these names. The tables of the game say the order
// (nameTables() in items.js), so rows may be moved and added. A name that has ever been saved is never given to another row.
const catalogue={
  set:['watch','andilar','icefang','blackwing'],
  pre:['steel','frost','nimble','tempered','swift'],
  post:['falcon','surge','silence','fury','blood','shadow']
}
// Names that were given up, and who stands for them now: {set:{'old name':'new name'}}.
const renamed={set:{},pre:{},post:{}}
// The rows as they stood when records still gave numbers. This never changes, whatever becomes of the tables.
const order3={set:['watch','andilar','icefang','blackwing'],pre:['steel','frost','nimble','tempered','swift'],post:['falcon','surge','silence','fury','blood','shadow']}
const thingsOf=h=>[h.eq,h.bag,h.storage,h.pendingDrops].flatMap(list=>Array.isArray(list)?list.filter(o=>o&&typeof o==='object'):[])
const newerThing=name=>Object.assign(Error('newer: '+name),{newer:true})
// Names into numbers, in place. Numbers stay: the hero of a running game has them already.
function numberThing(o){
  for(const kind in catalogue)if(typeof o[kind]==='string'){const name=renamed[kind][o[kind]]??o[kind],row=catalogue[kind].indexOf(name);if(row<0)throw newerThing(name);o[kind]=row}
  return o
}
// A copy with names, for a record. by: another order, for games that still want numbers; undefined if they do not know the thing.
function namedThing(o){
  if(o?.set==null&&o?.pre==null&&o?.post==null)return o
  const x={...o};for(const kind in catalogue)if(x[kind]!=null)x[kind]=catalogue[kind][x[kind]];return x
}
function oldThing(o){
  if(o?.set==null&&o?.pre==null&&o?.post==null)return o
  const x={...o};for(const kind in catalogue)if(x[kind]!=null){x[kind]=order3[kind].indexOf(catalogue[kind][x[kind]]);if(x[kind]<0)throw newerThing(o[kind])}return x
}
const withThings=(h,f)=>{const x={...h};for(const list of ['eq','bag','storage','pendingDrops'])if(Array.isArray(x[list]))x[list]=x[list].map(f);return x}
// A record of format 4 must not hold numbers: nobody could say of which table.
function strictNames(h){if(h.v>=4)for(const o of thingsOf(h))for(const kind in catalogue)if(typeof o[kind]==='number')throw Error();return h}
const isNewer=h=>Number.isSafeInteger(h?.v)&&h.v>heroFormat
function modernHero(h){while(heroSteps[h.v])heroSteps[h.v](h);if(h.v===heroFormat)thingsOf(h).forEach(numberThing);return h}
// A file says 2 as long as older games know everything the hero has: then they can open it too. Otherwise it speaks the newest format.
function heroFile(h){
  let hero=h
  if(h.v===heroFormat)try{hero={...withThings(h,oldThing),v:2}}catch{hero=withThings(h,namedThing)}
  return JSON.stringify({format:'burevii-hero-1',hero})
}
// lab marks a hero of the test mode. It never opens as a real one: not from a slot, not from a backup.
function validateHero(h,legacy=false,lab=false){
  if(isNewer(h))throw Object.assign(Error('newer'),{newer:true})
  if(h.lab&&!lab)throw Error()
  modernHero(h)
  const nat=n=>Number.isSafeInteger(n)&&n>=0
  const item=o=>o&&(o.wearCarry==null||nat(o.wearCarry)&&o.wearCarry<10)&&(o.level==null||nat(o.level)&&o.level<=100)&&(o.wear==null||nat(o.wear)&&o.wear<=100)&&(o.ilvl==null||nat(o.ilvl)&&o.ilvl>0&&o.ilvl<=100)&&nat(o.j)&&o.j<7&&(o.j===6?Object.hasOwn(beltKinds,String(o.belt))&&o.q<4&&o.pre==null&&o.post==null&&o.set===undefined:o.belt==null)&&nat(o.q)&&o.q<6&&nat(o.n)&&(o.plus==null||nat(o.plus)&&o.plus<=forgeCap(o))&&(o.set===undefined||o.q===4&&nat(o.set)&&o.set<catalogue.set.length)&&
    (o.pre==null||nat(o.pre)&&o.pre<catalogue.pre.length)&&(o.post==null||nat(o.post)&&o.post<catalogue.post.length)&&
    (o.leech==null||nat(o.leech)&&o.leech<=15&&(o.j===0||o.j===4)&&o.q>3)&&
    (o.relic==null||o.q===5&&typeof o.relic==='string'&&/^[a-z]{2,24}$/i.test(o.relic))
  if(h.difficulty!=null&&(!nat(h.difficulty)||h.difficulty>2))throw Error()
  if((h.v!==heroFormat&&!(legacy&&(h.v===1||h.v==null)))||!nat(h.lv)||h.lv<1||h.lv>60||
    ![h.gold,h.xp,h.points,h.k].every(nat)||!Array.isArray(h.a)||h.a.length!==6||!h.a.every(nat)||
    !Array.isArray(h.eq)||![6,7].includes(h.eq.length)||!h.eq.every((o,j)=>o===null||item(o)&&o.j===j)||
    !Array.isArray(h.bag)||h.bag.length>36||!h.bag.every(item))throw Error()
  for(const list of [h.storage,h.pendingDrops])if(list!=null&&(!Array.isArray(list)||!list.every(item)))throw Error()
  for(const record of [h.skills,h.hunt,h.quests,h.down])if(record!=null&&(typeof record!=='object'||Array.isArray(record)))throw Error()
  if(h.found!=null&&!Array.isArray(h.found))throw Error()
  if(h.storage?.length>36||Object.values(h.down||{}).some(t=>!Number.isFinite(t)||t<0))throw Error()
  if(h.quests?.book!==undefined&&(!nat(h.quests.book)||h.quests.book>4))throw Error()
  if(h.played!=null&&!nat(h.played))throw Error()
  // Six things: a hero from before the belts, he has no flasks yet. outfitBelt() gives him both.
  const flasks=h.potions??[],cells=h.eq[6]?beltKinds[h.eq[6].belt].cells:0
  if(!Array.isArray(flasks)||flasks.length>cells||!flasks.every(p=>p===null||Object.hasOwn(potionKinds,String(p))))throw Error()
  if(h.potion!=null&&!Object.hasOwn(potionKinds,String(h.potion)))throw Error()
  if(h.potionWait!=null&&!(Number.isFinite(h.potionWait)&&h.potionWait>=0&&h.potionWait<=potionWaitMax))throw Error()
  // CORE-11. How long epic things, set pieces and uniques have been awaited, in ten-thousandths of one.
  if(h.fortune!=null&&(!Array.isArray(h.fortune)||h.fortune.length!==3||!h.fortune.every(n=>nat(n)&&n<=5e4)))throw Error()
  // CORE-12B. The hunts: victories, seconds until the return, throws in vain, things ever found.
  if(h.hunts!=null&&(typeof h.hunts!=='object'||Array.isArray(h.hunts)||!Object.entries(h.hunts).every(([id,x])=>['silver','bell'].includes(id)&&x&&nat(x.wins)&&x.wins>0&&
    Number.isFinite(x.left)&&x.left>=0&&x.left<=huntWaitMax&&nat(x.misses)&&Array.isArray(x.found)&&x.found.length<=24&&new Set(x.found).size===x.found.length&&x.found.every(key=>typeof key==='string'&&/^[a-z]{2,24}$/i.test(key)))))throw Error()
  h.skills??={}
  for(const [id,n] of Object.entries(h.skills))if(!['axe','sword','parry','stamina','recovery'].includes(id)||!nat(n)||n<1||n>100)throw Error()
  return h
}
