// Shared by the title screen, journey loader and backup importer.
// Larger than anything a browser lets the game keep in localStorage, so every hero that could be saved can be carried away.
const maxBackup=16*1024*1024
// The one rule for forging: the smith, the generator, the workshop and every loaded save ask here.
// It stands in this file because the title screen checks backups without the rest of the game.
// Three steps up to level 19: with a fourth one a level 10 hero in a full set would beat the troll mage's guard.
// Then one more for every ten levels of the item. Each step adds one point.
function forgeCap(o){return 3+Math.max(0,Math.floor((o.level||1)/10)-1)}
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
  return validateHero(file.hero)
}
// lab marks a hero of the test mode. It never opens as a real one: not from a slot, not from a backup.
function validateHero(h,legacy=false,lab=false){
  if(h.lab&&!lab)throw Error()
  const nat=n=>Number.isSafeInteger(n)&&n>=0
  const item=o=>o&&(o.wearCarry==null||nat(o.wearCarry)&&o.wearCarry<10)&&(o.level==null||nat(o.level)&&o.level<=100)&&(o.wear==null||nat(o.wear)&&o.wear<=100)&&(o.ilvl==null||nat(o.ilvl)&&o.ilvl>0&&o.ilvl<=100)&&nat(o.j)&&o.j<6&&nat(o.q)&&o.q<6&&nat(o.n)&&(o.plus==null||nat(o.plus)&&o.plus<=forgeCap(o))&&(o.set===undefined||o.q===4&&nat(o.set)&&o.set<4)&&
    (o.pre==null||nat(o.pre)&&o.pre<5)&&(o.post==null||nat(o.post)&&o.post<6)
  if(h.difficulty!=null&&(!nat(h.difficulty)||h.difficulty>2))throw Error()
  if((h.v!==2&&!(legacy&&(h.v===1||h.v==null)))||!nat(h.lv)||h.lv<1||h.lv>60||
    ![h.gold,h.xp,h.points,h.k].every(nat)||!Array.isArray(h.a)||h.a.length!==6||!h.a.every(nat)||
    !Array.isArray(h.eq)||h.eq.length!==6||!h.eq.every((o,j)=>o===null||item(o)&&o.j===j)||
    !Array.isArray(h.bag)||h.bag.length>36||!h.bag.every(item))throw Error()
  for(const list of [h.storage,h.pendingDrops])if(list!=null&&(!Array.isArray(list)||!list.every(item)))throw Error()
  for(const record of [h.skills,h.hunt,h.quests,h.down])if(record!=null&&(typeof record!=='object'||Array.isArray(record)))throw Error()
  if(h.found!=null&&!Array.isArray(h.found))throw Error()
  if(h.storage?.length>36||Object.values(h.down||{}).some(t=>!Number.isFinite(t)||t<0))throw Error()
  if(h.quests?.book!==undefined&&(!nat(h.quests.book)||h.quests.book>4))throw Error()
  if(h.played!=null&&!nat(h.played))throw Error()
  h.skills??={}
  for(const [id,n] of Object.entries(h.skills))if(!['axe','sword','parry','stamina','recovery'].includes(id)||!nat(n)||n<1||n>100)throw Error()
  return h
}
