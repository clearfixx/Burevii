#!/usr/bin/env node
'use strict'
// CORE-01B: node tools/balance/p2-lab.cjs [--quick] [--seed текст] [--only розділ] [--out каталог]
const fs=require('node:fs'),path=require('node:path')
const {createRng}=require('./rng.cjs'),{summary,wilson}=require('./stats.cjs')
const model=require('./p2-model.cjs'),K=require('./p2-calibrate.cjs'),B=require('./p2-builds.cjs')
const {fight}=require('./combat-lab.cjs'),{session}=require('./progression.cjs'),{allocate,points,ATTRS}=require('./builds.cjs')
const RULES={leash:140,tether:420} // ділянка погоні та найбільша відстань від дому
const FOES={'Вовк':['wolf'],'Іклан':['fang'],'Вепр':['boar'],'Крижаний дух':['spirit'],'Вартовий руїн':['knight'],'Сивогрив + 2 вовки':['leader','wolf','wolf'],'Вартовий криги':['guardian']}
const MAIN=['Вартовий руїн','Сивогрив + 2 вовки','Вартовий криги'],NONE=[0,0,0,0,0,0]
const round=(x,d=1)=>x==null||!isFinite(x)?null:Number(x.toFixed(d))
function cell(s,keys,area,n,rng,o={}){
  const foes=keys.map(k=>model.foe(k,area)),v=[];for(let i=0;i<n;i++)v.push(fight(model,s,foes,rng,{...RULES,...o}))
  const share=k=>{const w=wilson(v.filter(r=>r[k]).length,n);return [w.p,w.lo,w.hi].map(x=>round(100*x))}
  const won=v.filter(r=>r.win),mean=f=>round(summary(v.map(f)).mean)
  return {win:share('win'),death:share('death'),escaped:share('escaped'),stalemate:share('stalemate'),time:won.length?round(summary(won.map(r=>r.time)).p50):null,
    received:mean(r=>100*r.received/s.hp),left:won.length?round(100*summary(won.map(r=>r.hp/s.hp)).mean):null,low:won.length?round(100*summary(won.map(r=>r.minHp)).p10):null,
    untouched:round(100*won.filter(r=>!r.received).length/n),heal:mean(r=>100*(r.regen+r.leech)/s.hp),released:round(summary(v.filter(r=>r.released!=null).map(r=>r.released)).p50),drag:round(Math.max(...v.map(r=>r.drag)),0)}
}
// 1. Перші рівні у стартовій зоні (вороги 1-го рівня).
function start(cfg,rng){
  const rows=[]
  for(const [name,b] of [['Рівень 1, без речей',{lv:1,a:NONE,eq:[]}],...[2,3,4,5,6,8,10].map(lv=>['Рівень '+lv+', типові речі',{lv,a:K.even(lv),...K.typical(lv)}])]){
    const s=model.hero(b);for(const [foe,keys] of Object.entries(FOES))rows.push({name,foe,...cell(s,keys,1,cfg.fights,rng.fork(name+foe))})
  }
  return rows
}
// 2. Білди зі звичайним спорядженням проти ворогів свого рівня; окремо занедбаний розвиток.
function builds(cfg,rng){
  const rows=[]
  for(const lv of [10,30,60]){
    const list=[...Object.keys(B.BUILDS).map(n=>[n,B.typical(n,lv)]),['Без очок',{lv,a:NONE,...K.typical(lv)}],['Без речей',{lv,a:K.even(lv),eq:[]}]]
    for(const [name,b] of list){const s=model.hero(b);for(const foe of MAIN)rows.push({lv,name,foe,index:round(K.groupIndex(model,s,FOES[foe].map(k=>model.foe(k,lv))),2),...cell(s,FOES[foe],lv,cfg.fights,rng.fork([lv,name,foe].join()))})}
  }
  return rows
}
// 3. Ендгейм: найкраще спорядження, вороги від свого рівня до +40.
function endgame(cfg,rng){
  const rows=[],gears=[]
  for(const name of Object.keys(B.BUILDS)){
    const b=B.best(name,60),s=model.hero(b)
    gears.push({name,rate:round(s.rate,2),hp:s.hp,dodge:round(model.dodge(s,{lv:60})),dr:round(100*model.reduction(s.armor,60,model.PARAMS)),block:round(s.block),crit:round(s.crit),leech:round(s.leech),
      eq:b.eq.map(o=>['зв','добр','рідк','епіч','компл','унік'][o.q]+(o.pre==null?'':' '+[model.PARAMS.prefix[o.pre][0],model.PARAMS.suffix[o.post]?.[0]].filter(Boolean).join('+')))})
    for(const area of [60,70,80,100])for(const foe of MAIN)rows.push({name,area,foe,...cell(s,FOES[foe],area,cfg.end,rng.fork([name,area,foe].join()))})
  }
  return {rows,gears}
}
// 4. Погоня: ділянка, межа від дому, відступ, випад.
const HEROES={'Рівень 1, рух 120':()=>({lv:1,a:NONE,eq:[]}),'Рівень 30, рух 156':()=>B.typical('Універсал',30),'Рівень 60, рух 171':()=>B.typical('Універсал',60)}
function chase(cfg,rng){
  const rows=[],add=(who,b,s,foe,behavior,o,label=behavior)=>{
    const x={...RULES,behavior,...o};rows.push({who,leash:x.leash,tether:isFinite(x.tether)?x.tether:null,foe,behavior:label,...cell(s,FOES[foe],b.lv,cfg.move,rng.fork([who,foe,label,x.leash,x.tether].join()),x)})
  }
  for(const [who,f] of Object.entries(HEROES)){
    const b=f(),s=model.hero(b)
    for(const foe of MAIN){
      for(const leash of [100,140,200])add(who,b,s,foe,'flee',{leash,hp:s.hp*.35})
      add(who,b,s,foe,'dance',{})
      for(const tether of [Infinity,420])add(who,b,s,foe,'drag',{tether,limit:60})
    }
  }
  const weak=B.typical('Берсерк',10),ws=model.hero(weak)
  for(const foe of MAIN)for(const behavior of ['stand','retreat'])add('Берсерк 10',weak,ws,foe,behavior,{})
  // Найшвидший можливий герой: чи потрібен ворогові випад на 95 одиниць.
  const b=B.typical('Універсал',60),fast={...model.hero(b),speed:210}
  for(const foe of MAIN)for(const lunge of [70,95])add('Рух 210 (межа)',b,fast,foe,'dance',{lunge},lunge===70?'dance':'dance з випадом')
  return rows
}
// 5. Темп атак від речей.
function tempo(){
  const rows=[],P=model.PARAMS,add=(name,lv,parts)=>{const s=model.hero({lv,a:B.alloc('Універсал',lv),eq:[],extra:parts?[{stat:'haste',n:parts*P.prefix[4][1]*model.affixScale(lv)}]:[]});rows.push({name,lv,rate:round(s.rate,2),interval:round(1/s.rate,2),wind:round(s.wind,2),swing:round(1/s.rate-s.wind,2)})}
  for(const [n,k] of [['Без речей на темп',0],['Одна властивість',1],['Три властивості',3],['Три властивості + комплект',4]])for(const lv of [1,30,60])if(k||lv===1)add(n,lv,k)
  return rows
}
// 6. Різноманітність: випадкові розподіли з типовим спорядженням.
function diversity(cfg,rng){
  const rows=[],P={...model.PARAMS,raw:true}
  for(const lv of [10,30,60]){
    const g=K.typical(lv),r=rng.fork(lv),f=a=>K.score(P,{lv,a,...g}),v=[]
    for(let i=0;i<cfg.allocations;i++){const w=Array.from({length:6},()=>{const z=Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());return z*z});const a=allocate(points(lv),w);v.push({a,v:Math.exp(f(a))})}
    let top=v.reduce((x,y)=>y.v>x.v?y:x)
    for(let step=16;step;step>>=1)for(let better=true;better;){better=false
      for(let i=0;i<6;i++)for(let j=0;j<6;j++)if(i!==j&&top.a[i]>=step){const a=top.a.slice();a[i]-=step;a[j]+=step;const x=Math.exp(f(a));if(x>top.v+1e-9){top={a,v:x};better=true}}}
    const near=v.filter(x=>x.v>=.85*top.v),lead=ATTRS.map((_,i)=>round(100*near.filter(x=>x.a.indexOf(Math.max(...x.a))===i).length/v.length))
    rows.push({lv,optimum:top.a,even:round(100*Math.exp(f(K.even(lv)))/top.v),none:round(100*Math.exp(f(NONE))/top.v),viable:round(100*near.length/v.length),lead,named:Object.fromEntries(Object.keys(B.BUILDS).map(n=>[n,round(100*Math.exp(f(B.alloc(n,lv)))/top.v)]))})
  }
  return rows
}
// 7. Прогресія та здобич у сесіях.
function progression(cfg,rng){
  const rows=[],marks=[1,2,5,10,20,40,60]
  for(const [name,w] of Object.entries(B.BUILDS)){
    const runs=[];for(let i=0;i<cfg.sessions;i++)runs.push(session(model,w,rng.fork(name+i),{hours:60,marks}))
    const med=f=>{const v=runs.map(f).map(x=>x??Infinity).sort((a,b)=>a-b)[runs.length>>1];return isFinite(v)?round(v/3600,2):null}
    rows.push({name,runs:runs.length,levels:Object.fromEntries([5,10,20,30,40,50,60].map(l=>[l,med(r=>r.log.levels[l])])),
      set:med(r=>r.log.sets),unique:med(r=>r.log.unique),all:med(r=>r.log.allUniques),allShare:round(100*runs.filter(r=>r.log.allUniques).length/runs.length,0),
      area:marks.map((h,i)=>round(summary(runs.map(r=>r.log.marks[i].area-r.log.marks[i].lv)).mean)),rate:round(summary(runs.map(r=>r.stats.rate)).mean,2),speed:round(summary(runs.map(r=>r.stats.speed)).mean,0),leech:round(summary(runs.map(r=>r.stats.leech)).mean),spent:round(100*summary(runs.map(r=>r.spent/r.earned)).mean)})
  }
  return rows
}
const SECTIONS={start,builds,endgame,chase,tempo,diversity,progression}
function run({quick=false,seed='core-01b',only=null}={}){
  const cfg=quick?{fights:60,end:30,move:30,allocations:100,sessions:2}:{fights:2401,end:600,move:600,allocations:3000,sessions:40}
  const rng=createRng(seed),out={seed,config:cfg,rules:RULES}
  for(const [k,f] of Object.entries(SECTIONS))if(!only||only===k)out[k]=f(cfg,rng.fork(k))
  return out
}
const table=(h,rows)=>['| '+h.join(' | ')+' |','|'+h.map((_,i)=>i?'---:':'---').join('|')+'|',...rows.map(r=>'| '+r.map(x=>x??'—').join(' | ')+' |')].join('\n'),pc=([p,a,b])=>`${p} (${a}–${b})`
function markdown(r){
  const o=['# Результати CORE-01B · модель P2','',`Згенеровано: \`node tools/balance/p2-lab.cjs --out tools/balance/results\`, seed \`${r.seed}\`. Не редагувати вручну. Висновки — docs/core/CORE_01B_P2_MODEL.md.`,'',`Обсяги: ${JSON.stringify(r.config)}. Погоня: ${JSON.stringify(r.rules)}.`]
  const add=(t,b)=>o.push('','## '+t,'',b),H=['Перемоги, % (95 % ДІ)','Смерть, %','Час, с','Шкода, % HP','Лікування, % HP','Залишок HP, %','Найнижче HP (P10), %'],R=x=>[pc(x.win),x.death[0],x.time,x.received,x.heal,x.left,x.low]
  if(r.start)add('Перші рівні у стартовій зоні',table(['Герой','Ворог 1-го рівня',...H],r.start.map(x=>[x.name,x.foe,...R(x)])))
  if(r.builds)add('Білди з типовим спорядженням, вороги свого рівня',table(['Рів.','Білд','Ворог','Індекс',...H],r.builds.map(x=>[x.lv,x.name,x.foe,x.index,...R(x)])))
  if(r.endgame){add('Найкраще спорядження 60-го рівня',table(['Білд','Темп','HP','Ухилення, %','Броня, %','Блок, %','Крит, %','Вампіризм, %','Зброя','Обладунок','Щит','Взуття','Аксесуар','Шолом'],r.endgame.gears.map(x=>[x.name,x.rate,x.hp,x.dodge,x.dr,x.block,x.crit,x.leech,...x.eq])))
    add('Ендгейм: герой 60-го рівня проти сильніших зон',table(['Білд','Рів. ворога','Ворог',...H],r.endgame.rows.map(x=>[x.name,x.area,x.foe,...R(x)])))}
  if(r.chase)add('Погоня. flee — втеча з 35 % HP, drag — перетягування, dance — вихід перед ударом, retreat — відступ за HP < 35 % і повернення',table(['Герой','Ділянка','Межа від дому','Ворог','Поведінка','Перемоги, %','Без шкоди, %','Смерть, %','Втекли, %','Без результату, %','Відпустив через, с','Найдалі від дому','Шкода, % HP'],r.chase.map(x=>[x.who,x.leash,x.tether,x.foe,x.behavior,x.win[0],x.untouched,x.death[0],x.escaped[0],x.stalemate[0],x.released,x.drag,x.received])))
  if(r.tempo)add('Темп атак від речей',table(['Речі','Рів.','Ударів/с','Інтервал, с','Замах, с','Завершення удару, с'],r.tempo.map(x=>[x.name,x.lv,x.rate,x.interval,x.wind,x.swing])))
  if(r.diversity)add('Різноманітність (зграя врахована), % від оптимуму',table(['Рів.','Оптимум (М/С/В/П/Ст/Во)','Рівномірний','Без очок','Життєздатних, %','Провідна серед життєздатних, %',...Object.keys(B.BUILDS)],r.diversity.map(x=>[x.lv,x.optimum.join('/'),x.even,x.none,x.viable,x.lead.join(' / '),...Object.values(x.named)])))
  if(r.progression){add('Прогресія: медіана годин до рівня',table(['Білд','5','10','20','30','40','50','60'],r.progression.map(x=>[x.name,...Object.values(x.levels)])))
    add('Здобич і спорядження в сесіях по 60 год',table(['Білд','Перша унікальна, г','Усі комплектні, г','Усі унікальні, г (досягли, %)','Рівень зони мінус рівень героя: 1/2/5/10/20/40/60 г','Темп на 60 год','Рух','Вампіризм, %','Витрачено золота, %'],r.progression.map(x=>[x.name,x.unique,x.set,`${x.all??'—'} (${x.allShare})`,x.area.join(' / '),x.rate,x.speed,x.leech,x.spent])))}
  return o.join('\n')+'\n'
}
module.exports={run,markdown,cell,RULES,FOES,HEROES}
if(require.main===module){
  const arg=k=>{const i=process.argv.indexOf('--'+k);return i<0?null:process.argv[i+1]}
  const r=run({quick:process.argv.includes('--quick'),seed:arg('seed')||'core-01b',only:arg('only')}),out=arg('out')
  if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'p2-lab.json'),JSON.stringify(r)+'\n');fs.writeFileSync(path.join(out,'P2_LAB.md'),markdown(r))}
  else process.stdout.write(markdown(r))
}
