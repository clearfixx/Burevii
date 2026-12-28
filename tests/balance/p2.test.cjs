'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {createRng}=require('../../tools/balance/rng.cjs'),m=require('../../tools/balance/p2-model.cjs'),p1=require('../../tools/balance/proposed-model.cjs')
const K=require('../../tools/balance/p2-calibrate.cjs'),B=require('../../tools/balance/p2-builds.cjs'),{fight}=require('../../tools/balance/combat-lab.cjs')
const {run,markdown,RULES,FOES}=require('../../tools/balance/p2-lab.cjs')
const P=m.PARAMS,NONE=[0,0,0,0,0,0],starter=m.hero({lv:1,a:NONE,eq:[]})
const wins=(s,keys,area,n=200,o={})=>{const r=createRng(keys+area),f=keys.map(k=>m.foe(k,area));let w=0;for(let i=0;i<n;i++)w+=fight(m,s,f,r,{...RULES,...o}).win;return w/n}

test('вимога: темп, рух і вампіризм не залежать від очок характеристик',()=>{
  const rng=createRng('attr'),base=m.hero({lv:60,a:NONE,eq:[]})
  for(let i=0;i<200;i++){
    const s=m.hero({lv:60,a:Array.from({length:6},()=>Math.floor(rng()*180)),eq:[]})
    assert.deepEqual([s.rate,s.speed,s.leech],[base.rate,base.speed,base.leech])
  }
  assert.equal(base.leech,0);assert.equal(base.rate,P.rateBase)
})
test('вимога: здоров’я, захист, урон і ухилення ростуть і від очок, і від речей',()=>{
  const a=i=>NONE.map((_,k)=>k===i?20:0),h=(a,extra=[])=>m.hero({lv:20,a,eq:[],extra}),b=h(NONE)
  for(const [stat,i,item] of [['atk',0,'atk'],['hp',1,'hp'],['evade',2,'evade'],['armor',4,'armor']]){
    assert.ok(h(a(i))[stat]>b[stat],stat+' від очок');assert.ok(h(NONE,[{stat:item,n:30}])[stat]>b[stat],stat+' від речей')
  }
})
test('вимога: герой 1-го рівня перемагає одного вовка й програє зграї стартової зони',()=>{
  assert.ok(wins(starter,['wolf'],1)>.95);assert.equal(wins(starter,['leader','wolf','wolf'],1),0)
})
test('вимога: на 60-му рівні без очок або без речей герой програє зграї, а з ними — ні',()=>{
  const pack=FOES['Сивогрив + 2 вовки']
  assert.ok(wins(m.hero({lv:60,a:NONE,...K.typical(60)}),pack,60)<.05)
  assert.equal(wins(m.hero({lv:60,a:K.even(60),eq:[]}),pack,60),0)
  for(const n of Object.keys(B.BUILDS))assert.equal(wins(m.hero(B.typical(n,60)),pack,60,60),1,n)
})
test('вимога: ендгейм майже невразливий на своєму рівні, але не безсмертний',()=>{
  for(const n of ['Критовик','Страж','Дуеліст']){
    const s=m.hero(B.best(n,60)),r=createRng(n);let low=1,hurt=0
    for(let i=0;i<100;i++){const x=fight(m,s,['leader','wolf','wolf'].map(k=>m.foe(k,60)),r,RULES);assert.ok(x.win);low=Math.min(low,x.minHp);hurt+=x.received>0}
    assert.ok(low>.7,n+' найнижче '+low);assert.ok(hurt>=99,n+' має отримувати шкоду')
    const x=fight(m,s,[{...m.foe('guardian',60),hp:1e12}],r,{...RULES,limit:1800});assert.ok(x.death,n)
  }
})
test('межі: 2,5 удару/с, 55 % ухилення, 75 % броні за будь-яких чисел',()=>{
  const extra=['haste','speed','leech','evade','armor','block','crit','pierce','regen'].map(stat=>({stat,n:1e7}))
  const s=m.hero({lv:60,a:Array(6).fill(1e4),eq:[],extra})
  assert.ok(s.rate<=2.5&&s.speed<=216&&s.leech<=14&&s.crit<=60);assert.ok(m.dodge(s,{lv:1})<=55);assert.ok(m.reduction(s.armor,1,P)<=.75)
})
test('анімація: замах і завершення удару завжди дорівнюють інтервалу',()=>{
  for(const n of [0,50,500,1e6]){const s=m.hero({lv:1,a:NONE,eq:[],extra:[{stat:'haste',n}]});assert.ok(Math.abs(s.wind-.35/s.rate)<1e-12&&s.wind<1/s.rate)}
})
test('калібрування: шість характеристик рівноцінні, числа моделі відповідають розрахунку',()=>{
  const c=K.calibrate();for(const x of c.worth)assert.ok(Math.abs(x-K.TARGET.specialist)<.005)
  for(const k of K.KNOBS.flat())assert.ok(Math.abs(P[k]/c.P[k]-1)<.04,`${k}: ${P[k]} / ${c.P[k]}`)
})
test('білди з урахуванням зграї: розрив до 1,12 на 10 і 30 рівнях, до 1,25 на 60',()=>{
  for(const [lv,max] of [[10,1.12],[30,1.12],[60,1.25]]){
    const v=Object.keys(B.BUILDS).map(n=>K.score({...P},B.typical(n,lv)));const gap=Math.exp(Math.max(...v)-Math.min(...v));assert.ok(gap<max,lv+': '+gap)
  }
})
test('погоня: ворог відпускає героя на заданій відстані',()=>{
  for(const leash of [100,140,200]){
    const x=fight(m,starter,[m.foe('knight',1)],createRng('l'),{...RULES,leash,behavior:'flee',hp:40})
    assert.ok(x.escaped);assert.ok(x.drag>=leash&&x.drag<leash+40,`${leash}: ${x.drag}`)
  }
})
test('погоня: повернення в бій починає ділянку наново, межа від дому не перевищується',()=>{
  const s=m.hero(B.typical('Універсал',30)),f=[m.foe('knight',30)],go=tether=>fight(m,s,f,createRng('d'),{leash:140,tether,behavior:'drag',limit:30})
  assert.ok(go(Infinity).drag>600);assert.ok(go(420).drag<=422)
})
test('погоня з межею закриває перемоги без шкоди; без межі перетягування їх повертає',()=>{
  const s=m.hero(B.typical('Універсал',60)),f=['leader','wolf','wolf'].map(k=>m.foe(k,60))
  const free=(o)=>{const r=createRng('e');let n=0;for(let i=0;i<60;i++){const x=fight(m,s,f,r,o);n+=x.win&&!x.received}return n}
  assert.ok(free({leash:140,behavior:'drag',limit:60})>50)
  assert.equal(free({...RULES,behavior:'drag',limit:60}),0);assert.equal(free({...RULES,behavior:'dance'}),0)
})
test('предмети: старі номери властивостей зберегли зміст, нові дозволено лише у своїх комірках',()=>{
  for(const k of ['prefix','suffix'])p1.PARAMS[k].forEach(([stat],i)=>assert.equal(P[k][i][0],stat))
  const rng=createRng('i'),seen=new Set(),keys=new Set(['j','q','n','level','stat','min','pre','post'])
  for(let i=0;i<20000;i++){
    const o=m.roll(rng,{lv:30,tier:'boss',area:30});for(const k of Object.keys(o))assert.ok(keys.has(k),k)
    if(o.pre!=null){assert.ok(P.prefixSlots[o.pre].includes(o.j));seen.add('p'+o.pre)}
    if(o.post!=null){assert.ok(P.suffixSlots[o.post].includes(o.j));seen.add('s'+o.post)}
  }
  assert.equal(seen.size,11)
})
test('проміжна таблиця Сивогрива: 5 % комплектних і 1 % унікальних',()=>{
  const rng=createRng('t'),n=200000,c=[0,0,0,0,0,0],f=m.foe('leader',10);for(let i=0;i<n;i++)c[m.roll(rng,{lv:10,foe:f}).q]++
  assert.ok(Math.abs(c[4]/n-.05)<.002);assert.ok(Math.abs(c[5]/n-.01)<.001)
})
test('звіт P2 відтворюється за однакового seed',()=>{
  const go=s=>markdown(run({quick:true,seed:s,only:'start'}));assert.equal(go('a'),go('a'));assert.notEqual(go('a'),go('b'))
})
