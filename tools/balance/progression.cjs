'use strict'
// Модель сесії: маршрут, відродження, відпочинок, предмети, золото. Припущення: docs/core/BALANCE_SIMULATION.md.
const {expected,duelIndex}=require('./combat.cjs')
const {allocate,points}=require('./builds.cjs')
const ENCOUNTERS=[['fang'],['boar'],['spirit'],['leader','wolf','wolf'],['knight'],['guardian']]
const OPTIONS={detour:1.15,decision:4,safety:1.3,reward:.85}
function group(model,s,keys,lv,area){
  const foes=keys.map(k=>model.foe(k,area)),e=foes.map(f=>expected(model,s,f))
  const time=e.reduce((t,x)=>t+x.ttk,0)
  let loss=0,left=e.reduce((t,x)=>t+x.inRate,0)
  // Поки живий перший ворог, б’ють усі.
  e.forEach(x=>{loss+=Math.max(0,left-x.sustain)*x.ttk;loss+=x.extra;left-=x.inRate})
  return {foes,keys,time:e.reduce((t,x)=>t+x.realTtk,0)+OPTIONS.reward*foes.length,loss,
    xp:foes.reduce((t,f)=>t+model.xpFor(f,lv),0),x:foes[0].x,y:foes[0].y,
    delay:Math.max(...foes.map(f=>f.delay))}
}
// 3 очки в кожну характеристику резервуються для вимог предметів, решта йде за частками білда.
function plan(lv,weights){
  const total=points(lv),r=Math.min(3,Math.floor(total/18))
  return allocate(total-r*6,weights).map(x=>x+r)
}
const usable=(o,a,lv)=>lv>=(o.level||1)&&(!o.min||a[o.stat]>=o.min)
// areas(lv) — перелік доступних зон для моделі з локаціями; без нього рівень зони від −6 до +8.
function chooseArea(model,s,lv,scaling,encounters=ENCOUNTERS,areas=null){
  if(!scaling)return {area:1,list:encounters.map(k=>group(model,s,k,lv,1)).filter(g=>g.loss*OPTIONS.safety<s.hp)}
  let best=null
  const range=areas?areas(lv):Array.from({length:15},(_,i)=>lv-6+i).filter(x=>x>=1)
  for(const area of range){
    const list=encounters.map(k=>group(model,s,k,lv,area)).filter(g=>g.loss*OPTIONS.safety<s.hp)
    if(!list.length)continue
    // Швидкість повного кола безпечними зустрічами.
    const time=list.reduce((t,g)=>t+g.time+g.loss/s.regen,0)+2600*OPTIONS.detour/s.speed
    const rate=list.reduce((t,g)=>t+g.xp,0)/time
    if(!best||rate>best.rate)best={area,list,rate}
  }
  if(!best&&areas)return {area:range[0],list:[group(model,s,encounters[0],lv,range[0])]}
  return best||{area:Math.max(1,lv-6),list:[group(model,s,encounters[0],lv,Math.max(1,lv-6))]}
}
function session(model,weights,rng,{hours=20,scaling=model.id!=='current',marks=[1,2,5,10,20],maxLevel=Infinity,startLevel=1,encounters=ENCOUNTERS,decision=OPTIONS.decision,onDrop=null,areas=null,until=Infinity,gear=null}={}){
  const st={lv:startLevel,xp:0,gold:0,earned:0,spent:0,eq:gear?gear.slice():Array(6).fill(null),k:0}
  const log={levels:{1:0},marks:[],sets:null,unique:null,uniques:new Set(),setSlots:new Set(),allUniques:null,upgrades:[],bosses:0,kills:{},areas:{},drops:0,quality:[0,0,0,0,0,0],rerolls:0,unhit:null}
  const ready=encounters.map(()=>0),end=hours*3600
  const tries=new Map(),done=new Set()
  let t=0,x=0,y=80,hp=null,a,s,zone
  const rebuild=()=>{a=plan(st.lv,weights);s=model.hero({lv:st.lv,a,eq:st.eq});zone=chooseArea(model,s,st.lv,scaling,encounters,areas);log.areas[st.lv]=zone.area;if(!zone.list.length)throw new Error('немає безпечної зустрічі для рівня '+st.lv);hp=Math.min(hp??s.hp,s.hp)}
  const value=eq=>duelIndex(model,model.hero({lv:st.lv,a,eq}),model.foe('knight',scaling?st.lv:1))
  rebuild()
  let next=0
  while(t<end&&st.lv<until){
    while(next<marks.length&&t>=marks[next]*3600){log.marks.push({hour:marks[next],lv:st.lv,gold:st.gold,area:zone.area,boss:duelIndex(model,s,model.foe('guardian',scaling?st.lv:1))});next++}
    let pick=null
    for(const g of zone.list){
      const i=encounters.indexOf(g.keys)
      const walk=Math.hypot(g.x-x,g.y-y)*OPTIONS.detour/s.speed
      const wantHp=Math.min(s.hp,g.loss*OPTIONS.safety+1)
      const wait=Math.max(walk,ready[i]-t,(wantHp-hp)/s.regen)
      const rate=g.xp/(wait+g.time)
      if(!pick||rate>pick.rate)pick={g,i,wait,rate}
    }
    const {g,i,wait}=pick
    t+=wait;hp=Math.min(s.hp,hp+wait*s.regen);x=g.x;y=g.y
    t+=g.time;hp=Math.max(1,Math.min(s.hp,hp-g.loss));ready[i]=t+g.delay
    let changed=false
    for(const f of g.foes){
      st.k++;log.kills[st.lv]=(log.kills[st.lv]||0)+1;st.xp+=model.xpFor(f,st.lv);if(f.boss)log.bosses++
      while(st.xp>=model.need(st.lv)&&st.lv<maxLevel){st.xp-=model.need(st.lv);st.lv++;log.levels[st.lv]=t;changed=true}
      const first=st.k===1
      if(!first&&rng()>=model.dropChance(f))continue
      const o=model.roll(rng,{lv:st.lv,boss:f.boss,foe:f,firstKill:first})
      log.drops++;log.quality[o.q]++;onDrop?.(t,f,o);t+=decision
      ready.forEach((_,j)=>ready[j]+=decision) // меню зупиняє ігровий час
      if(o.q===4&&log.setSlots.size<6){log.setSlots.add(o.j);if(log.setSlots.size===6)log.sets=t}
      if(o.q===5){log.unique??=t;log.uniques.add(o.j);if(log.uniques.size===6)log.allUniques??=t}
      let sold=o
      if(usable(o,a,st.lv)){
        const eq=st.eq.slice();eq[o.j]=o
        if(value(eq)>value(st.eq)*1.0001){sold=st.eq[o.j];st.eq=eq;log.upgrades.push(t);changed=true}
      }
      if(sold){const v=model.sellPrice(sold);st.gold+=v;st.earned+=v}
    }
    // Кування — до трьох разів на річ.
    for(const o of st.eq)if(o)while((o.plus||0)<3&&st.gold>=model.forgeCost(o)){
      const cost=model.forgeCost(o);st.gold-=cost;st.spent+=cost;o.plus=(o.plus||0)+1;o.n++;changed=true
    }
    // Перекування властивостей (лише в запропонованій моделі): найслабша за вартістю спроба, доки є золото.
    if(model.reroll)for(let guard=0;guard<20;guard++){
      const options=st.eq.map((o,j)=>o&&o.pre!=null&&!done.has(o)?j:-1).filter(j=>j>=0)
      if(!options.length)break
      const j=options[Math.floor(rng()*options.length)],o=st.eq[j],cost=model.rerollCost(o)
      if(st.gold<cost)break
      st.gold-=cost;st.spent+=cost;log.rerolls++
      const eq=st.eq.slice();eq[j]=model.reroll(rng,o)
      if(value(eq)>value(st.eq)*1.0001){st.eq=eq;changed=true}
      tries.set(o,(tries.get(o)||0)+1)
      if(tries.get(o)>=24)done.add(o)
    }
    if(changed)rebuild()
    if(log.unhit===null&&['knight','guardian'].every(k=>model.taken(s,model.foe(k,scaling?st.lv:1),false)<=1))log.unhit=t
  }
  while(next<marks.length&&marks[next]<=hours){log.marks.push({hour:marks[next],lv:st.lv,gold:st.gold,area:zone.area,boss:duelIndex(model,s,model.foe('guardian',scaling?st.lv:1))});next++}
  return {...st,log,stats:s,a}
}
module.exports={session,plan,chooseArea,group,ENCOUNTERS,OPTIONS}
