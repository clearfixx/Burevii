'use strict'
// Кандидат P2 (CORE-01B). У гру НЕ інтегровано. Опис: docs/core/CORE_01B_P2_MODEL.md.
// Відмінності від P1: темп, рух і вампіризм — лише від речей; є ухилення; слабкий старт;
// складність відносно героя з рівнем спадає, тож розвинений герой стає майже невразливим.
const P1=require('./proposed-model.cjs')
const {ratio,power,affixScale,armorK,poly}=P1
const PARAMS={
  ...P1.PARAMS,
  softness:30,gamma:.75,mastery:{at:[20,45,80],bonus:.3},
  baseAtk:12,baseHp:100,hpPerLevel:4,armorHp:4,
  // Міць — урон; Статура — здоров’я; Вправність — ухилення, пробиття і трохи урону;
  // Пильність — крит; Стійкість — броня і блок; Воля — відновлення.
  might:1.9,vigor:1.3,evade:1.8,evadePen:1.8,deft:.7,percep:3.6,percepPower:3.6,resist:1.4,resistBlock:.42,willRegen:2.7,
  rateBase:.8,rateMax:2.5,rateK:110,   // удари за секунду, лише від речей
  speedBase:120,speedBonus:80,speedK:60, // рух, лише від речей
  dodgeMax:55,dodgeK:[45,2],             // ухилення послаблюється рівнем ворога, як і броня
  leechMax:14,leechK:60,leechCap:.03,
  regenPct:1.5,regenMax:40,regenK:200,
  critBase:5,critMax:55,critK:60,powerBase:150,
  // Нові властивості мають нові номери, тож старі предмети зберігають зміст.
  prefix:[['armor',9],['atk',3],['speed',20],['hp',30],['haste',45]],
  suffix:[['crit',30],['regen',12],['pierce',30],['power',22],['leech',22],['evade',16]],
  // Комірки: 0 зброя, 1 обладунок, 2 щит, 3 взуття, 4 аксесуар, 5 шолом.
  prefixSlots:[[1,2,5],[0,4],[1,3],[1,2,4,5],[0,3,4]],
  suffixSlots:[[0,4],[1,2,5],[0,4],[0,4,5],[0,2,4],[1,3,5]],
  unique:[['leech',45],['hp',60],['block',45],['speed',45],['crit',60],['pierce',60]],
  set:{hpPct:8,atkPct:8,haste:45},
  // Крива еталонного героя зі звичайним спорядженням (p2-calibrate.cjs).
  offence:[14.63,.475,.0815],defence:[134.8,13.73,.341],
  // Бажана перевага еталонного героя над ворогом свого рівня: [рівень 1, рівень 60].
  edge:[.75,1.6],
  drop:{normal:.35,elite:1,tables:{...P1.PARAMS.drop.tables,elite:[.10,.35,.35,.14,.05,.01],boss:[0,.25,.45,.20,.08,.02]}}
}
const effective=(x,P=PARAMS)=>P1.effective(x,P)
function sources({eq=[],extra=[]},P=PARAMS){
  const list=[...extra],slot=['atk','hpItem','block','speed','crit','armor'];let set=0
  for(const o of eq)if(o){
    list.push({stat:slot[o.j],n:o.n})
    const k=affixScale(o.level||1,P)
    if(o.pre!=null)list.push({stat:P.prefix[o.pre][0],n:P.prefix[o.pre][1]*k})
    if(o.post!=null)list.push({stat:P.suffix[o.post][0],n:P.suffix[o.post][1]*k})
    if(o.q===5)list.push({stat:P.unique[o.j][0],n:P.unique[o.j][1]*k})
    if(o.q===4)set++
  }
  if(set>=2)list.push({stat:'hpPct',n:P.set.hpPct})
  if(set>=4)list.push({stat:'atkPct',n:P.set.atkPct})
  if(set===6)list.push({stat:'haste',n:P.set.haste})
  return list
}
function hero(build,P=PARAMS){
  const lv=build.lv||1,[m,v,d,p,r,w]=build.a.map(x=>effective(x,P)),b={}
  for(const {stat,n} of sources(build,P))b[stat]=(b[stat]||0)+n
  const g=k=>b[k]||0
  const hp=(P.baseHp+P.hpPerLevel*(lv-1)+P.armorHp*g('hpItem')+g('hp'))*(1+(P.vigor*v+g('hpPct'))/100)
  const rate=P.rateBase+(P.rateMax-P.rateBase)*ratio(g('haste'),P.rateK)
  return {lv,hp:P.raw?hp:Math.round(hp),atk:(P.baseAtk+g('atk'))*(1+(P.might*m+P.deft*d+g('atkPct'))/100),
    pierce:P.penMax*ratio(P.evadePen*d+g('pierce'),P.penK),armor:P.resist*r+g('armor'),evade:P.evade*d+g('evade'),
    // Замах 35 % інтервалу, решта — завершення удару: анімація завжди вміщається в інтервал.
    rate,wind:.35/rate,speed:P.speedBase*(1+P.speedBonus/100*ratio(g('speed'),P.speedK)),
    crit:P.critBase+P.critMax*ratio(P.percep*p+g('crit'),P.critK),power:P.powerBase+P.percepPower*p+g('power'),
    block:P.blockMax*ratio(P.resistBlock*r+g('block'),P.blockK),
    regen:hp*(P.regenPct+P.regenMax*ratio(P.willRegen*w+g('regen'),P.regenK))/100,
    leech:P.leechMax*ratio(g('leech'),P.leechK),leechCap:hp*P.leechCap,P}
}
const dodge=(s,foe)=>s.P.dodgeMax*ratio(s.evade,s.P.dodgeK[0]+s.P.dodgeK[1]*foe.lv)
const edge=(lv,P=PARAMS)=>P.edge[0]+(P.edge[1]-P.edge[0])*Math.min(1,(lv-1)/59)
function foe(key,lv=1,P=PARAMS){
  const f=P1.foe(key,lv,P),k=edge(lv,P)
  return {...f,hp:Math.max(1,Math.round(f.hp/k)),atk:f.atk/k}
}
const options=(slots,j)=>slots.map((s,i)=>s.includes(j)?i:-1).filter(i=>i>=0)
const choose=(rng,slots,j)=>{const v=options(slots,j);return v[Math.floor(rng()*v.length)]}
function roll(rng,o,P=PARAMS){
  const x=P1.roll(rng,o,P)
  if(o.firstKill)return x
  if(x.pre!=null)x.pre=choose(rng,P.prefixSlots,x.j)
  if(x.post!=null)x.post=choose(rng,P.suffixSlots,x.j)
  return x
}
function reroll(rng,o,P=PARAMS){
  const c={...o}
  if(o.pre!=null)c.pre=choose(rng,P.prefixSlots,o.j)
  if(o.post!=null)c.post=choose(rng,P.suffixSlots,o.j)
  return c
}
const need=lv=>P1.need(lv,PARAMS),dropChance=f=>P1.dropChance(f,PARAMS)
module.exports={...P1,id:'p2',PARAMS,effective,sources,hero,dodge,edge,foe,roll,reroll,need,dropChance,options}
