'use strict'
// Покадровий бій. Порядок дій повторює loop() і tick() з dist/game.js:
// зменшення таймерів → пауза після вбивства → відновлення → удар героя → удари ворогів.
const FRAME=1/60,REWARD=.85,IMPACT=.075,SLOW=.31
const timing=f=>f.heavy?{wind:.65,interval:1.25}:{wind:.34,interval:1.05}
function advance(u,wind,interval,dt){
  if(u.cd)return false
  if(!u.wind){u.wind=wind;return false}
  u.wind=Math.max(0,u.wind-dt)
  if(u.wind)return false
  u.cd=Math.max(.04,interval-wind);return true
}
// fxDraw=true витрачає зайве випадкове число на кожен удар, як підпис шкоди в грі (потрібно для паритету).
function fight(model,stats,foes,rng,{maxTime=600,hp=stats.hp,fxDraw=false,frame=FRAME,trace=null}={}){
  const h={hp,cd:0,wind:0},list=foes.map(f=>({f,hp:f.hp,cd:0,wind:0,pause:0,t:timing(f)}))
  let game=0,real=0,impact=0,dealt=0,received=0,hits=0,healed=0,pool=0
  const heroWind=stats.wind??Math.min(.22,.35/stats.rate),heroInterval=1/stats.rate,regen=model.combatRegen(stats)
  const leechCap=stats.leechCap??Infinity
  while(real<maxTime){
    let dt=frame
    real+=frame
    if(impact>0){impact-=frame;dt*=SLOW}
    game+=dt
    h.cd=Math.max(0,h.cd-dt)
    // Як у грі, пауза завершується посеред обходу: таймери наступних ворогів цього кадру не зменшуються.
    let halted=false
    for(const u of list){
      u.cd=Math.max(0,u.cd-dt)
      if(u.pause>0){halted=true;u.pause-=dt;if(u.pause<=0)break}
    }
    if(halted)continue
    const target=list.find(u=>u.hp>0)
    if(!target)break
    h.hp=Math.min(stats.hp,h.hp+dt*regen)
    pool=Math.min(leechCap,pool+leechCap*dt)
    if(advance(h,heroWind,heroInterval,dt)&&!(target.f.dodge&&rng()*100<target.f.dodge)){
      const crit=rng()*100<stats.crit,n=model.strike(stats,target.f,crit)
      target.hp=Math.max(0,target.hp-n);dealt+=n;hits++;impact=IMPACT
      if(fxDraw)rng()
      trace?.push(['h',n,target.hp])
      let gain=model.leech(stats,n)
      if(leechCap<Infinity){gain=Math.min(gain,pool);pool-=gain}
      const before=h.hp;h.hp=Math.min(stats.hp,h.hp+gain);healed+=h.hp-before
      if(!target.hp)target.pause=REWARD
    }
    if(target.hp>0)for(const u of list)if(u.hp>0&&advance(u,u.t.wind,u.t.interval,dt)){
      const rage=u.f.rage?1+u.f.rage.rate*Math.max(0,game-u.f.rage.after):1
      if(model.dodge&&rng()*100<model.dodge(stats,u.f))continue
      const n=Math.round(model.taken(stats,u.f,rng()*100<stats.block)*rage)
      h.hp=Math.max(0,h.hp-n);received+=n;impact=IMPACT
      if(fxDraw)rng()
      trace?.push(['f',n,h.hp])
      if(!h.hp)return {win:false,timeout:false,game,real,dealt,received,hits,healed,hp:0}
    }
  }
  const win=list.every(u=>u.hp<=0)
  return {win,timeout:!win,game,real,dealt,received,hits,healed,hp:h.hp}
}
// Середні величини за формулами, без випадковості.
function expected(model,s,foe){
  const c=s.crit/100,a=model.strike(s,foe,false),b=model.strike(s,foe,true)
  const land=1-(foe.dodge||0)/100 // ухилення ворога, лише в моделі локацій
  const mean=(a*(1-c)+b*c)*land,second=(a*a*(1-c)+b*b*c)*land
  const wind=Math.min(.22,.35/s.rate),period=wind+Math.max(.04,1/s.rate-wind)
  const bl=s.block/100,t=timing(foe)
  // Ухилення є лише в моделях, що оголосили dodge(); поточна гра і P1 його не мають.
  const inRate=(1-(model.dodge?model.dodge(s,foe):0)/100)*(model.taken(s,foe,false)*(1-bl)+model.taken(s,foe,true)*bl)/t.interval
  const dps=mean/period
  // Теорія відновлення: очікуване число ударів до нуля з урахуванням перебору шкоди.
  const blows=Math.max(1,foe.hp/mean+second/(2*mean*mean))
  const sustain=model.combatRegen(s)+Math.min(s.leechCap??Infinity,model.leech(s,mean)/period)
  // Після кожного удару гра на 0,075 с сповільнюється до 31 %.
  const freeze=(1/period+1/t.interval)*IMPACT*(1-SLOW)
  // Лють: після rage.after секунд шкода ворога лінійно зростає. У поточній грі її немає.
  const ttk=blows*period,extra=foe.rage?inRate*foe.rage.rate/2*Math.max(0,ttk-foe.rage.after)**2:0
  return {hit:mean,period,dps,ttk,extra,inRate,sustain,ehp:s.hp*(foe.atk/t.interval)/Math.max(1e-9,inRate),
    realTtk:blows*period*(1+freeze),loss:Math.max(0,inRate-sustain)*ttk+extra}
}
// Дуельний індекс: найбільший множник здоров’я і шкоди ворога, за якого герой ще перемагає в середньому.
function duelIndex(model,s,foe){
  const wins=k=>{
    const e=expected(model,s,{...foe,hp:foe.hp*k,atk:foe.atk*k})
    return e.loss<s.hp
  }
  let lo=0,hi=1
  while(wins(hi)&&hi<1e9){lo=hi;hi*=2}
  for(let i=0;i<50;i++){const mid=(lo+hi)/2;if(wins(mid))lo=mid;else hi=mid}
  return lo
}
module.exports={fight,expected,duelIndex,timing,FRAME}
