#!/usr/bin/env node
'use strict'
// node tools/balance/simulate.cjs [--quick] [--seed текст] [--only розділ] [--out каталог]
const fs=require('node:fs'),path=require('node:path')
const {createRng}=require('./rng.cjs'),{summary,wilson,sampleSize}=require('./stats.cjs')
const current=require('./current-model.cjs'),proposed=require('./proposed-model.cjs')
const {fight,expected,duelIndex}=require('./combat.cjs')
const {ATTRS,BUILDS,PURE,allocate,gear,points,make}=require('./builds.cjs')
const {explore}=require('./explore.cjs'),{session}=require('./progression.cjs')
const MODELS=[current,proposed],LABEL={current:'поточна',proposed:'P1'}
const round=(x,d=2)=>x==null||!isFinite(x)?null:Number(x.toFixed(d))
// Індекси й формульні показники P1 рахуються без округлення шкоди, інакше сходинки округлення ховають внесок очок.
const smooth=m=>m===proposed?{...m,hero:b=>m.hero(b,{...m.PARAMS,raw:true})}:m
const foeOf=(m,key,lv)=>m.foe(key,lv)

function attributes(){
  const rows=[]
  for(const m of MODELS.map(smooth))for(const lv of [2,10,30,60]){
    const a=allocate(points(lv),[1,1,1,1,1,1]),eq=gear(m,lv,1),f=foeOf(m,'knight',lv)
    const base=duelIndex(m,m.hero({lv,a,eq}),f)
    // Крок 5 очок згладжує округлення шкоди до цілих.
    rows.push({model:m.id,lv,gains:ATTRS.map((_,i)=>{const b=a.slice();b[i]+=5;return round(100*Math.log(duelIndex(m,m.hero({lv,a:b,eq}),f)/base)/5,3)})})
  }
  return rows
}
function builds(cfg,rng){
  const rows=[]
  for(const m of MODELS)for(const lv of [5,10,30,60])for(const [name,w] of Object.entries(BUILDS)){
    const s=m.hero(make(m,w,lv)),row={model:m.id,lv,name,hp:round(s.hp,0)}
    for(const key of ['knight','guardian']){
      const f=foeOf(m,key,lv),e=expected(m,s,f),r=rng.fork([m.id,lv,name,key].join())
      let win=0;const ttk=[],left=[]
      for(let i=0;i<cfg.fights;i++){const x=fight(m,s,[f],r);if(x.win){win++;ttk.push(x.game-.85);left.push(x.hp/s.hp)}}
      const p=wilson(win,cfg.fights),t=summary(ttk)
      row[key]={dps:round(e.dps,1),ehp:round(e.ehp,0),win:round(100*p.p,1),winLo:round(100*p.lo,1),winHi:round(100*p.hi,1),
        ttk:round(t.mean,2),ttkCi:round(t.ci,2),expectedTtk:round(e.ttk,2),hpLeft:round(100*summary(left).mean,1),duel:round(duelIndex(smooth(m),smooth(m).hero(make(m,w,lv)),f))}
    }
    rows.push(row)
  }
  return rows
}
function allocations(cfg,rng){
  const rows=[]
  for(const m of MODELS)for(const lv of [10,30,60])for(const key of ['boar','knight','guardian']){
    const e=explore(smooth(m),lv,key,rng.fork([m.id,lv,key].join()),cfg.allocations)
    rows.push({model:m.id,lv,key,optimum:e.optimum,best:round(e.best),even:round(e.even),none:round(e.none),viable:round(100*e.viable,1),leads:e.leads.map(x=>round(100*x,1))})
  }
  return rows
}
function growth(){
  const rows=[]
  for(const m of MODELS.map(smooth))for(const [name,w] of Object.entries(BUILDS)){
    const at=lv=>{const s=m.hero(make(m,w,lv)),f=foeOf(m,'knight',lv),e=expected(m,s,f);return {dps:e.dps,ehp:e.ehp,duel:duelIndex(m,s,f)}}
    const values=[10,30,60,100,200].map(lv=>({lv,...at(lv)}))
    const [x,y]=[at(100),at(200)]
    rows.push({model:m.id,name,values:values.map(v=>({lv:v.lv,dps:round(v.dps,0),ehp:round(v.ehp,0),duel:round(v.duel)})),dpsPower:round(Math.log2(y.dps/x.dps)),duelPower:round(Math.log2(y.duel/x.duel))})
  }
  return rows
}
function immunity(){
  // Найменша Стійкість, за якої всі удари ворога завдають мінімальної шкоди 1.
  const rows=[]
  for(const [key,f] of Object.entries(current.FOES)){
    let r=0;while(current.taken(current.hero({a:[0,0,0,0,r,0]}),f,false)>1)r++
    const bare={r,lv:1+Math.ceil(r/3)}
    let lv=1;while(current.taken(current.hero({a:allocate(points(lv),[0,0,0,0,1,0]),eq:gear(current,lv,1)}),f,false)>1)lv++
    rows.push({name:f.name,atk:f.atk,points:bare.r,level:bare.lv,levelWithHelm:lv})
  }
  return rows
}
function attackSpeed(){
  // Фактична частота ударів з урахуванням кадрів і сповільнення після удару.
  const foe={hp:1e9,atk:0,armor:0,heavy:false,lv:1},rows=[]
  const probe={...current,taken:()=>0,strike:()=>1}
  for(const rate of [1.15,1.65,2.15,3.15,5,8,12,20]){
    const s={...current.hero({a:[0,0,0,0,0,0]}),rate,crit:0,leech:0},row={rate}
    for(const hz of [30,60,120]){const x=fight(probe,s,[foe],()=>.5,{frame:1/hz,maxTime:60});row['game'+hz]=round(x.hits/x.game);row['real'+hz]=round(x.hits/x.real)}
    rows.push(row)
  }
  return rows
}
function loot(cfg,rng){
  const rows=[],n=cfg.rolls
  const table={current:{normal:[.54,.31,.11,.023,.015,.002],boss:[0,0,.33,.23,.32,.12]},proposed:proposed.PARAMS.drop.tables}
  for(const m of MODELS)for(const tier of m===current?['normal','boss']:['normal','elite','boss']){
    const r=rng.fork(m.id+tier),count=[0,0,0,0,0,0]
    for(let i=0;i<n;i++)count[m.roll(r,{lv:30,boss:tier==='boss'?1:0,tier}).q]++
    const chi=count.reduce((t,c,q)=>{const e=table[m.id][tier][q]*n;return e?t+(c-e)**2/e:t},0)
    rows.push({model:m.id,tier,n,share:count.map(c=>round(100*c/n,3)),theory:table[m.id][tier].map(x=>round(100*x,3)),chi2:round(chi)})
  }
  // Скільки босових здобичей потрібно на повний комплект і на всі унікальні речі.
  const collect=[]
  for(const m of MODELS)for(const q of [4,5]){
    const r=rng.fork('set'+m.id+q),need=[]
    for(let i=0;i<cfg.collections;i++){const have=new Set();let k=0;while(have.size<6){k++;const o=m.roll(r,{lv:30,boss:1,tier:'boss'});if(o.q===q)have.add(o.j)}need.push(k)}
    const s=summary(need),p=table[m.id].boss[q]
    collect.push({model:m.id,q,mean:round(s.mean,1),ci:round(s.ci,1),p90:s.p90,theory:round(14.7/p,1)})
  }
  return {tables:rows,collect}
}
function progression(cfg,rng){
  const rows=[],marks=[1,2,5,10,20,40,60]
  for(const m of MODELS)for(const [name,w] of Object.entries(BUILDS)){
    const hours=m===current?20:60,runs=[]
    for(let i=0;i<cfg.sessions;i++)runs.push(session(m,w,rng.fork([m.id,name,i].join()),{hours,marks}))
    const level=l=>{const v=runs.map(r=>r.log.levels[l]).filter(x=>x!=null).map(x=>x/3600);return v.length===runs.length?round(summary(v).mean):null}
    const hour=k=>{const v=runs.map(r=>r.log[k]);const done=v.filter(x=>x!=null).map(x=>x/3600).sort((a,b)=>a-b);return {reached:round(100*done.length/runs.length,0),median:done.length*2>runs.length?round(done[Math.floor(runs.length/2)]):null}}
    rows.push({model:m.id,name,hours,runs:runs.length,
      marks:marks.filter(h=>h<=hours).map(h=>{const v=runs.map(r=>r.log.marks.find(x=>x.hour===h)),lv=summary(v.map(x=>x.lv));return {hour:h,lv:round(lv.mean,1),ci:round(lv.ci,1),gold:round(summary(v.map(x=>x.gold)).mean,0),boss:round(summary(v.map(x=>x.boss)).mean)}}),
      toLevel:Object.fromEntries([5,10,20,30,40,50,60].map(l=>[l,level(l)])),
      killsPerHour:round(summary(runs.map(r=>r.k/hours)).mean,0),dropsPerHour:round(summary(runs.map(r=>r.log.drops/hours)).mean,0),
      earned:round(summary(runs.map(r=>r.earned)).mean,0),spentShare:round(100*summary(runs.map(r=>r.spent/r.earned)).mean,1),
      set:hour('sets'),unique:hour('unique'),allUniques:hour('allUniques'),immune:hour('unhit'),
      upgrades:marks.filter(h=>h<=hours).map((h,i)=>{const from=i?marks[i-1]:0;return round(summary(runs.map(r=>r.log.upgrades.filter(t=>t>=from*3600&&t<h*3600).length/(h-from))).mean,1)})})
  }
  return rows
}
function sensitivity(){
  // Кожен параметр P1 ±20 %: чи зберігаються межі різноманітності.
  const base={...proposed.PARAMS,raw:true},rows=[]
  const spread=P=>{
    const v=lv=>Object.values(BUILDS).map(w=>duelIndex(proposed,proposed.hero(make(proposed,w,lv),P),proposed.foe('knight',lv,P)))
    const [x,y]=[v(30),v(60)];return [Math.max(...x)/Math.min(...x),Math.max(...y)/Math.min(...y),Math.min(...x),Math.max(...x)]
  }
  rows.push({name:'базові значення',v:spread(base).map(x=>round(x))})
  for(const k of ['might','vigor','dex','percep','resist','will','gamma','rateBonus','critMax','blockMax','leechMax','regenMax'])for(const f of [.8,1.2])
    rows.push({name:k+' ×'+f,v:spread({...base,[k]:base[k]*f}).map(x=>round(x))})
  return rows
}
const SECTIONS={attributes,builds,allocations,growth,immunity,attackSpeed,loot,progression,sensitivity}
function run({quick=false,seed='core-00',only=null}={}){
  const cfg=quick?{fights:200,allocations:150,rolls:20000,collections:300,sessions:2}
    :{fights:sampleSize(.01),allocations:3000,rolls:1000000,collections:20000,sessions:40}
  const rng=createRng(seed),out={seed,config:cfg}
  for(const [name,f] of Object.entries(SECTIONS))if(!only||only===name)out[name]=f.length>1?f(cfg,rng.fork(name)):f()
  return out
}
const table=(head,rows)=>['| '+head.join(' | ')+' |','|'+head.map((_,i)=>i?'---:':'---').join('|')+'|',...rows.map(r=>'| '+r.map(x=>x??'—').join(' | ')+' |')].join('\n')
function markdown(r){
  const o=['# Результати симуляцій CORE-00','',`Згенеровано командою \`node tools/balance/simulate.cjs\`, seed \`${r.seed}\`. Не редагувати вручну. Пояснення — у docs/core/BALANCE_SIMULATION.md.`,'',`Обсяги: ${JSON.stringify(r.config)}`]
  const add=(title,...body)=>o.push('','## '+title,'',...body)
  const name=k=>({boar:'Вепр',knight:'Вартовий руїн',guardian:'Вартовий криги'})[k]
  if(r.attributes)add('Приріст дуельного індексу за 1 очко, %',table(['Модель','Рівень',...ATTRS],r.attributes.map(x=>[LABEL[x.model],x.lv,...x.gains])))
  if(r.builds)for(const key of ['knight','guardian'])add('Білди проти: '+name(key),table(['Модель','Рів.','Білд','Здоров’я','DPS','EHP','TTK, с','TTK формула','Перемоги, % (95 % ДІ)','Залишок HP, %','Індекс'],
    r.builds.map(x=>{const y=x[key];return [LABEL[x.model],x.lv,x.name,x.hp,y.dps,y.ehp,y.ttk==null?null:`${y.ttk} ± ${y.ttkCi}`,y.expectedTtk,`${y.win} (${y.winLo}–${y.winHi})`,y.hpLeft,y.duel]})))
  if(r.allocations)add('Пошук по простору розподілів',table(['Модель','Рів.','Ворог','Оптимум (М/С/В/П/Ст/Во)','Індекс','Рівномірний / оптимум','Без очок / оптимум','Життєздатних, %','Провідна характеристика серед життєздатних, %'],r.allocations.map(x=>[LABEL[x.model],x.lv,name(x.key),x.optimum.join('/'),x.best,x.even,x.none,x.viable,x.leads.join(' / ')])))
  if(r.growth)add('Зростання з рівнем (проти Вартового руїн)',table(['Модель','Білд','DPS 10','DPS 30','DPS 60','DPS 100','DPS 200','Індекс 30','Індекс 60','Індекс 200','Степінь DPS','Степінь індексу'],r.growth.map(x=>[LABEL[x.model],x.name,...x.values.map(v=>v.dps),x.values[1].duel,x.values[2].duel,x.values[4].duel,x.dpsPower,x.duelPower])))
  if(r.immunity)add('Поріг невразливості в поточній моделі',table(['Ворог','Атака','Очок Стійкості без речей','Рівень','Рівень із шоломом'],r.immunity.map(x=>[x.name,x.atk,x.points,x.level,x.levelWithHelm])))
  if(r.attackSpeed)add('Фактична частота ударів',table(['Номінал, уд/с','Ігровий час 30 Гц','60 Гц','120 Гц','Реальний час 30 Гц','60 Гц','120 Гц'],r.attackSpeed.map(x=>[x.rate,x.game30,x.game60,x.game120,x.real30,x.real60,x.real120])))
  if(r.loot){add('Якість здобичі, %',table(['Модель','Джерело','Зв.','Добр.','Рідк.','Епіч.','Компл.','Унік.','χ²'],r.loot.tables.map(x=>[LABEL[x.model],x.tier,...x.share,x.chi2])))
    add('Здобичей боса до повної колекції з 6 речей',table(['Модель','Колекція','Середнє','± ДІ','90-й перцентиль','Теорія'],r.loot.collect.map(x=>[LABEL[x.model],x.q===4?'Комплект':'Унікальні',x.mean,x.ci,x.p90,x.theory])))}
  if(r.progression){add('Рівень героя за годинами гри',table(['Модель','Білд','1 г','2 г','5 г','10 г','20 г','40 г','60 г'],r.progression.map(x=>[LABEL[x.model],x.name,...[0,1,2,3,4,5,6].map(i=>x.marks[i]?.lv)])))
    add('Години до рівня',table(['Модель','Білд','5','10','20','30','40','50','60'],r.progression.map(x=>[LABEL[x.model],x.name,...Object.values(x.toLevel)])))
    add('Здобич та економіка',table(['Модель','Білд','Убивств/г','Речей/г','Золота зароблено','Витрачено, %','Комплект, г','Перша унікальна, г','Усі унікальні, г (досягли, %)','Невразливість, г'],r.progression.map(x=>[LABEL[x.model],x.name,x.killsPerHour,x.dropsPerHour,x.earned,x.spentShare,x.set.median,x.unique.median,`${x.allUniques.median??'—'} (${x.allUniques.reached})`,x.immune.median])))
    add('Замін спорядження за годину',table(['Модель','Білд','0–1 г','1–2','2–5','5–10','10–20','20–40','40–60'],r.progression.map(x=>[LABEL[x.model],x.name,...[0,1,2,3,4,5,6].map(i=>x.upgrades[i])])))
    add('Індекс проти боса за годинами',table(['Модель','Білд','1 г','2 г','5 г','10 г','20 г','40 г','60 г'],r.progression.map(x=>[LABEL[x.model],x.name,...[0,1,2,3,4,5,6].map(i=>x.marks[i]?.boss)])))}
  if(r.sensitivity)add('Чутливість P1 до ±20 %',table(['Зміна','Макс/мін індекс, рів. 30','Макс/мін, рів. 60','Мін індекс, рів. 30','Макс індекс, рів. 30'],r.sensitivity.map(x=>[x.name,...x.v])))
  return o.join('\n')+'\n'
}
module.exports={run,markdown}
if(require.main===module){
  const arg=k=>{const i=process.argv.indexOf('--'+k);return i<0?null:process.argv[i+1]}
  const result=run({quick:process.argv.includes('--quick'),seed:arg('seed')||'core-00',only:arg('only')})
  const out=arg('out')
  if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(result)+'\n');fs.writeFileSync(path.join(out,'RESULTS.md'),markdown(result))}
  else process.stdout.write(markdown(result))
}
