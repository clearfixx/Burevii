'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const T=require('../../tools/balance/attack-timer.cjs'),L=require('../../tools/balance/timing-lab.cjs')
const {createRng}=require('../../tools/balance/rng.cjs'),{load}=require('./harness.cjs')
const HZ=[30,60,90,120],near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`)
const ENEMY=L.ENEMY

test('прототип: розбіжність з ідеалом не більша за 1 удар за хвилину на будь-яких кадрах',()=>{
  for(const s of L.subjects())for(const pattern of Object.keys(L.PATTERNS))for(let seed=0;seed<(pattern==='Нерівні'?20:1);seed++)
    for(const slow of [false,true]){
      const n=L.strikes({mode:'stable',timing:s.timing,pattern,slow,seed:String(seed)}).hits
      assert.ok(Math.abs(n-L.ideal(s.timing,60))<=1,`${s.name} ${pattern}: ${n}`)
    }
})
test('прототип: похибка не накопичується за годину бою',()=>{
  const timing=T.heroTiming(2.23)
  for(const pattern of Object.keys(L.PATTERNS))
    assert.ok(Math.abs(L.strikes({mode:'stable',timing,pattern,seconds:3600}).hits-L.ideal(timing,3600))<=1)
})
test('прототип: інтервал між ударами не коротший за номінал',()=>{
  for(const s of L.subjects())for(const pattern of Object.keys(L.PATTERNS)){
    const r=L.strikes({mode:'stable',timing:s.timing,pattern});near(r.minGap,s.timing.interval,1e-5);near(r.maxGap,s.timing.interval,1e-5)
  }
})
// Стенд «tick» має бути саме тією грою, з якою ми порівнюємо.
test('модель чинного таймера збігається зі справжнім tick() на 30/60/90/120 Гц і нерівних кадрах',()=>{
  const patterns=[...HZ.map(h=>[h,()=>1/h]),['нерівні',L.PATTERNS['Нерівні']('parity')]]
  for(const d of [0,8,40])for(const [name,next] of patterns){
    const frames=Array.from({length:3000},next),game=load(()=>.99)
    game(`s.a=[0,0,${d},0,0,0];s.k=5;mobs=mobs.filter(o=>o.name==='Іклан');mobs[0].hp=mobs[0].max=1e9;mobs[0].atk=0
      hero.x=mobs[0].x+46;hero.y=mobs[0].y;hero.hp=1e9;var own=0,foe=0,real=hit;hit=(p,q,n,c)=>{p===hero?own++:foe++;real(p,q,n,c);hero.hp=1e9}`)
    const run=game('(list)=>{for(let real of list){let dt=Math.min(.05,real);if(impact>0){impact-=dt;dt*=.31}tick(dt)}}')
    run(frames)
    // Той самий цикл, але на стенді: обидва таймери та спільне сповільнення.
    const clock={impact:0},h={},e={},ht=T.heroTiming(1.15+d*.05);let own=0,foe=0
    for(const real of frames){
      const dt=T.gameTime(clock,real)
      if(L.legacyAdvance(h,ht,dt)>=0){own++;clock.impact=T.IMPACT}
      if(L.legacyAdvance(e,ENEMY,dt)>=0){foe++;clock.impact=T.IMPACT}
    }
    assert.deepEqual([game('own'),game('foe')],[own,foe],`${name}, Вправність ${d}`)
  }
})
test('один виклик дає щонайбільше один удар, борг часу не стає чергою',()=>{
  const u=T.create();let hits=0
  if(T.advance(u,{wind:.14,interval:.4},10)>=0)hits++
  assert.equal(hits,1)
  const later=[];for(let i=0;i<60;i++)if(T.advance(u,{wind:.14,interval:.4},1/60)>=0)later.push(i)
  assert.ok(later.length<=3,'після ривка: '+later)
})
test('пауза: кадри без виклику нічого не змінюють, замах видно, подвійного удару немає',()=>{
  const dt=1/60
  for(const stop of [.05,.2,.33]){
    const u=T.create();let t=0;while(t<stop){assert.equal(T.advance(u,ENEMY,dt),-1);t+=dt}
    assert.equal(u.phase,'wind');T.resume(u)
    let visible=0,hits=0
    while(!hits){visible+=dt;if(T.advance(u,ENEMY,dt)>=0)hits++}
    assert.ok(visible>=T.MIN_VISIBLE-1e-9,'видно '+visible)
    let gap=0;while(true){gap+=dt;if(T.advance(u,ENEMY,dt)>=0)break}
    assert.ok(gap>=ENEMY.interval-dt-1e-9,'другий удар через '+gap)
  }
})
test('багаторазова пауза не відкладає удар безкінечно',()=>{
  const u=T.create();let t=0
  while(T.advance(u,ENEMY,1/60)<0){t+=1/60;T.resume(u);assert.ok(t<ENEMY.wind+T.MIN_VISIBLE+.05)}
})
test('втрата цілі скасовує замах; повторне зближення починає його від початку',()=>{
  const u=T.create();for(let i=0;i<18;i++)T.advance(u,ENEMY,1/60)
  assert.equal(u.phase,'wind');T.rest(u,1/60);assert.equal(u.phase,'idle')
  for(let i=0;i<600;i++)T.rest(u,1/60) // 10 с очікування не накопичують удар
  let wait=0;while(T.advance(u,ENEMY,1/60)<0)wait+=1/60
  assert.ok(wait>=ENEMY.wind-1/60-1e-9)
})
test('вихід і повернення не скорочують відновлення після удару',()=>{
  for(const away of [.1,.4,.7,2]){
    const u=T.create();while(T.advance(u,ENEMY,1/60)<0);
    let t=0;for(;t<away;t+=1/60)T.rest(u,1/60)
    while(T.advance(u,ENEMY,1/60)<0)t+=1/60
    assert.ok(t>=ENEMY.interval-2/60-1e-9,`${away}: ${t}`)
  }
})
test('смерть: reset прибирає замах і відновлення',()=>{
  const u=T.create();T.advance(u,ENEMY,.1);T.reset(u);assert.deepEqual(u,{phase:'idle',left:0,resumed:false})
})
test('сповільнення прототипу триває рівно 0,075 с реального часу за будь-яких кадрів',()=>{
  for(const hz of HZ){
    const c={impact:T.IMPACT};let game=0,n=0;for(;n<hz;n++)game+=T.gameTime(c,1/hz,{exact:true})
    near(1-game,T.IMPACT*(1-T.SLOW),1e-9)
  }
})
test('стеля 2,53/с: інтервал коротший за анімацію 0,4 с, 2,5/с — ні',()=>{
  assert.ok(T.heroTiming(2.53).interval<.4);assert.ok(T.heroTiming(2.5).interval>=.4)
})
