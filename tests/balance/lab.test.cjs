'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {createRng}=require('../../tools/balance/rng.cjs'),{load}=require('./harness.cjs')
const cur=require('../../tools/balance/current-model.cjs'),p1=require('../../tools/balance/proposed-model.cjs')
const base=require('../../tools/balance/combat.cjs'),lab=require('../../tools/balance/combat-lab.cjs')
const loot=require('../../tools/balance/leader-loot.cjs'),{run,markdown,hero}=require('../../tools/balance/lab.cjs')
const {BUILDS,make}=require('../../tools/balance/builds.cjs')

test('стенд із рухом у режимі tick повторює базовий рушій, якщо герой стоїть',()=>{
  for(const m of [cur,p1])for(const lv of [1,10,30])for(const key of ['knight','guardian'])for(const w of Object.values(BUILDS).slice(0,4)){
    const s=m.hero(make(m,w,lv)),f=[m.foe(key,lv)],id=[m.id,lv,key,w].join()
    const a=base.fight(m,s,f,createRng(id)),b=lab.fight(m,s,f,createRng(id),{mode:'legacy',start:46,limit:600})
    assert.deepEqual([b.win,b.hits,b.dealt,b.received],[a.win,a.hits,a.dealt,a.received],id)
    assert.ok(Math.abs(a.hp-b.hp)<1e-6,id)
  }
})
test('dist/: вихід із радіуса перед ударом дозволяє вбити боса без шкоди',()=>{
  const g=load(createRng('dance'))
  g(`s.a=[5,5,5,4,4,4];s.lv=10;s.k=5;s.eq=[0,1,2,3,4,5].map(j=>({j,n:10,q:0}))
    mobs=mobs.filter(o=>o.name==='Вартовий криги');var m=mobs[0],taken=0,real=hit,away=false,i=0
    hero.x=m.x+66;hero.y=m.y;hero.hp=calc().hp
    hit=(p,q,n,c)=>{if(q===hero)taken+=n;real(p,q,n,c)}
    for(;i<7200&&!hero.dead&&!m.dead;i++){
      let dt=1/60;if(impact>0){impact-=dt;dt*=.31}
      let gap=D(hero.x-m.x,hero.y-m.y)
      if(!away&&m.wind&&m.wind<.12)away=true;else if(away&&gap>=70)away=false
      keys=away?{KeyD:1}:gap>66?{KeyA:1}:{};tick(dt)
    }`)
  assert.ok(g('m.dead>0'));assert.equal(g('taken'),0)
})
test('P1: числової невразливості немає навіть у крайньої броні з вампіризмом',()=>{
  const {endless}=run({quick:true,seed:'t',only:'endless'})
  for(const r of endless.filter(r=>r.model==='proposed'))assert.equal(r.alive,0,JSON.stringify(r))
  assert.ok(endless.some(r=>r.model==='current'&&r.alive===100))
})
test('здоров’я в межах, бій завжди має рівно один наслідок',()=>{
  const rng=createRng('inv')
  for(let i=0;i<300;i++){
    const lv=[1,10,30,60][i%4],name=['Універсал','Крайня броня','Крайній вампіризм'][i%3],s=hero(p1,name,lv)
    const x=lab.fight(p1,s,['leader','wolf','wolf'].map(k=>p1.foe(k,lv)),rng,{behavior:['stand','retreat','dance'][i%3],limit:60})
    assert.equal(x.win+x.death+x.stalemate,1);assert.ok(x.hp>=0&&x.hp<=s.hp+1e-9)
    if(x.death)assert.equal(x.hp,0)
    // Баланс здоров’я сходиться, доки герой не лікується поза боєм.
    if(!x.exits&&!x.death)assert.ok(Math.abs(s.hp-x.received+x.regen+x.leech-x.hp)<.5+s.hp*.02,JSON.stringify(x))
  }
})
test('таблиці Сивогрива: сума 100 %, інші вороги не змінені',()=>{
  for(const t of Object.values(loot.TABLES))if(t)assert.ok(Math.abs(t.reduce((a,b)=>a+b)-1)<1e-9)
  const v=loot.variant(loot.TABLES['Елітна P1'])
  for(const key of ['fang','wolf','guardian']){
    const f=cur.foe(key),a=createRng(key),b=createRng(key)
    for(let i=0;i<2000;i++)assert.deepEqual(v.roll(a,{lv:10,boss:f.boss,foe:f}),cur.roll(b,{lv:10,boss:f.boss}))
  }
})
test('медіана до першої унікальної збігається з теорією ln2/p',()=>{
  for(const [name,p] of [['Чинна (босова)',.12],['Проміжна',.01]]){
    const r=loot.farm({table:name,route:'Лише зграя',hours:10,runs:300,rng:createRng(name)})
    const kills=r.leader.median*r.leaderPerHour,theory=Math.log(2)/-Math.log(1-p)
    assert.ok(Math.abs(kills/theory-1)<.3,`${name}: ${kills} проти ${theory}`)
  }
})
test('звіт CORE-01A відтворюється за однакового seed',()=>{
  const go=seed=>markdown(run({quick:true,seed,only:'timerImpact'}))
  assert.equal(go('a'),go('a'));assert.notEqual(go('a'),go('b'))
})
