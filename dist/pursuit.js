// CORE-02. Strike timers and leashed pursuit. No save data, no combat numbers.
const pursuit=Object.freeze({
 range:70,     // strike radius, unchanged
 stop:51,      // distance an enemy keeps to the hero
 leash:140,    // how far an enemy follows from the spot where the fight broke off
 tether:420,   // never farther than this from home
 speed:89,back:65,stroll:34,notice:155,
 camp:-10,     // enemies never enter the camp
 windup:.2     // shortest visible windup after a pause
})

// The rest of a frame flows into the next phase, so the pace no longer depends on frame rate.
// At most one blow per call: a long frame never turns into a burst.
function strike(u,windup,interval,dt){
 let t=dt-(u.cd||0)
 if(t<-1e-9){u.cd-=dt;return false}
 t=Math.max(0,t);u.cd=0
 if(!u.wind){u.wind=u.duration=windup;u.resumed=false}
 if(u.wind>t+1e-9){u.wind-=t;return false}
 t=Math.max(0,t-u.wind)
 u.wind=0;u.resumed=false
 u.cd=Math.max(0,Math.max(.04,interval-windup)-t)
 return true
}
function cooldown(u,dt){u.cd=Math.max(0,(u.cd||0)-dt)}
// Without a target only the recovery runs. The windup is cancelled, nothing is saved up.
function disengage(u,dt){cooldown(u,dt);u.wind=0;u.resumed=false}
// After a menu the windup stays readable. Once per windup, or menus could stall a blow forever.
function resumeWindups(){
 for(const u of mobs)if(u.wind&&!u.resumed){u.wind=Math.max(u.wind,Math.min(pursuit.windup,u.duration));u.resumed=true}
}
function packSpot(i){
 const t=time*.49
 const p=world.pack
 return [p.x+p.rx*Math.sin(t)+[0,-52,52][i],p.y+p.ry*Math.cos(t)+[0,47,47][i]]
}
// A patrol walks from point to point and rests at each. A chase leaves the current point as the way back.
function patrolSpot(u,dt){
 u.leg??=0
 const at=()=>{const [x,y]=u.route[u.leg],[a,b]=u.offset||[0,0];return [x+a,y+b]}
 if(u.state==='idle'&&D(at()[0]-u.x,at()[1]-u.y)<6&&(u.linger=(u.linger??1.6)-dt)<=0){u.leg=(u.leg+1)%u.route.length;u.linger=1.6}
 return at()
}
function goHome(u){if(u.state!=='home'){u.state='home';u.homeTime=0}}
function pursue(dt){
 const pack=mobs.filter(o=>o.pack),safe=hero.y>campLine()
 const noticed=!safe&&pack.some(o=>!o.dead&&D(hero.x-o.x,hero.y-o.y)<pursuit.notice)
 // A band acts together, but never sees through walls.
 const roused=new Set(mobs.filter(o=>o.band&&!o.dead&&(o.state==='fight'||D(hero.x-o.x,hero.y-o.y)<pursuit.notice&&clearSight(o.x,o.y,hero.x,hero.y))).map(o=>o.band))
 for(const u of mobs){
  if(!u.pack)u.home??=[u.x,u.y]
  if(u.dead){u.state='idle';u.walk=false;u.leg=0;continue}
  u.state??='idle'
  // Western enemies walk their own patrols (west.js); only recovery is shared.
  if(u.western){
   if(u.intent!=='chase'&&D(hero.x-u.x,hero.y-u.y)>=pursuit.range){u.hp=Math.min(u.max,u.hp+dt*u.max*.08);if(u.hp===u.max)u.fury=0}
   continue
  }
  const spot=u.pack?packSpot(pack.indexOf(u)):u.route?patrolSpot(u,dt):u.home
  const d=D(hero.x-u.x,hero.y-u.y)
  if(safe){if(u.state!=='idle')goHome(u)}
  else if(d<pursuit.range){u.state='fight';u.anchor=[u.x,u.y]} // re-engaging restarts the leash
  else if(u.state==='fight')u.state='chase'
  else if(u.state==='idle'&&(u.pack&&noticed||roused.has(u.band))){u.state='chase';u.anchor=[u.x,u.y]}
  const engaged=u.state==='fight'||u.state==='chase'
  if(engaged&&D(u.x-spot[0],u.y-spot[1])>=pursuit.tether||
   u.state==='chase'&&D(u.x-u.anchor[0],u.y-u.anchor[1])>=pursuit.leash)goHome(u)
  if(u.still){u.walk=false;if(engaged)u.dir=Math.sign(hero.x-u.x)||u.dir}
  else move(u,spot,dt)
  // Only an enemy that has let the hero go recovers.
  if((u.state==='idle'||u.state==='home')&&d>=pursuit.range){u.hp=Math.min(u.max,u.hp+dt*u.max*.08);if(u.hp===u.max)u.fury=0}
 }
 alertPack=pack.some(o=>!o.dead&&(o.state==='fight'||o.state==='chase'))
}
// An overlap after spawning must still allow either actor to walk away.
function blocksStep(actor,x,y,other,foe){
 const radius=foe.kind==='bear'?46:foe.i?43:foe.kind==='troll'?38:32
 const d=D(actor.x-other.x,actor.y-other.y)
 return d<radius&&d<D(x-other.x,y-other.y)
}
function move(u,spot,dt){
 const follow=u.state==='fight'||u.state==='chase'
 let dx=(follow?hero.x:spot[0])-u.x,dy=(follow?hero.y:spot[1])-u.y
 if(follow){
  const d=D(dx,dy),k=Math.max(0,d-pursuit.stop)/(d||1)
  dx*=k;dy*=k
  for(const o of mobs)if(o!==u&&!o.dead&&o.state!=='idle'){
   const x=u.x-o.x,y=u.y-o.y,l=D(x,y)
   if(l<45){dx+=x*(45-l)/(l||1);dy+=y*(45-l)/(l||1)}
  }
 }else if(u.state==='home'){
  u.homeTime+=dt
  // Way back blocked for too long: reappear at home instead of standing against a rock.
  if(u.homeTime>15&&D(dx,dy)>12){u.x=spot[0];u.y=spot[1];u.spawn=.8;u.state='idle';u.walk=false;return}
  if(D(dx,dy)<6){u.state='idle'}
 }
 const len=D(dx,dy),step=Math.min(len,dt*(follow?pursuit.speed:u.route&&u.state==='idle'?pursuit.stroll:pursuit.back))
 const x0=u.x,y0=u.y
 u.walk=len>.15&&(u.pack||u.route||u.state!=='idle')
 if(u.walk){
  u.x+=dx*step/len;u.y+=dy*step/len
  if(u.state!=='idle')keepOut(u,dx,dy,step)
  // The river and the camp hold everyone on their own side.
  if(world.halls)stayInside(u,x0,y0)
  else{
  const water=world.river.y,north=spot[1]<water
  u.x=clamp(u.x,-354,354)
  u.y=north?clamp(u.y,-1180,water-river.bank):clamp(u.y,water+river.bank,pursuit.camp)
  }
  if(blocksStep(u,x0,y0,hero,u)){u.x=x0;u.y=y0;u.walk=false;u.gait=0;return}
  const travel=D(u.x-x0,(u.y-y0)/.8)
  u.heading=Math.atan2(dx,dy/.8);u.dir=Math.sign(dx)||u.dir
  u.stride=(u.stride||mobs.indexOf(u)*2)+travel*(u.leader||u.i?.09:.125)
  u.gait=Math.min(1,step/(dt*46||1))
 }
}
// Slide around props. Never jump farther than a couple of steps out of one.
function keepOut(u,dx,dy,step){
 for(const [px,py,r] of solids){
  const x=u.x-px,y=u.y-py,l=D(x,y)
  if(l>=r)continue
  const out=Math.min(r-l,step*2)/(l||1),side=Math.sign(x*dy-y*dx)||1
  u.x+=x*out-side*y/(l||1)*step*.8
  u.y+=y*out+side*x/(l||1)*step*.8
 }
}
