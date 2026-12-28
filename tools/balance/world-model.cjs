'use strict'
// Кандидат CORE-01C: P2 + локації, ріст ворогів разом із героєм, довга крива досвіду. У гру НЕ інтегровано.
const P2=require('./p2-model.cjs'),P1=require('./proposed-model.cjs')
const WORLD={
  // entry — перевага еталонного героя над ворогом на вході в локацію.
  // pace — яку частку росту героя (у логарифмі) отримує ворог: 1 — складність стала, 0 — ворог не росте.
  // Менше за 1 дає відчуття прокачки: числа ворога ростуть завжди, але герой росте швидше.
  zones:[
    {name:'Локація 1',min:1,end:15,entry:.75,dodge:0},
    {name:'Локація 2',min:15,end:30,entry:.95,dodge:5},
    {name:'Локація 3',min:30,end:45,entry:1,dodge:10},
    {name:'Локація 4',min:45,end:60,entry:1.1,dodge:15}
  ],
  pace:.5,
  // Герой нижчий за мінімум локації: шкода ворога ×e^(gap·Δ²), шкода героя ділиться на корінь із цього.
  gap:.0135,gapMax:20,
  // Досвід: простий моб рівня λ дає 4+λ. first і second — мобів на рівні 1→2 і 2→3, далі зростання відрізками.
  // Кожен відрізок діє до свого рівня: підняття межі до 100 додає новий відрізок і не змінює пройдених рівнів.
  xp:{base:4,first:10,second:100,segments:[{to:60,growth:1.075},{to:100,growth:1}]},
  cap:60,
  decay:.12,floor:.01 // локацію переросли: −11 % досвіду за кожен рівень понад її межу
}
const zoneFor=lv=>WORLD.zones.reduce((b,z,i)=>lv>=z.min?i:b,0)
const at=(zone,hero)=>({zone,hero})
const levelIn=(zone,hero)=>Math.max(WORLD.zones[zone].min,hero)
const ratioTo=(curve,zone,hero,W=WORLD)=>{const m=W.zones[zone].min;return P2.poly(P2.PARAMS[curve],Math.max(m,hero))/P2.poly(P2.PARAMS[curve],m)}
// Наскільки герой випередив ворога: окремо за здоров'ям ворога (offence) і за його атакою (defence).
const lead=(curve,zone,hero,W=WORLD)=>W.zones[zone].entry*ratioTo(curve,zone,hero,W)**(1-W.pace)
const edge=(zone,hero,W=WORLD)=>Math.sqrt(lead('offence',zone,hero,W)*lead('defence',zone,hero,W))
const gapFactor=(zone,hero,W=WORLD)=>Math.exp(W.gap*Math.min(W.gapMax,Math.max(0,W.zones[zone].min-hero))**2)
// area: {zone,hero} або число — тоді береться локація, призначена для цього рівня.
function foe(key,area){
  const {zone,hero}=typeof area==='number'?at(zoneFor(area),area):area
  const lv=levelIn(zone,hero),f=P1.foe(key,lv,P2.PARAMS),g=gapFactor(zone,hero)
  return {...f,zone,dodge:WORLD.zones[zone].dodge,hp:Math.max(1,Math.round(f.hp/lead('offence',zone,hero)*Math.sqrt(g))),atk:f.atk/lead('defence',zone,hero)*g}
}
function mobs(lv,W=WORLD){
  if(lv===1)return W.xp.first
  let n=W.xp.second,from=2
  for(const s of W.xp.segments){const end=Math.min(lv,s.to-1);if(end>from){n*=s.growth**(end-from);from=end}}
  if(lv>from)n*=W.xp.segments.at(-1).growth**(lv-from)
  return n
}
const mobXp=(lv,W=WORLD)=>W.xp.base+lv
const need=lv=>Math.round(mobs(lv)*mobXp(lv))
const reward=(zone,hero,W=WORLD)=>Math.max(W.floor,Math.exp(-W.decay*Math.max(0,hero-W.zones[zone].end)))
const xpFor=(f,hero)=>Math.max(1,Math.round(mobXp(f.lv)*P2.PARAMS.xpRole[f.key]*reward(f.zone,hero)))
// Доступні всі локації, у яких герой досяг мінімального рівня.
const areas=lv=>WORLD.zones.map((_,i)=>at(i,lv)).filter(a=>lv>=WORLD.zones[a.zone].min)
module.exports={...P2,id:'world',WORLD,zoneFor,at,levelIn,lead,edge,gapFactor,foe,mobs,mobXp,need,reward,xpFor,areas}
