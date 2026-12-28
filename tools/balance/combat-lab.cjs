'use strict'
// Бій із рухом: одиночний ворог, зграя, бос; стояння, відступ, «танець» на межі дальності.
// Відстані одновимірні. Правила зближення взято з tick() і patrol() у dist/game.js та dist/camp.js.
const T=require('./attack-timer.cjs'),{legacyAdvance}=require('./timing-lab.cjs'),{timing}=require('./combat.cjs')
const RANGE=70,STOP=49,PACK_STOP=51,ALERT=155,LOSE=260,CHASE=89,HOME=65,REWARD=.85,FRAME=1/60
const OPTIONS={mode:'stable',behavior:'stand',limit:180,lost:'cancel',frame:FRAME,clamp:true,slow:true,
  retreatAt:.35,returnAt:.9,margin:.12,jitter:0,start:120,hp:null,chase:false}
// behavior: stand — стоїть до кінця; retreat — відходить за HP < 35 %, лікується до 90 % і вертається;
// dance — виходить із радіуса перед самим ударом і одразу вертається.
// chase: одиночний ворог переслідує героя за правилами зграї (гіпотеза, у грі він стоїть).
// lost: cancel — вихід із радіуса скасовує замах (як у грі); commit — ворог завершує замах, удар мимо.
function fight(model,stats,foes,rng,options={}){
  const o={...OPTIONS,...options},stable=o.mode==='stable',clock={impact:0}
  const make=()=>stable?T.create():{cd:0,wind:0}
  const h={x:o.start,v:0,hp:o.hp??stats.hp,t:make()}
  const list=foes.map(f=>({f,hp:f.hp,x:0,t:make(),w:timing(f),slack:0}))
  const pack=foes.length>1||o.chase,ht=T.heroTiming(stats.rate),cap=stats.leechCap??Infinity,regen=model.combatRegen(stats)
  let real=0,game=0,fightTime=0,pause=0,pool=0,alert=false,away=false
  const r={win:false,death:false,stalemate:false,dealt:0,received:0,hits:0,taken:0,regen:0,leech:0,foeHeal:0,exits:0,minHp:1}
  const winding=u=>stable?u.t.phase==='wind':u.t.wind>0
  const left=u=>stable?u.t.left:u.t.wind
  const idle=(u,dt)=>{if(stable)T.rest(u.t,dt);else{u.t.cd=Math.max(0,u.t.cd-dt);u.t.wind=0}}
  const cool=(u,dt)=>{if(stable){if(u.t.phase==='recover')T.rest(u.t,dt)}else u.t.cd=Math.max(0,u.t.cd-dt)}
  const step=(u,w,dt)=>stable?T.advance(u.t,w,dt):legacyAdvance(u.t,w,dt)
  const done=k=>{r[k]=true;r.time=game;r.real=real;r.fightTime=fightTime;r.hp=h.hp;return r}
  while(game<o.limit){
    real+=o.frame
    const dt=T.gameTime(clock,o.frame,{clamp:o.clamp,slow:o.slow,exact:stable})
    game+=dt
    if(pause>0){ // пауза після вбивства і вибір здобичі: рух стоїть, відновлення удару триває
      pause-=dt;for(const u of [h,...list])cool(u,dt)
      if(pause<=0&&stable)for(const u of list)T.resume(u.t)
      continue
    }
    const alive=list.filter(u=>u.hp>0)
    if(!alive.length)return done('win')
    if(pack){
      const near=Math.min(...alive.map(u=>Math.abs(h.x-u.x)))
      if(near<ALERT)alert=true;else if(near>LOSE)alert=false
      for(const u of alive){
        const goal=alert?h.x-Math.sign(h.x-u.x||1)*PACK_STOP:0,d=goal-u.x
        if(!alert||Math.abs(h.x-u.x)>PACK_STOP)u.x+=Math.sign(d)*Math.min(Math.abs(d),dt*(alert?CHASE:HOME))
        if(!alert)u.hp=Math.min(u.f.hp,u.hp+dt*5)
      }
    }
    // Рішення героя.
    const front=Math.max(...alive.map(u=>u.x)),gap=h.x-front
    let want=0
    if(o.behavior==='retreat'){
      if(!away&&h.hp<o.retreatAt*stats.hp){away=true;r.exits++}
      if(away&&h.hp>=o.returnAt*stats.hp)away=false
    }else if(o.behavior==='dance'){
      const threat=Math.min(Infinity,...alive.filter(u=>winding(u)&&Math.abs(h.x-u.x)<RANGE).map(u=>left(u)-u.slack))
      if(!away&&threat<o.margin){away=true;r.exits++}
      else if(away&&gap>=RANGE)away=false
    }
    const stand=o.behavior==='dance'?RANGE-4:STOP
    if(away)want=1;else if(gap>stand)want=-1
    h.v+=(want*stats.speed-h.v)*(1-Math.exp(-dt*(want?19:35)))
    h.x+=h.v*dt
    if(h.x-front<32)h.x=front+32
    const near=alive.filter(u=>Math.abs(h.x-u.x)<RANGE),target=near[0]
    const before=h.hp
    h.hp=Math.min(stats.hp,h.hp+dt*(target?regen:stats.regen));if(target)r.regen+=h.hp-before
    for(const u of alive)if(!near.includes(u)){
      if(o.lost==='commit'&&winding(u))step(u,u.w,dt) // удар у порожнечу
      else idle(u,dt)
    }
    if(!target){
      idle(h,dt)
      for(const u of alive){const b=u.hp;u.hp=Math.min(u.f.hp,u.hp+dt*u.f.hp*.08);r.foeHeal+=u.hp-b}
      if(alive.every(u=>u.hp>=u.f.hp))fightTime=0
      continue
    }
    fightTime+=dt;pool=Math.min(cap,pool+cap*dt)
    // Удари кадру впорядковано за моментом; за рівності першим б’є герой, як у грі.
    const events=[],own=step(h,ht,dt)
    if(own>=0)events.push([own,-1,null])
    for(const [i,u] of near.entries()){
      const was=winding(u),at=step(u,u.w,dt)
      if(!was&&winding(u))u.slack=o.jitter?o.jitter*Math.sqrt(-2*Math.log(1-rng()))*Math.cos(2*Math.PI*rng()):0
      if(at>=0)events.push([at,i,u])
    }
    events.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    for(const [,,u] of events){
      if(!u){
        const crit=rng()*100<stats.crit,n=model.strike(stats,target.f,crit)
        target.hp=Math.max(0,target.hp-n);r.dealt+=n;r.hits++;clock.impact=T.IMPACT
        let g=model.leech(stats,n);if(cap<Infinity){g=Math.min(g,pool);pool-=g}
        const b=h.hp;h.hp=Math.min(stats.hp,h.hp+g);r.leech+=h.hp-b
        if(!target.hp){pause=REWARD;break}
      }else{
        const rage=u.f.rage?1+u.f.rage.rate*Math.max(0,fightTime-u.f.rage.after):1
        const n=Math.round(model.taken(stats,u.f,rng()*100<stats.block)*rage)
        h.hp=Math.max(0,h.hp-n);r.received+=n;r.taken++;clock.impact=T.IMPACT
        r.minHp=Math.min(r.minHp,h.hp/stats.hp)
        if(!h.hp)return done('death')
      }
    }
  }
  return done('stalemate')
}
module.exports={fight,OPTIONS,RANGE}
