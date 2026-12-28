'use strict'
// Запропонована модель P1. У гру НЕ інтегрована. Опис: docs/core/COMBAT_MATH.md.
// Формат предмета такий самий, як у збереженнях: {j,q,n,level,stat,min,pre,post,plus}.
const PARAMS={
  // e(x)=S/γ·((1+x/S)^γ−1) — ефективні очки характеристики
  softness:30,gamma:.7,
  // майстерність: кожен досягнутий поріг підсилює віддачу всіх очок цієї характеристики
  mastery:{at:[20,45,80],bonus:.2},
  baseAtk:17,baseHp:110,hpPerLevel:8,armorHp:4,
  might:.82,mightPen:.95,vigor:.85,dex:1.08,percep:6.8,percepPower:1.7,resist:.9,resistBlock:.3,will:1.1,willRegen:1.1,
  penMax:60,penK:60,
  rateBase:1.15,rateBonus:120,rateK:60,
  critBase:5,critMax:55,critK:60,powerBase:150,
  blockMax:60,blockK:60,blockCut:.5,
  leechMax:16,leechK:60,leechCap:.02,regenPct:2,regenMax:12,regenK:90,
  armorK:[45,2],armorMax:75,
  speedBase:140,speedBonus:60,speedK:60,
  power:{base:4,perLevel:.6,quality:[1,1.06,1.12,1.18,1.18,1.25],spread:.15},
  // значення властивостей на рівні предмета 30
  prefix:[['armor',5],['atk',1.7],['speed',12],['hp',17]],
  suffix:[['crit',80],['regen',9.4],['pierce',45],['power',14]],
  unique:[['leech',25],['hp',34],['block',37],['speed',36],['crit',240],['pierce',150]],
  set:{hpPct:6,atkPct:6,regen:10},
  // еталонна крива героя: сира шкода за секунду та витримувана загроза
  offence:[26.7,1.35,.0232],defence:[146.5,15.6,.152],
  roles:{ // секунди бою, частка втраченого здоров’я, частка поглинання бронею
    fang:[4,.12,.10],wolf:[2.5,.04,.05],boar:[5,.18,.15],spirit:[6,.22,.15],
    leader:[10,.35,.20],knight:[12,.45,.25],guardian:[30,.85,.30]},
  // лють: після 45 с бою шкода ворога зростає на 4 % базової щосекунди
  rage:{after:45,rate:.04},
  xpRole:{fang:1,wolf:.5,boar:1.2,spirit:1.5,leader:3,knight:3.5,guardian:10},
  delay:{fang:20,wolf:45,boar:30,spirit:30,leader:90,knight:60,guardian:240},
  xp:{base:20,perLevel:4},levelKills:[9,.075],
  drop:{normal:.35,elite:1,
    tables:{normal:[.60,.30,.085,.012,.0024,.0006],elite:[.30,.40,.24,.045,.012,.003],boss:[0,.35,.45,.14,.045,.015]}},
  sell:[1,1.3,1.8,2.5,3,4],forge:[2,1.6],reroll:10
}
const NAMES=require('./current-model.cjs').FOES
const HEAVY={guardian:true}
const mastery=(x,P=PARAMS)=>1+P.mastery.bonus*P.mastery.at.filter(t=>x>=t).length
const effective=(x,P=PARAMS)=>P.softness/P.gamma*((1+x/P.softness)**P.gamma-1)*mastery(x,P)
const ratio=(r,k)=>r>0?r/(r+k):0
const power=(i,P=PARAMS)=>P.power.base+P.power.perLevel*i
const affixScale=(i,P=PARAMS)=>power(i,P)/power(30,P)
const armorK=(lv,P=PARAMS)=>P.armorK[0]+P.armorK[1]*lv
const poly=([a,b,c],x)=>a+b*(x-1)+c*(x-1)**2

// Єдиний конвеєр: джерела → [{stat,n}] → сума → формули з насиченням.
// Сокети, зачарування, комплекти й класи додають записи до цього списку і не чіпають формул.
function sources({eq=[],extra=[]},P=PARAMS){
  const list=[...extra];let set=0
  const slot=['atk','hpItem','block','speed','crit','armor']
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
  if(set===6)list.push({stat:'regen',n:P.set.regen})
  return list
}
function hero(build,P=PARAMS){
  const lv=build.lv||1,[m,v,d,p,r,w]=build.a.map(x=>effective(x,P)),b={}
  for(const {stat,n} of sources(build,P))b[stat]=(b[stat]||0)+n
  const g=k=>b[k]||0
  const hp=(P.baseHp+P.hpPerLevel*(lv-1)+P.armorHp*g('hpItem')+g('hp'))*(1+(P.vigor*v+g('hpPct'))/100)
  const pen=P.penMax*ratio(P.mightPen*m+g('pierce'),P.penK)
  return {lv,hp:P.raw?hp:Math.round(hp),atk:(P.baseAtk+g('atk'))*(1+(P.might*m+g('atkPct'))/100),pierce:pen,
    armor:P.resist*r+g('armor'),rate:P.rateBase*(1+P.rateBonus/100*ratio(P.dex*d,P.rateK)),
    speed:P.speedBase*(1+P.speedBonus/100*ratio(g('speed')+d*.4,P.speedK)),
    crit:P.critBase+P.critMax*ratio(P.percep*p+g('crit'),P.critK),power:P.powerBase+P.percepPower*p+g('power'),
    block:P.blockMax*ratio(P.resistBlock*r+g('block'),P.blockK),
    regen:hp*(P.regenPct+P.regenMax*ratio(P.willRegen*w+g('regen'),P.regenK))/100,
    leech:P.leechMax*ratio(P.will*w+g('leech'),P.leechK),leechCap:hp*P.leechCap,P}
}
const reduction=(armor,lv,P)=>Math.min(P.armorMax/100,ratio(armor,armorK(lv,P)))
// P.raw вимикає округлення: потрібно лише для гладкого калібрування.
const whole=(x,P)=>P.raw?x:Math.max(1,Math.round(x))
const strike=(s,foe,crit)=>whole(s.atk*(crit?s.power/100:1)*(1-reduction(foe.armor*(1-s.pierce/100),foe.lv,s.P)),s.P)
const taken=(s,foe,blocked)=>whole(foe.atk*(1-reduction(s.armor,foe.lv,s.P))*(blocked?1-s.P.blockCut:1),s.P)
const leech=(s,damage)=>damage*s.leech/100
const combatRegen=s=>s.regen*.25
function foe(key,lv=1,P=PARAMS){
  const [ttk,loss,dr]=P.roles[key],n=NAMES[key],heavy=!!HEAVY[key]
  const interval=heavy?1.25:1.05
  // Втрата loss за ttk секунд і компенсація базового відновлення еталонного героя.
  const threat=loss/ttk+P.regenPct*.25/100
  return {...n,key,lv,heavy,rage:P.rage,delay:P.delay[key],hp:Math.round(ttk*poly(P.offence,lv)*(1-dr)),atk:poly(P.defence,lv)*threat*interval,
    armor:armorK(lv,P)*dr/(1-dr),xp:Math.round((P.xp.base+P.xp.perLevel*(lv-1))*P.xpRole[key]),
    tier:key==='guardian'?'boss':key==='leader'||key==='knight'?'elite':'normal'}
}
const xpFor=(f,lv)=>f.xp*Math.max(.05,1-.12*Math.max(0,lv-f.lv-3))
const need=(lv,P=PARAMS)=>Math.round((P.xp.base+P.xp.perLevel*(lv-1))*P.levelKills[0]*Math.exp(P.levelKills[1]*(lv-1)))
const dropChance=(f,P=PARAMS)=>f.tier==='normal'?P.drop.normal:P.drop.elite
function pickQuality(r,table){let q=5;for(;q>0;q--){if(r<table[q])return q;r-=table[q]}return 0}
function roll(rng,{lv,foe:f,tier=f?.tier||'normal',area=f?.lv||lv,firstKill=false},P=PARAMS){
  if(firstKill)return {j:0,n:8,q:1,pre:1}
  // Рівень предмета не перевищує рівня героя, тож здобич завжди можна носити.
  const level=Math.min(area,lv)
  const q=pickQuality(rng(),P.drop.tables[tier]),j=Math.floor(rng()*6)
  const spread=1+P.power.spread*(rng()+rng()-1)
  const o={j,q,n:Math.max(1,Math.round(power(level,P)*P.power.quality[q]*spread)),level,stat:[0,1,4,2,5,3][j],min:Math.max(0,q-2)}
  if(q&&q!==5)o.pre=Math.floor(rng()*4)
  if(q>=2&&q!==5)o.post=Math.floor(rng()*4)
  return o
}
const sellPrice=(o,P=PARAMS)=>Math.round(o.n*P.sell[o.q])
const forgeCost=(o,P=PARAMS)=>Math.round(o.n*P.sell[o.q]*P.forge[0]*P.forge[1]**(o.plus||0))
// Перекування: нова пара властивостей тієї самої якості, гравець обирає стару чи нову.
const rerollCost=(o,P=PARAMS)=>Math.round(o.n*P.sell[o.q]*P.reroll)
function reroll(rng,o){
  const c={...o}
  if(o.pre!=null)c.pre=Math.floor(rng()*4)
  if(o.post!=null)c.post=Math.floor(rng()*4)
  return c
}
module.exports={id:'proposed',PARAMS,mastery,effective,ratio,power,affixScale,armorK,poly,sources,hero,strike,taken,leech,combatRegen,foe,xpFor,need,dropChance,roll,sellPrice,forgeCost,rerollCost,reroll,reduction}
