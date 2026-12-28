'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {load}=require('./harness.cjs')
const {createRng}=require('../../tools/balance/rng.cjs')
const model=require('../../tools/balance/current-model.cjs')
const {fight}=require('../../tools/balance/combat.cjs')
const plain=o=>JSON.parse(JSON.stringify(o))
const NAMES=Object.fromEntries(Object.entries(model.FOES).map(([k,f])=>[f.name,k]))

test('противники й затримки відродження збігаються з dist',()=>{
  const game=load(Math.random)
  const mobs=plain(game('mobs'))
  assert.equal(mobs.length,8)
  for(const m of mobs){
    const f=model.FOES[NAMES[m.name]]
    assert.deepEqual([m.max,m.atk,m.armor,m.delay,m.leader?1:m.i],[f.hp,f.atk,f.armor,f.delay,f.boss],m.name)
  }
})
test('генерація предметів збігається на 20 000 кидків',()=>{
  const a=createRng('roll'),b=createRng('roll'),game=load(a),pick=createRng('lv')
  game('s.k=5')
  const roll=game('(boss,lv)=>{s.lv=lv;return roll(boss)}')
  for(let i=0;i<20000;i++){
    const lv=1+Math.floor(pick()*80),boss=i%2
    assert.deepEqual(plain(roll(boss,lv)),model.roll(b,{lv,boss}))
  }
  assert.deepEqual(plain(game('s.k=1,roll(0)')),model.roll(b,{lv:1,firstKill:true}))
})
test('характеристики calc() збігаються на 5 000 випадкових героїв',()=>{
  const game=load(Math.random),rng=createRng('calc'),calc=game('(eq,a)=>calc(eq,a)')
  for(let i=0;i<5000;i++){
    const lv=1+Math.floor(rng()*60),a=Array.from({length:6},()=>Math.floor(rng()*40))
    const eq=Array.from({length:6},(_,j)=>rng()<.2?null:{...model.roll(rng,{lv,boss:1}),j})
    const x=plain(calc(eq,a)),y=model.hero({a,eq})
    for(const k of Object.keys(x))assert.ok(Math.abs(x[k]-y[k])<1e-9,k)
  }
})
test('досвід, ціни та кування збігаються',()=>{
  const game=load(Math.random)
  for(const lv of [1,2,10,57])assert.equal(game(`s.lv=${lv},need()`),model.need(lv))
  game('s.eq[0]={j:0,n:9,q:0};s.gold=100;forge(0)')
  assert.equal(game('s.gold'),100-model.forgeCost({n:9}))
  game('s.gold=0;s.bag=[{j:0,n:9,q:0}];sell(0)')
  assert.equal(game('s.gold'),model.sellPrice({n:9}))
})
// Справжній tick() проти рушія симулятора: кожен удар, кожна втрата здоров’я.
function duel(a,eq,keys,id){
  const game=load(createRng(id)),foes=keys.map(model.foe),pack=keys.length>1
  game(`s.a=${JSON.stringify(a)};s.eq=${JSON.stringify(eq)};s.k=5
    mobs=mobs.filter(o=>${JSON.stringify(foes.map(f=>f.name))}.includes(o.name))
    hero.x=mobs[0].x+${pack?0:46};hero.y=mobs[0].y+${pack?35:0};hero.hp=calc().hp
    roll=()=>({j:0,n:8,q:0});var log=[];var real=hit
    hit=(p,q,n,c)=>{real(p,q,n,c);log.push([p===hero?'h':'f',n,q.hp])}`)
  const trace=[]
  fight(model,model.hero({a,eq}),foes,createRng(id),{fxDraw:true,trace,maxTime:60})
  game(`for(let i=0;i<3600&&!hero.dead&&!mobs.every(m=>m.dead);i++){let dt=1/60;if(impact>0){impact-=dt;dt*=.31}tick(dt)}`)
  assert.deepEqual(plain(game('log')).slice(0,trace.length),trace,id)
  return trace.length
}
test('покадрові дуелі збігаються з tick() удар в удар',()=>{
  const rng=createRng('duels'),keys=['fang','boar','spirit','knight','guardian']
  let blows=0
  for(let i=0;i<300;i++){
    const a=Array.from({length:6},(_,j)=>Math.floor(rng()*(j?14:5)))
    const eq=Array.from({length:6},(_,j)=>rng()<.4?null:{...model.roll(rng,{lv:1+Math.floor(rng()*12),boss:i%2}),j})
    blows+=duel(a,eq,[keys[i%5]],'duel'+i)
  }
  assert.ok(blows>2000,'замало ударів: '+blows)
})
test('бій зі зграєю (Сивогрив і два вовки) збігається з tick()',()=>{
  const rng=createRng('packs');let blows=0
  for(let i=0;i<40;i++){
    const a=Array.from({length:6},()=>Math.floor(rng()*8))
    blows+=duel(a,Array(6).fill(null),['leader','wolf','wolf'],'pack'+i)
  }
  assert.ok(blows>600,'замало ударів: '+blows)
})
