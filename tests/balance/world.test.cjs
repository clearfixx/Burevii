'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {createRng}=require('../../tools/balance/rng.cjs'),w=require('../../tools/balance/world-model.cjs'),B=require('../../tools/balance/p2-builds.cjs')
const {run,markdown,typical,runPast,cell,FOES,SIMPLE}=require('../../tools/balance/world-lab.cjs'),{fight}=require('../../tools/balance/combat-lab.cjs'),{session}=require('../../tools/balance/progression.cjs')
const win=(b,foe,zone,n=150)=>cell(b,FOES[foe],zone,n,createRng(foe+zone+b.lv)).win

test('вимога: 1→2 — 50 XP або 10 простих мобів, 2→3 — 100 мобів',()=>{
  const xp=lv=>w.xpFor(w.foe('fang',w.at(0,lv)),lv)
  assert.equal(w.need(1),50);assert.equal(w.need(1)/xp(1),10);assert.equal(w.need(2)/xp(2),100)
})
test('вимога: кожен наступний рівень довший за попередній',()=>{
  for(let l=2;l<59;l++)assert.ok(w.mobs(l+1)>w.mobs(l)&&w.need(l+1)>w.need(l))
})
test('вимога: шлях 1→60 — близько 3 місяців по 2,5 год (ідеально 165–205 год, з утратами чверті часу 220–270)',()=>{
  for(const n of ['Берсерк','Страж']){
    const r=session(w,B.BUILDS[n],createRng(n),{hours:1000,areas:w.areas,until:60,marks:[]}),h=r.log.levels[60]/3600
    assert.ok(h>165&&h<205,n+' '+h)
  }
})
test('вимога: підняття межі до 100 не змінює рівні 1–59, крива неперервна',()=>{
  const now=Array.from({length:59},(_,i)=>w.mobs(i+1)),other={...w.WORLD,xp:{...w.WORLD.xp,segments:[w.WORLD.xp.segments[0],{to:100,growth:1.05}]}}
  now.forEach((n,i)=>assert.equal(n,w.mobs(i+1,other)))
  for(let l=59;l<99;l++){const k=w.mobs(l+1,other)/w.mobs(l,other);assert.ok(k>1&&k<1.06,l+': '+k)}
})
test('вимога: у переслій локації нагорода слабшає з кожним рівнем',()=>{
  for(let l=16;l<53;l++)assert.ok(w.reward(0,l)<w.reward(0,l-1))
  assert.ok(w.reward(0,60)<=.01);assert.equal(w.reward(3,60),1)
})
test('вимога: герой 1-го рівня гине у 2-й локації від одного удару будь-якого ворога',()=>{
  const s=w.hero(typical(1));for(const k of Object.keys(w.PARAMS.roles))assert.ok(w.taken(s,w.foe(k,w.at(1,1)),false)>=s.hp,k)
  for(const foe of Object.keys(FOES))assert.equal(win(typical(1),foe,1),0,foe)
})
test('вимога: герой 1-го рівня може пробігти повз ворогів, але зіткнення у 2-й локації смертельне',()=>{
  const s=w.hero(typical(1)),r=createRng('r'),go=(zone,keys,o)=>runPast(s,keys.map(k=>w.foe(k,w.at(zone,1))),o,r)
  for(const zone of [0,1]){assert.equal(go(zone,['knight'],75).hits,0);assert.equal(go(zone,['leader','wolf','wolf'],170).hits,0)}
  assert.ok(go(0,['fang'],0).alive);assert.ok(!go(1,['fang'],0).alive)
})
test('вимога: прокачаний герой 15-го рівня вільно вбиває мобів 2-ї локації, без прокачки зграю — ні',()=>{
  for(const foe of SIMPLE)assert.equal(win(typical(15),foe,1),100,foe)
  assert.equal(win(B.best('Страж',15),'Зграя',1),100)
  assert.equal(win({lv:15,a:Array(6).fill(0),eq:[]},'Зграя',1),0)
})
test('вимога: рівень ворога росте з героєм і не буває нижчим за мінімум локації',()=>{
  assert.equal(w.foe('boar',w.at(0,37)).lv,37);assert.equal(w.foe('boar',w.at(2,10)).lv,30)
  for(let l=1;l<60;l++)for(const z of [0,1,2,3]){const a=w.foe('boar',w.at(z,l)),b=w.foe('boar',w.at(z,l+1));if(l>=w.WORLD.zones[z].min)assert.ok(b.hp>=a.hp&&b.atk>a.atk,`${z} ${l}`)}
})
test('вимога: прокачка відчувається — у 1-й локації ворог свого рівня щораз слабший',()=>{
  const low=lv=>{const s=w.hero(typical(lv)),r=createRng('f'+lv);let t=0;for(let i=0;i<150;i++)t+=fight(w,s,FOES['Зграя'].map(k=>w.foe(k,w.at(0,lv))),r,{leash:140,tether:420}).minHp;return t/150}
  const v=[1,5,10,15,30,60].map(low);for(let i=1;i<v.length;i++)assert.ok(v[i]>=v[i-1]-.01,v.join())
  assert.equal(v[0],0);assert.ok(v.at(-1)>.9)
})
test('ворог свого рівня у новій локації сильніший, ніж у старій',()=>{
  for(const [l,z] of [[15,1],[30,2]]){const a=w.foe('boar',w.at(z,l)),b=w.foe('boar',w.at(z-1,l));assert.equal(a.lv,b.lv);assert.ok(a.hp>b.hp&&a.atk>b.atk)}
})
test('вимога: ухилення мають лише вороги наступних локацій',()=>{
  assert.equal(w.foe('boar',w.at(0,60)).dodge,0);for(const z of [1,2,3])assert.ok(w.foe('boar',w.at(z,60)).dodge>0)
  const s=w.hero(typical(45)),r=createRng('m');let hit=0,miss=0
  for(let i=0;i<300;i++){const x=fight(w,s,[w.foe('knight',w.at(3,45))],r);hit+=x.hits;miss+=x.missed||0}
  assert.ok(Math.abs(miss/(hit+miss)-.15)<.03)
})
test('звіт локацій відтворюється за однакового seed',()=>{
  const go=s=>markdown(run({quick:true,seed:s,only:'second'}));assert.equal(go('a'),go('a'));assert.notEqual(go('a'),go('b'))
})
