'use strict'
// Порівняння чинного tick() із прототипом таймерів. Окремо: дискретизація, обмеження dt, сповільнення.
const T=require('./attack-timer.cjs'),{createRng}=require('./rng.cjs')
const RATES=[1.15,1.6,2,2.23,2.5,2.53]
const PATTERNS={
  '30 Гц':()=>()=>1/30,'60 Гц':()=>()=>1/60,'90 Гц':()=>()=>1/90,'120 Гц':()=>()=>1/120,
  // 85 % рівних кадрів, решта — просідання 25–45 мс і рідкі ривки 100–250 мс.
  'Нерівні':seed=>{const r=createRng('frames'+seed);return ()=>{const x=r();return x<.85?1/60+(r()-.5)*.004:x<.98?.025+r()*.02:.1+r()*.15}}
}
// Чинна логіка: таймери обрізаються до нуля в кінці кожної фази (strike() у dist/game.js).
function legacyAdvance(u,{wind,interval},dt){
  u.cd=Math.max(0,(u.cd||0)-dt)
  if(u.cd)return -1
  if(!u.wind){u.wind=wind;return -1}
  u.wind=Math.max(0,u.wind-dt)
  if(u.wind)return -1
  u.cd=Math.max(.04,interval-wind);return dt
}
// Безперервні удари. until: 'game' або 'real' — за яким часом зупиняти відлік.
function strikes({mode,timing,pattern,seconds=60,until='game',clamp=true,slow=true,exact=mode==='stable',seed='0'}){
  const next=PATTERNS[pattern](seed),clock={impact:0},u=mode==='stable'?T.create():{}
  let real=0,game=0,hits=0,last=null,minGap=Infinity,maxGap=0
  while((until==='game'?game:real)<seconds-1e-9){
    let frame=next()
    if(until==='real')frame=Math.min(frame,seconds-real)
    let dt=T.gameTime(clock,frame,{clamp,slow,exact})
    if(until==='game')dt=Math.min(dt,seconds-game)
    const at=mode==='stable'?T.advance(u,timing,dt):legacyAdvance(u,timing,dt)
    if(at>=0){
      hits++;const now=game+at
      if(last!==null){minGap=Math.min(minGap,now-last);maxGap=Math.max(maxGap,now-last)}
      last=now;if(slow)clock.impact=T.IMPACT
    }
    real+=frame;game+=dt
  }
  return {hits,real,game,minGap,maxGap}
}
// Стільки ударів вміщається в інтервал за неперервного часу: перший — після замаху.
const ideal=({wind,interval},seconds)=>Math.floor((seconds-wind)/interval+1e-9)+1
const ENEMY={wind:.34,interval:1.05},BOSS={wind:.65,interval:1.25}
function subjects(){
  return [...RATES.map(r=>({name:'Герой '+String(r).replace('.',',')+'/с',timing:T.heroTiming(r)})),
    {name:'Ворог 1,05 с',timing:ENEMY},{name:'Бос 1,25 с',timing:BOSS}]
}
function table({seconds=60}={}){
  const rows=[]
  for(const s of subjects()){
    const row={name:s.name,ideal:ideal(s.timing,seconds),legacy:{},stable:{}}
    for(const p of Object.keys(PATTERNS))for(const mode of ['legacy','stable'])
      row[mode][p]=strikes({mode,timing:s.timing,pattern:p,seconds}).hits
    rows.push(row)
  }
  return rows
}
// Удари за хвилину РЕАЛЬНОГО часу з почерговим вмиканням причин втрат.
function decomposition(rate=2.23,seconds=60){
  const timing=T.heroTiming(rate),rows=[],n=o=>strikes({timing,seconds,until:'real',...o}).hits
  for(const pattern of Object.keys(PATTERNS)){
    const base=ideal(timing,seconds),o={mode:'legacy',pattern}
    const raw=n({...o,clamp:false,slow:false}),clamp=n({...o,clamp:true,slow:false}),all=n({...o,clamp:true,slow:true})
    const p={mode:'stable',pattern}
    rows.push({pattern,ideal:base,legacy:{quantized:raw-base,clamp:clamp-raw,slow:all-clamp,total:all},
      stable:(()=>{const a=n({...p,clamp:false,slow:false}),b=n({...p,clamp:true,slow:false}),c=n({...p,clamp:true,slow:true})
        return {quantized:a-base,clamp:b-a,slow:c-b,total:c}})()})
  }
  return rows
}
// Анімація: 0,4 с добігання після контакту. Скільки її лишається до наступного замаху і контакту.
function animation(){
  return RATES.map(rate=>{
    const {wind,interval}=T.heroTiming(rate),smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
    const residual=t=>t>=.4?0:1-smooth((t/.4-.09)/.91)
    return {rate,interval,wind,tailAtWind:residual(interval-wind),tailAtContact:residual(interval),cutMs:Math.max(0,.4-interval)*1000}
  })
}
module.exports={strikes,ideal,table,decomposition,animation,subjects,legacyAdvance,PATTERNS,RATES,ENEMY,BOSS}
if(require.main===module){console.log(JSON.stringify({table:table(),decomposition:decomposition(),animation:animation()},null,1))}
