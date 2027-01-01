// CORE-09.2. Regional levels of the extended pass. No drawing, nothing to save. docs/REGIONAL_PROGRESSION.md
// An enemy belongs to the land where he rises, not to the place where he is met. His level follows the hero only between
// the bounds of that land. Today's campaign, the caves and the other locations have no regions and keep their rules.
const regions=Object.freeze([
 {id:'camp',name:'Табір Вільних',min:1,max:5},
 {id:'crossing',name:'Переправа',min:4,max:8},
 {id:'mill',name:'Лісопильня',min:6,max:10},
 {id:'kilns',name:'Старі вуглярні',min:8,max:12},
 {id:'ford',name:'Вовчий брід',min:9,max:13},
 {id:'ridge',name:'Хребет Вітрів',min:10,max:15},
 {id:'grove',name:'Глухий бір',min:12,max:18},
 {id:'watch',name:'Біла Варта',min:15,max:20},
 {id:'east',name:'Східний увал',min:17,max:23},
 {id:'valley',name:'Долина полеглих',min:20,max:27},
 {id:'chapel',name:'Каплиця останньої варти',min:25,max:30}
].map(Object.freeze))
const regional=Object.freeze({
 reach:3,      // experience, coins and loot of a stronger enemy count at most this many levels above the hero
 deadly:5      // so many levels below the lower bound the land is called deadly
})
const hasRegions=()=>!world.id&&!!west?.valley
// Which land a point belongs to. The same borders as the names on the map.
function regionAt(x,y){
 if(!hasRegions())return null
 const id=x>=-354?y>=-400?'camp':y>=-1180?'crossing':D(x+1530,y+4130)<440?'chapel':'east':
  y>=-405?x>=-2070?'mill':'kilns':
  y>=-1390?x< -1010?'ford':y>=-1100?'crossing':'ridge':
  y>=-2550?x< -1940?'grove':x> -1050?'ridge':'watch':
  D(x+1530,y+4130)<440?'chapel':'valley'
 return regions.find(r=>r.id===id)
}
function regionOf(u){return u.pack?regionAt(world.pack.x,world.pack.y):regionAt(...(u.home||[u.x,u.y]))}
// Everything a sign, a map or a panel may want to know. danger: calm, fair, risky or deadly.
function regionDanger(r,lv=s.lv){
 if(!r)return null
 const below=r.min-lv
 return below>=regional.deadly?'deadly':below>0?'risky':lv>r.max?'calm':'fair'
}
function regionInfo(x=hero.x,y=hero.y,lv=s.lv){
 const r=regionAt(x,y);if(!r)return null
 return {id:r.id,name:r.name,min:r.min,max:r.max,recommended:r.min,foes:clamp(lv,r.min,r.max),danger:regionDanger(r,lv),
  gap:Math.max(0,r.min-lv),experience:Math.max(rules.floor,Math.exp(-rules.decay*Math.max(0,lv-r.max)))}
}
// The level at which a victory is paid: never far above the hero, so a weak one gains nothing by hunting the strong.
const spoilsLevel=u=>u.region?Math.min(u.lv,s.lv+regional.reach):s.lv
function victoryXp(u){
 const land=u.region&&regions.find(r=>r.id===u.region)
 return foeReward(foeKeys[u.name],s.lv,zoneOf(world.id),land&&u.hunted?{...land,max:rules.cap}:land)
}
