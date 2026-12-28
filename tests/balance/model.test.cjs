'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {createRng}=require('../../tools/balance/rng.cjs'),{wilson,summary,sampleSize}=require('../../tools/balance/stats.cjs')
const m=require('../../tools/balance/proposed-model.cjs'),cur=require('../../tools/balance/current-model.cjs')
const {expected,duelIndex,fight}=require('../../tools/balance/combat.cjs')
const {BUILDS,PURE,allocate,gear,make,points}=require('../../tools/balance/builds.cjs')
const {calibrate,TARGET}=require('../../tools/balance/calibrate.cjs')
const {run,markdown}=require('../../tools/balance/simulate.cjs')
const P=m.PARAMS,raw={...P,raw:true}

test('генератор відтворюваний, рівномірний, потоки незалежні',()=>{
  const a=createRng('x'),b=createRng('x'),c=createRng('y'),n=200000,bins=Array(20).fill(0)
  for(let i=0;i<n;i++){const v=a();assert.equal(v,b());assert.ok(v>=0&&v<1);bins[Math.floor(v*20)]++}
  assert.notEqual(c(),createRng('x')())
  const chi=bins.reduce((t,k)=>t+(k-n/20)**2/(n/20),0)
  assert.ok(chi<43.8,'χ² '+chi) // 0,1 % для 19 ступенів свободи
  assert.notEqual(createRng('x').fork('a')(),createRng('x').fork('b')())
})
test('статистичні функції',()=>{
  assert.equal(sampleSize(.01),9604)
  const w=wilson(50,100);assert.ok(Math.abs(w.lo-.4038)<.001&&Math.abs(w.hi-.5962)<.001)
  assert.ok(wilson(0,100).hi>.03)
  assert.equal(summary([1,2,3]).mean,2)
})
test('розподіл очок зберігає суму',()=>{
  for(let t=0;t<200;t++)for(const w of Object.values(BUILDS))assert.equal(allocate(t,w).reduce((a,b)=>a+b),t)
})
test('формульний TTK збігається із симуляцією в межах 5 % для боїв від 8 с',()=>{
  for(const w of Object.values(BUILDS)){
    const s=m.hero(make(m,w,30)),f=m.foe('knight',30),r=createRng('ttk'),t=[]
    for(let i=0;i<1500;i++){const x=fight(m,s,[f],r);if(x.win)t.push(x.game-.85)}
    const e=expected(m,s,f).ttk
    assert.ok(Math.abs(summary(t).mean/e-1)<.05,`${summary(t).mean} проти ${e}`)
  }
})
test('P1: коефіцієнти відповідають калібруванню (±3 %)',()=>{
  const c=calibrate()
  for(const k of ['might','mightPen','vigor','dex','percep','percepPower','resist','resistBlock','will','willRegen'])
    assert.ok(Math.abs(P[k]/c.P[k]-1)<.03,`${k}: ${P[k]} проти ${c.P[k]}`)
  for(const x of c.worth)assert.ok(Math.abs(x-TARGET.specialist)<.005)
})
test('P1: ефективність очка спадає всередині порога і завжди додатна',()=>{
  const bounds=[0,...P.mastery.at,400]
  for(let x=0;x<300;x++)assert.ok(m.effective(x+1)>m.effective(x))
  for(let b=1;b<bounds.length;b++)for(let x=bounds[b-1];x+2<bounds[b];x++)
    assert.ok(m.effective(x+2)-m.effective(x+1)<m.effective(x+1)-m.effective(x))
})
test('P1: межі не перевищуються навіть за 100 000 очок і надмірних предметів',()=>{
  const extra=['armor','pierce','crit','block','leech','regen','speed'].map(stat=>({stat,n:1e7}))
  const s=m.hero({lv:60,a:Array(6).fill(1e5),eq:[],extra})
  assert.ok(s.rate<=P.rateBase*(1+P.rateBonus/100)&&s.crit<=60&&s.block<=60&&s.pierce<=60&&s.leech<=16)
  assert.ok(m.reduction(1e9,60,P)<=.75)
})
test('P1: лікування не дає нескінченної витривалості',()=>{
  // Ворог із нескінченним здоров’ям мусить зрештою вбити будь-який білд у спорядженні на відновлення.
  const list=[...Object.values(BUILDS),...Object.values(PURE)]
  let longest=0
  for(const lv of [10,30,60])for(const w of list)for(const [pre,post] of [[0,1],[3,1],[0,0]]){
    const s=m.hero(make(m,w,lv,{q:4,pre,post}))
    const x=fight(m,s,[{...m.foe('guardian',lv),hp:1e12}],createRng([lv,w,pre,post].join()),{maxTime:900})
    assert.ok(!x.win&&!x.timeout,`${lv} ${w}`);longest=Math.max(longest,x.game)
  }
  assert.ok(longest<300,'найдовше виживання '+longest)
  console.log('найдовше виживання, с:',longest.toFixed(0))
})
test('P1: найкраще типове спорядження не виводить індекс за межі 5',()=>{
  for(const lv of [30,60])for(const w of Object.values(BUILDS))for(let pre=0;pre<4;pre++)for(let post=0;post<4;post++){
    const d=duelIndex(m,m.hero(make(m,w,lv,{q:4,pre,post}),raw),m.foe('guardian',lv))
    assert.ok(d<5,`${lv} ${w} ${pre}/${post}: ${d}`)
  }
})
test('поточна модель справді дає невразливість, P1 — ні',()=>{
  const tank=lv=>[0,0,0,0,points(lv),0]
  assert.equal(cur.taken(cur.hero({a:tank(13)}),cur.foe('guardian'),false),1)
  assert.ok(m.taken(m.hero({lv:13,a:tank(13),eq:[]}),m.foe('guardian',13),false)>5)
})
test('P1: іменовані білди в межах 25 % на рівнях 10–60',()=>{
  for(const lv of [10,20,30,45,60]){
    const v=Object.values(BUILDS).map(w=>duelIndex(m,m.hero(make(m,w,lv),raw),m.foe('knight',lv)))
    assert.ok(Math.max(...v)/Math.min(...v)<1.25,lv+': '+v)
  }
})
test('P1: предмет має той самий набір полів, що й у грі',()=>{
  const a=createRng('f'),b=createRng('f'),allowed=new Set(['j','q','n','level','stat','min','pre','post'])
  for(let i=0;i<5000;i++){
    const o=m.roll(a,{lv:20,tier:'boss'});for(const k of Object.keys(o))assert.ok(allowed.has(k),k)
    assert.ok(o.level<=20&&Number.isInteger(o.n)&&o.n>0)
    assert.deepEqual(o,m.roll(b,{lv:20,tier:'boss'}))
  }
})
test('таблиці випадіння P1 дають у сумі 100 %',()=>{
  for(const t of Object.values(P.drop.tables))assert.ok(Math.abs(t.reduce((a,b)=>a+b)-1)<1e-9)
})
test('звіт відтворюється байт у байт за однакового seed',()=>{
  const x=markdown(run({quick:true,seed:'t',only:'loot'})),y=markdown(run({quick:true,seed:'t',only:'loot'}))
  assert.equal(x,y)
  assert.notEqual(x,markdown(run({quick:true,seed:'u',only:'loot'})))
})
