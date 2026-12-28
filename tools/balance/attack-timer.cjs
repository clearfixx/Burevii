'use strict'
// Прототип таймерів удару (CORE-01A). У гру не інтегровано.
// Стан: idle → wind (видимий замах) → удар → recover → wind → …
// Залишок кадру переходить у наступну фазу, тому темп не залежить від частоти кадрів.
const MIN_VISIBLE=.2 // найкоротший замах, який гравець бачить після повернення з паузи
const EPS=1e-9
const create=()=>({phase:'idle',left:0,resumed:false})
function reset(u){u.phase='idle';u.left=0;u.resumed=false}
// Замах героя не може бути довшим за інтервал; у грі це min(0,22; 0,35/темп).
const heroTiming=rate=>({wind:Math.min(.22,.35/rate),interval:1/rate})
// Просуває таймер на dt. Повертає зміщення удару від початку кадру або -1.
// За один виклик — щонайбільше один удар: борг часу не перетворюється на чергу ударів.
function advance(u,timing,dt){
  let t=0,hit=-1
  while(true){
    if(u.phase==='idle'){u.phase='wind';u.left=timing.wind;u.resumed=false}
    if(u.left>dt-t+EPS){u.left-=dt-t;return hit}
    if(u.phase==='wind'){
      if(hit>=0){u.left=Math.max(EPS*2,u.left-(dt-t));return hit}
      t+=u.left;hit=Math.min(dt,t);u.phase='recover';u.left=Math.max(0,timing.interval-timing.wind)
    }else{t+=u.left;u.phase='idle';u.left=0}
    if(dt-t<=EPS&&u.phase!=='idle')return hit
  }
}
// Без цілі триває лише відновлення. Замах скасовується, час «про запас» не накопичується.
function rest(u,dt){
  if(u.phase==='wind'){reset(u);return}
  if(u.phase==='recover'&&(u.left-=dt)<=EPS)reset(u)
}
// Після паузи замах лишається видимим щонайменше MIN_VISIBLE.
// Подовження одне на замах, інакше меню дозволяло б відкладати удар безкінечно.
function resume(u){
  if(u.phase!=='wind'||u.resumed)return
  u.left=Math.max(u.left,MIN_VISIBLE);u.resumed=true
}
const progress=(u,timing)=>u.phase==='wind'?1-Math.min(1,u.left/timing.wind):0

// Ігровий час кадру. exact=false — як loop() у грі: сповільнюється весь кадр, поки impact>0.
// exact=true — сповільнюється рівно impact секунд реального часу.
const IMPACT=.075,SLOW=.31,CLAMP=.05
function gameTime(clock,real,{clamp=true,slow=true,exact=false}={}){
  let dt=clamp?Math.min(CLAMP,real):real
  if(!slow||clock.impact<=0)return dt
  if(!exact){clock.impact-=dt;return dt*SLOW}
  const part=Math.min(dt,clock.impact);clock.impact-=part
  return part*SLOW+dt-part
}
module.exports={create,reset,advance,rest,resume,progress,heroTiming,gameTime,MIN_VISIBLE,IMPACT,SLOW,CLAMP}
