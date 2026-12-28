#!/usr/bin/env node
'use strict'
// CORE-01A: node tools/balance/lab.cjs [--quick] [--seed текст] [--only timing|combat|endless|exploit|loot] [--out каталог]
const fs=require('node:fs'),path=require('node:path')
const {createRng}=require('./rng.cjs'),{summary,wilson}=require('./stats.cjs')
const proposed=require('./proposed-model.cjs'),current=require('./current-model.cjs')
const {BUILDS,make}=require('./builds.cjs'),{fight}=require('./combat-lab.cjs')
const timingLab=require('./timing-lab.cjs'),loot=require('./leader-loot.cjs')
const ENCOUNTERS={'Вартовий руїн':['knight'],'Сивогрив + 2 вовки':['leader','wolf','wolf'],'Вартовий криги':['guardian']}
const LEVELS=[1,10,30,60]
const round=(x,d=2)=>x==null||!isFinite(x)?null:Number(x.toFixed(d))
// Крайні білди: усі очки в одну роль і речі комплектної якості з профільними властивостями.
// Вимоги предметів до характеристик навмисно не враховано — це верхня межа.
const EXTREME={
  'Крайня броня':{w:[0,0,0,0,1,0],pre:0,post:0},
  'Крайній вампіризм':{w:[0,0,0,0,0,1],pre:0,post:1,leech:true},
  'Броня + вампіризм':{w:[0,0,0,0,1,1],pre:0,post:1,leech:true}
}
function hero(model,name,lv){
  if(BUILDS[name])return model.hero(make(model,BUILDS[name],lv))
  const e=EXTREME[name],b=make(model,e.w,lv,{q:4,pre:e.pre,post:e.post})
  if(e.leech)b.eq[0]={...b.eq[0],q:5,pre:undefined,post:undefined}
  return model.hero(b)
}
const NAMES=[...Object.keys(BUILDS),...Object.keys(EXTREME)]
function cell(model,name,lv,keys,n,rng,options){
  const s=hero(model,name,lv),foes=keys.map(k=>model.foe(k,lv)),runs=[]
  for(let i=0;i<n;i++)runs.push(fight(model,s,foes,rng,options))
  const share=k=>{const w=wilson(runs.filter(r=>r[k]).length,n);return [round(100*w.p,1),round(100*w.lo,1),round(100*w.hi,1)]}
  const mean=f=>round(summary(runs.map(f)).mean,1),won=runs.filter(r=>r.win)
  return {n,win:share('win'),death:share('death'),stalemate:share('stalemate'),
    time:won.length?round(summary(won.map(r=>r.time)).p50,1):null,time90:won.length?round(summary(won.map(r=>r.time)).p90,1):null,
    received:mean(r=>100*r.received/s.hp),regen:mean(r=>100*r.regen/s.hp),leech:mean(r=>100*r.leech/s.hp),
    left:won.length?round(100*summary(won.map(r=>r.hp/s.hp)).mean,1):null,foeHeal:mean(r=>100*r.foeHeal/foes.reduce((t,f)=>t+f.hp,0)),untouched:round(100*runs.filter(r=>r.win&&!r.received).length/n,1)}
}
function combat(cfg,rng){
  const rows=[]
  for(const behavior of ['stand','retreat'])for(const lv of LEVELS)for(const [enc,keys] of Object.entries(ENCOUNTERS))for(const name of NAMES){
    if(lv===1&&BUILDS[name]&&name!=='Універсал')continue // без очок усі іменовані білди однакові
    rows.push({behavior,lv,enc,name,...cell(proposed,name,lv,keys,behavior==='stand'?cfg.stand:cfg.move,rng.fork([behavior,lv,enc,name].join()),{behavior})})
  }
  return rows
}
// Чи існує нескінченне виживання: ворог із практично нескінченним здоров’ям, межа 15 хв.
function endless(cfg,rng){
  const rows=[]
  for(const model of [current,proposed])for(const lv of [10,30,60])for(const [enc,keys] of Object.entries(ENCOUNTERS))for(const name of ['Універсал','Страж',...Object.keys(EXTREME)]){
    const s=hero(model,name,lv),r=rng.fork([model.id,lv,enc,name].join()),t=[];let alive=0
    const foes=keys.map(k=>({...model.foe(k,lv),hp:1e12}))
    for(let i=0;i<cfg.endless;i++){const f=fight(model,s,foes,r,{limit:900});if(f.death)t.push(f.fightTime);else alive++}
    rows.push({model:model.id,lv,enc,name,alive:round(100*alive/cfg.endless,0),median:t.length*2>cfg.endless?round(summary([...t,...Array(alive).fill(900)]).p50,0):null,
      minHit:round(100*Math.min(...foes.map(f=>model.taken(s,f,false)))/s.hp,2)})
  }
  return rows
}
// Вихід із радіуса перед ударом: ідеальна реакція, похибка 60 мс і правило «замах завершується».
function exploit(cfg,rng){
  const rows=[],modes={'Ідеально':{},'Похибка 60 мс':{jitter:.06},'Похибка, замах завершується':{jitter:.06,lost:'commit'},'Ідеально, ворог переслідує':{chase:true}}
  for(const model of [current,proposed])for(const lv of [1,10,30,60])for(const [enc,keys] of Object.entries(ENCOUNTERS))for(const [mode,o] of Object.entries(modes)){
    if(o.chase&&keys.length>1)continue // зграя переслідує і так
    rows.push({model:model.id,lv,enc,mode,...cell(model,'Універсал',lv,keys,cfg.move,rng.fork([model.id,lv,enc,mode].join()),{behavior:'dance',...o})})
  }
  return rows
}
// Чи змінює новий таймер сам баланс P1 і чи залежить результат від частоти кадрів.
function timerImpact(cfg,rng){
  const rows=[]
  for(const [enc,keys] of Object.entries(ENCOUNTERS))for(const mode of ['legacy','stable'])for(const hz of [30,60,120])
    rows.push({enc,mode,hz,...cell(proposed,'Дуеліст',30,keys,cfg.move,rng.fork([enc,mode,hz].join()),{mode,frame:1/hz})})
  return rows
}
const SECTIONS={timing:()=>({table:timingLab.table(),decomposition:timingLab.decomposition(),animation:timingLab.animation()}),
  timerImpact,combat,endless,exploit,loot:(cfg,rng)=>loot.compare({runs:cfg.farm,hours:10,rng})}
function run({quick=false,seed='core-01a',only=null}={}){
  const cfg=quick?{stand:60,move:30,endless:4,farm:20}:{stand:2401,move:600,endless:60,farm:1000}
  const rng=createRng(seed),out={seed,config:cfg}
  for(const [k,f] of Object.entries(SECTIONS))if(!only||only===k)out[k]=f(cfg,rng.fork(k))
  return out
}
const table=(head,rows)=>['| '+head.join(' | ')+' |','|'+head.map((_,i)=>i?'---:':'---').join('|')+'|',...rows.map(r=>'| '+r.map(x=>x??'—').join(' | ')+' |')].join('\n')
const LABEL={current:'поточна',proposed:'P1'},pc=([p,lo,hi])=>`${p} (${lo}–${hi})`
function markdown(r){
  const o=['# Результати CORE-01A','',`Згенеровано: \`node tools/balance/lab.cjs --out tools/balance/results\`, seed \`${r.seed}\`. Не редагувати вручну. Висновки — docs/core/CORE_01A_COMBAT_LAB.md.`,'',`Обсяги: ${JSON.stringify(r.config)}`]
  const add=(t,...b)=>o.push('','## '+t,'',...b),P=Object.keys(timingLab.PATTERNS)
  if(r.timing){
    add('Ударів за 60 с ігрового часу',table(['Хто','Ідеал',...P.map(p=>'tick '+p),...P.map(p=>'прототип '+p)],r.timing.table.map(x=>[x.name,x.ideal,...P.map(p=>x.legacy[p]),...P.map(p=>x.stable[p])])))
    add('Втрати ударів за 60 с реального часу, темп 2,23/с',table(['Кадри','Ідеал','tick: дискретизація','tick: обмеження dt','tick: сповільнення','tick: разом','Прототип: дискретизація','Прототип: обмеження dt','Прототип: сповільнення','Прототип: разом'],
      r.timing.decomposition.map(x=>[x.pattern,x.ideal,x.legacy.quantized,x.legacy.clamp,x.legacy.slow,x.legacy.total,x.stable.quantized,x.stable.clamp,x.stable.slow,x.stable.total])))
    add('Темп і анімація 0,4 с',table(['Темп, уд/с','Інтервал, с','Замах, с','Залишок попереднього удару на початку замаху, %','Залишок у момент контакту, %','Обрізано, мс'],r.timing.animation.map(x=>[x.rate,round(x.interval,3),round(x.wind,3),round(100*x.tailAtWind,1),round(100*x.tailAtContact,2),round(x.cutMs,1)])))
  }
  if(r.timerImpact)add('Вплив таймера на бій P1 (Дуеліст, рівень 30)',table(['Ворог','Таймер','Гц','Перемоги, %','Медіана часу, с','Отримано шкоди, % HP'],r.timerImpact.map(x=>[x.enc,x.mode==='legacy'?'tick':'прототип',x.hz,pc(x.win),x.time,x.received])))
  if(r.combat)for(const b of ['stand','retreat'])add(b==='stand'?'P1: бій без відступу':'P1: відступ за HP < 35 %, повернення за 90 %',table(['Ворог','Рів.','Білд','Перемоги, % (95 % ДІ)','Смерть, % (95 % ДІ)','Тупик, %','Час перемоги: медіана / P90, с','Шкода, % HP','Відновлення, % HP','Вампіризм, % HP','Залишок HP, %','Ворог вилікував, %'],
    r.combat.filter(x=>x.behavior===b).map(x=>[x.enc,x.lv,x.name,pc(x.win),pc(x.death),x.stalemate[0],x.time==null?null:`${x.time} / ${x.time90}`,x.received,x.regen,x.leech,x.left,x.foeHeal])))
  if(r.endless)add('Нескінченний ворог: чи можна вижити 15 хв стоячи',table(['Модель','Рів.','Ворог','Білд','Вижили, %','Медіана виживання, с','Найслабший удар, % HP'],r.endless.map(x=>[LABEL[x.model],x.lv,x.enc,x.name,x.alive,x.median,x.minHit])))
  if(r.exploit)add('Вихід із радіуса перед ударом (Універсал)',table(['Модель','Рів.','Ворог','Реакція','Перемоги, %','Без жодної шкоди, %','Смерть, %','Медіана часу, с','Шкода, % HP'],r.exploit.map(x=>[LABEL[x.model],x.lv,x.enc,x.mode,x.win[0],x.untouched,x.death[0],x.time,x.received])))
  if(r.loot)add('Здобич Сивогрива: 10 год фарму, правила поточної гри',table(['Маршрут','Вибір, с','Таблиця','Сивогривів/г','Перша унікальна з нього: P10 / медіана / P90, г','Мін–макс, г','Отримали, %','Перша унікальна з будь-кого, медіана, г','Унікальних/г','Комплектних/г'],
    r.loot.map(x=>[x.route,x.decision,x.table,round(x.leaderPerHour,1),[x.leader.p10,x.leader.median,x.leader.p90].map(v=>round(v)??'>10').join(' / '),`${round(x.leader.min)??'>10'}–${round(x.leader.max)??'>10'}`,round(100*x.leader.reached,1),round(x.any.median)??'>10',round(x.uniquePerHour),round(x.setPerHour)])))
  return o.join('\n')+'\n'
}
module.exports={run,markdown,hero,NAMES,EXTREME,ENCOUNTERS}
if(require.main===module){
  const arg=k=>{const i=process.argv.indexOf('--'+k);return i<0?null:process.argv[i+1]}
  const r=run({quick:process.argv.includes('--quick'),seed:arg('seed')||'core-01a',only:arg('only')}),out=arg('out')
  if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'combat-lab.json'),JSON.stringify(r)+'\n');fs.writeFileSync(path.join(out,'COMBAT_LAB.md'),markdown(r))}
  else process.stdout.write(markdown(r))
}
