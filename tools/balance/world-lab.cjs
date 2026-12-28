#!/usr/bin/env node
'use strict'
// CORE-01C: node tools/balance/world-lab.cjs [--quick] [--seed текст] [--only розділ] [--out каталог]
const fs=require('node:fs'),path=require('node:path')
const {createRng}=require('./rng.cjs'),{summary,wilson}=require('./stats.cjs'),T=require('./attack-timer.cjs')
const w=require('./world-model.cjs'),B=require('./p2-builds.cjs'),K=require('./p2-calibrate.cjs')
const {fight}=require('./combat-lab.cjs'),{session}=require('./progression.cjs'),{timing}=require('./combat.cjs')
const RULES={leash:140,tether:420},NONE=[0,0,0,0,0,0]
const FOES={'Вовк':['wolf'],'Іклан':['fang'],'Вепр':['boar'],'Крижаний дух':['spirit'],'Вартовий руїн':['knight'],'Зграя':['leader','wolf','wolf'],'Бос':['guardian']}
const SIMPLE=['Вовк','Іклан','Вепр','Крижаний дух'],PLAY=2.5 // годин гри на день
const round=(x,d=1)=>x==null||!isFinite(x)?null:Number(x.toFixed(d))
const typical=lv=>lv===1?{lv,a:NONE,eq:[]}:{lv,a:K.even(lv),...K.typical(lv)}
function cell(b,keys,zone,n,rng){
  const s=w.hero(b),foes=keys.map(k=>w.foe(k,w.at(zone,b.lv))),v=[];for(let i=0;i<n;i++)v.push(fight(w,s,foes,rng,RULES))
  const won=v.filter(r=>r.win),lost=v.filter(r=>r.death),p=wilson(won.length,n)
  return {win:round(100*p.p),lo:round(100*p.lo),hi:round(100*p.hi),time:won.length?round(summary(won.map(r=>r.time)).p50):null,
    low:won.length?round(100*summary(won.map(r=>r.minHp)).mean):null,blows:lost.length?round(summary(lost.map(r=>r.taken)).mean):null}
}
// 1. Рання спроба зайти у 2-гу локацію та готовність на 15-му рівні.
function second(cfg,rng){
  const rows=[],list=[...[1,3,5,8,10,12,15].map(l=>['Рівень '+l+', типові речі',typical(l)]),['Рівень 15, без очок',{lv:15,a:NONE,...K.typical(15)}],['Рівень 15, без речей',{lv:15,a:K.even(15),eq:[]}],['Рівень 15, найкращі речі',B.best('Страж',15)]]
  for(const [name,b] of list)for(const [foe,keys] of Object.entries(FOES))rows.push({name,foe,...cell(b,keys,1,cfg.fights,rng.fork(name+foe))})
  return rows
}
// 2. Відчуття прокачки: той самий рівень ворога, різні локації.
function feeling(cfg,rng){
  const rows=[]
  for(const zone of [0,1,2,3])for(const lv of [1,5,10,15,20,30,45,60])if(lv>=w.WORLD.zones[zone].min)
    for(const foe of ['Вепр','Зграя','Бос'])rows.push({zone,lv,foe,edge:round(w.edge(zone,lv),2),...cell(typical(lv),FOES[foe],zone,cfg.fights,rng.fork([zone,lv,foe].join()))})
  return rows
}
// 3. Пробіжка повз ворогів: двовимірний рух, герой біжить прямо і не б'ється.
function runPast(s,foes,offset,rng){
  const pack=foes.length>1,h={x:-300,y:0,hp:s.hp},list=foes.map((f,i)=>({f,x:[0,-52,52][i],y:offset+(i?47:0),t:T.create(),w:timing(f),state:'idle'}))
  for(const u of list){u.hx=u.x;u.hy=u.y;u.ax=u.x;u.ay=u.y}
  let hits=0,dt=1/60
  for(let i=0;i<60*20&&h.x<700&&h.hp>0;i++){
    h.x+=s.speed*dt
    const aggro=pack&&list.some(u=>Math.hypot(h.x-u.x,h.y-u.y)<155)
    for(const u of list){
      const dx=h.x-u.x,dy=h.y-u.y,d=Math.hypot(dx,dy)
      if(d<70){u.state='fight';u.ax=u.x;u.ay=u.y}else if(u.state==='fight')u.state='chase'
      else if(u.state==='idle'&&aggro){u.state='chase';u.ax=u.x;u.ay=u.y}
      if(u.state==='chase'&&Math.hypot(u.x-u.ax,u.y-u.ay)>=RULES.leash||Math.hypot(u.x-u.hx,u.y-u.hy)>=RULES.tether)u.state='home'
      if((u.state==='fight'||u.state==='chase')&&d>51){const k=Math.min(d-51,89*dt)/d;u.x+=dx*k;u.y+=dy*k}
      if(d<70){if(T.advance(u.t,u.w,dt)>=0&&rng()*100>=w.dodge(s,u.f)){h.hp-=w.taken(s,u.f,rng()*100<s.block);hits++}}else T.rest(u.t,dt)
    }
  }
  return {alive:h.hp>0,hits,lost:Math.min(1,1-h.hp/s.hp)}
}
function running(cfg,rng){
  const rows=[],s=w.hero(typical(1))
  for(const zone of [0,1])for(const foe of ['Іклан','Вартовий руїн','Зграя','Бос'])for(const offset of [0,40,75,120,170]){
    const r=rng.fork([zone,foe,offset].join()),v=[];for(let i=0;i<cfg.runs;i++)v.push(runPast(s,FOES[foe].map(k=>w.foe(k,w.at(zone,1))),offset,r))
    rows.push({zone,foe,offset,alive:round(100*v.filter(x=>x.alive).length/v.length),hits:round(summary(v.map(x=>x.hits)).mean),lost:round(100*summary(v.map(x=>x.lost)).mean)})
  }
  return rows
}
// 4. Крива досвіду і винагорода за простого моба (Іклана) у кожній локації.
function curve(){
  return [1,2,3,5,10,14,15,20,30,40,45,50,55,59,60,80,99].map(lv=>({lv,mobs:Math.round(w.mobs(lv)),need:w.need(lv),
    reward:w.WORLD.zones.map((z,i)=>lv>=z.min?w.xpFor(w.foe('fang',w.at(i,lv)),lv):null),
    kills:w.WORLD.zones.map((z,i)=>lv>=z.min?Math.ceil(w.need(lv)/w.xpFor(w.foe('fang',w.at(i,lv)),lv)):null)}))
}
// 5. Повний шлях до 60-го рівня ідеальним фармом. realDays додає 25 % на загибелі, меню та відпочинок.
const LOSS=.25
function journey(cfg,rng){
  const rows=[]
  for(const [name,weights] of Object.entries(B.BUILDS)){
    const runs=[];for(let i=0;i<cfg.sessions;i++)runs.push(session(w,weights,rng.fork(name+i),{hours:4000,areas:w.areas,until:60,marks:[]}))
    const avg=f=>round(summary(runs.map(f)).mean),L=[2,3,5,10,15,20,30,40,45,50,55,59,60]
    const zone={};for(let l=1;l<60;l++){const z=runs.map(r=>r.log.areas[l]?.zone).filter(x=>x!=null);zone[l]=z.sort((a,b)=>a-b)[z.length>>1]}
    rows.push({name,runs:runs.length,hours:Object.fromEntries(L.map(l=>[l,avg(r=>r.log.levels[l]/3600)])),
      last:{hours:avg(r=>(r.log.levels[60]-r.log.levels[59])/3600),kills:round(summary(runs.map(r=>r.log.kills[59])).mean,0)},
      kills:round(summary(runs.map(r=>r.k)).mean,0),days:avg(r=>r.log.levels[60]/3600/PLAY),realDays:avg(r=>r.log.levels[60]/3600/PLAY/(1-LOSS)),moves:[1,2,3].map(z=>Number(Object.keys(zone).find(l=>zone[l]>=z)||0)||null),
      sets:round(summary(runs.map(r=>r.log.sets==null?NaN:r.log.sets/3600)).mean)})
  }
  return rows
}
// 6. Останній рівень (59→60): де і кого фармити.
function lastLevel(cfg,rng){
  const rows=[],lv=59,b=B.best('Берсерк',lv),simple=[['fang'],['boar'],['spirit']]
  for(const [name,zones,encounters] of [['Усі вороги локації 4',[3]],['Лише прості моби локації 4',[3],simple],['Усі вороги локації 1',[0]],['Лише прості моби локації 1',[0],simple]]){
    const v=[],hours=20;for(let i=0;i<cfg.sessions;i++){
      const r=session(w,B.BUILDS['Берсерк'],rng.fork(name+i),{hours,marks:[],startLevel:lv,maxLevel:lv,gear:b.eq,areas:l=>zones.map(z=>w.at(z,l)),...(encounters?{encounters}:{})})
      v.push({xp:r.xp/hours,kills:r.k/hours})
    }
    const xp=summary(v.map(x=>x.xp)).mean,h=w.need(lv)/xp;rows.push({name,killsPerHour:round(summary(v.map(x=>x.kills)).mean,0),hours:round(h),kills:round(h*summary(v.map(x=>x.kills)).mean,0),days:round(h/PLAY)})
  }
  return rows
}
const SECTIONS={second,feeling,running,curve,journey,lastLevel}
function run({quick=false,seed='core-01c',only=null}={}){
  const cfg=quick?{fights:60,runs:40,sessions:1}:{fights:2401,runs:1000,sessions:12},rng=createRng(seed),out={seed,config:cfg,world:w.WORLD}
  for(const [k,f] of Object.entries(SECTIONS))if(!only||only.split(',').includes(k))out[k]=f(cfg,rng.fork(k))
  return out
}
const table=(h,rows)=>['| '+h.join(' | ')+' |','|'+h.map((_,i)=>i?'---:':'---').join('|')+'|',...rows.map(r=>'| '+r.map(x=>x??'—').join(' | ')+' |')].join('\n')
function markdown(r){
  const o=['# Результати CORE-01C · локації та досвід','',`Згенеровано: \`node tools/balance/world-lab.cjs --out tools/balance/results\`, seed \`${r.seed}\`. Не редагувати вручну. Висновки — docs/core/CORE_01C_WORLD.md.`,'',`Обсяги: ${JSON.stringify(r.config)}.`],add=(t,b)=>o.push('','## '+t,'',b)
  if(r.second)add('Друга локація (мінімальний рівень 15)',table(['Герой','Ворог','Перемоги, % (95 % ДІ)','Час, с','Найнижче HP у перемозі, %','Ударів до смерті'],r.second.map(x=>[x.name,x.foe,`${x.win} (${x.lo}–${x.hi})`,x.time,x.low,x.blows])))
  if(r.feeling)add('Відчуття прокачки: ворог завжди рівня героя (але не нижче мінімуму локації)',table(['Локація','Рівень','Ворог','Перевага','Перемоги, %','Час, с','Найнижче HP, %'],r.feeling.map(x=>[x.zone+1,x.lv,x.foe,x.edge,x.win,x.time,x.low])))
  if(r.running)add('Пробіжка героя 1-го рівня повз ворогів',table(['Локація','Ворог','Відстань збоку','Вижив, %','Ударів','Втрачено HP, %'],r.running.map(x=>[x.zone+1,x.foe,x.offset,x.alive,x.hits,x.lost])))
  if(r.curve)add('Крива досвіду: простий моб — Іклан',table(['Рівень','Простих мобів','XP до наступного','XP за моба: лок. 1','2','3','4','Мобів до рівня: лок. 1','2','3','4'],r.curve.map(x=>[x.lv,x.mobs,x.need,...x.reward,...x.kills])))
  if(r.journey)add('Шлях до 60-го рівня, години ідеального фарму',table(['Білд',...Object.keys(r.journey[0].hours),'59→60, год','59→60, убивств','Убивств усього',`Днів по ${PLAY} год`,'Днів із втратами 25 %','Перехід у лок. 2 / 3 / 4 на рівні','Комплектні речі, год'],r.journey.map(x=>[x.name,...Object.values(x.hours),x.last.hours,x.last.kills,x.kills,x.days,x.realDays,x.moves.join(' / '),x.sets])))
  if(r.lastLevel)add('Останній рівень 59→60',table(['Спосіб','Убивств/год','Годин','Убивств',`Днів по ${PLAY} год`],r.lastLevel.map(x=>[x.name,x.killsPerHour,x.hours,x.kills,x.days])))
  return o.join('\n')+'\n'
}
module.exports={run,markdown,typical,runPast,cell,RULES,FOES,SIMPLE}
if(require.main===module){
  const arg=k=>{const i=process.argv.indexOf('--'+k);return i<0?null:process.argv[i+1]}
  const r=run({quick:process.argv.includes('--quick'),seed:arg('seed')||'core-01c',only:arg('only')}),out=arg('out')
  if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'world-lab.json'),JSON.stringify(r)+'\n');fs.writeFileSync(path.join(out,'WORLD_LAB.md'),markdown(r))}
  else process.stdout.write(markdown(r))
}
