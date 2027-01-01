// CORE-02. Strike timers and leashed pursuit. No save data, no combat numbers.
const pursuit=Object.freeze({
 range:70,     // strike radius, unchanged
 stop:51,      // distance an enemy keeps to the hero
 leash:140,    // how far an enemy follows from the spot where the fight broke off
 tether:420,   // never farther than this from home
 speed:89,back:65,stroll:34,notice:155,
 camp:-10,     // enemies never enter the camp
 stall:1.2,    // seconds of a chase that gets nowhere before it is given up
 windup:.2,    // shortest visible windup after a pause
 vigil:300     // the fallen do not rise while the hero stays this close to their ground (docs/RESPAWN_POLICY.md)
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
// Within reach means within sight: no blow lands through a cave wall, a tent or the rubble. Low props do not cover anyone.
function contact(u,range=pursuit.range){
 const dx=u.x-hero.x,dy=u.y-hero.y,l=D(dx,dy)
 if(l>=range)return false
 if(world.halls&&!clearSight(hero.x,hero.y,u.x,u.y))return false
 for(const [x,y,r] of solidsIn(hero.x,hero.y,u.x,u.y)){
  if(r<34||D(x-hero.x,y-hero.y)>range+r)continue
  const t=clamp(((x-hero.x)*dx+(y-hero.y)*dy)/(l*l||1),0,1)
  if(D(hero.x+dx*t-x,hero.y+dy*t-y)<r*.7)return false
 }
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
// How far the hero is from the ground of this enemy: the place where he rises, or the nearest point he walks by himself.
function groundDistance(u){
 if(u.pack)return Math.max(0,D(hero.x-world.pack.x,hero.y-world.pack.y)-Math.max(world.pack.rx,world.pack.ry))
 const [x,y]=u.home||[u.x,u.y];let least=D(hero.x-x,hero.y-y)
 if(u.route)for(let i=0;i<u.route.length;i++){
  const [a,b]=u.route[i],[p,q]=u.route[(i+1)%u.route.length],l=(p-a)**2+(q-b)**2||1
  const t=clamp(((hero.x-a)*(p-a)+(hero.y-b)*(q-b))/l,0,1);least=Math.min(least,D(hero.x-a-(p-a)*t,hero.y-b-(q-b)*t))
 }
 return least
}
// His clock has run out, but he waits. The troll mage does not ask: chant() raises the fallen at any distance.
const keepsVigil=u=>groundDistance(u)<pursuit.vigil
const passLand=[-354,-1180,354,pursuit.camp]
function goHome(u){if(u.state!=='home'){u.state='home';u.homeTime=0}}
function pursue(span){
 const pack=ofPack(),safe=hero.y>campLine()
 const noticed=!safe&&pack.some(o=>!o.dead&&D(hero.x-o.x,hero.y-o.y)<pursuit.notice)
 // A band acts together, but never sees through walls.
 const roused=new Set(acting().filter(o=>o.band&&!o.dead&&(o.state==='fight'||D(hero.x-o.x,hero.y-o.y)<pursuit.notice&&clearSight(o.x,o.y,hero.x,hero.y))).map(o=>o.band))
 for(const band of roused)wakeBand(band)
 for(const u of acting()){
  const dt=u.lag||span // those out of sight act seldom, with a longer step (crowd.js)
  if(!u.pack)u.home??=[u.x,u.y]
  if(u.dead){u.state='idle';u.walk=false;u.leg=0;u.stall=0;u.trail=null;continue}
  u.state??='idle'
  // Western enemies walk their own patrols (west.js); only recovery is shared.
  if(u.western){
   if(u.intent!=='chase'&&D(hero.x-u.x,hero.y-u.y)>=pursuit.range){u.hp=Math.min(u.max,u.hp+dt*u.max*.08);if(u.hp===u.max)u.fury=0}
   continue
  }
  const spot=u.pack?packSpot(pack.indexOf(u)):u.route?patrolSpot(u,dt):u.home
  const d=D(hero.x-u.x,hero.y-u.y)
  if(safe){if(u.state!=='idle')goHome(u)}
  else if(contact(u)){u.state='fight';u.anchor=[u.x,u.y]} // re-engaging restarts the leash
  else if(u.state==='fight')u.state='chase'
  else if(u.state==='idle'&&(u.pack&&noticed||roused.has(u.band))){u.state='chase';u.anchor=[u.x,u.y]}
  const engaged=u.state==='fight'||u.state==='chase'
  if(engaged&&D(u.x-spot[0],u.y-spot[1])>=pursuit.tether||
   u.state==='chase'&&D(u.x-u.anchor[0],u.y-u.anchor[1])>=pursuit.leash)goHome(u)
  // A river or a corner may stop a chase for good. Waiting behind a companion does not count.
  if(u.state==='chase'&&!u.still){
   u.stall=u.walk||u.crowded&&d<170?0:(u.stall||0)+dt
   if(u.stall>pursuit.stall)goHome(u)
  }else u.stall=0
  if(u.still){
   // He has nowhere to return from: when his guard calms down, so does he.
   if(u.state==='home'||u.state==='chase'&&!roused.has(u.band))u.state='idle'
   u.walk=false;if(engaged)u.dir=Math.sign(hero.x-u.x)||u.dir
  }
  else move(u,spot,dt)
  // Only an enemy that has let the hero go recovers.
  if((u.state==='idle'||u.state==='home')&&d>=pursuit.range){u.hp=Math.min(u.max,u.hp+dt*u.max*.08);if(u.hp===u.max)u.fury=0}
 }
 alertPack=pack.some(o=>!o.dead&&(o.state==='fight'||o.state==='chase'))
}
const girth=foe=>foe.kind==='bear'?46:foe.i?43:foe.kind==='troll'?38:32
// An overlap after spawning must still allow either actor to walk away.
function blocksStep(actor,x,y,other,foe){
 const radius=girth(foe)
 const d=D(actor.x-other.x,actor.y-other.y)
 return d<radius&&d<D(x-other.x,y-other.y)
}
// Enemies keep a body's width from each other. Narrower than the gap to the hero, so a group still closes in.
const spacing=(a,b)=>girth(a)>32||girth(b)>32?36:29
function neighbour(u,x0,y0){
 return bodiesNear(u.x,u.y,46).find(o=>o!==u&&!o.dead&&D(u.x-o.x,u.y-o.y)<spacing(u,o)&&D(u.x-o.x,u.y-o.y)<D(x0-o.x,y0-o.y))
}
// A step stopped by a body continues along its side, on the side the walker was already heading to.
// The other side is tried only after a while, or two bodies in a doorway would tremble forever.
// Returns false when the way is shut; the walker then stands where he was.
function glide(u,x0,y0,dx,dy,step,o,shut){
 const l=D(o.x-x0,o.y-y0)||1,nx=(o.x-x0)/l,ny=(o.y-y0)/l
 if(!(time-u.slipped<.8))u.slip=Math.sign(nx*dy-ny*dx)||1
 for(const side of [u.slip,-u.slip]){
  if(side!==u.slip&&time-u.slipped<.8)break
  u.x=x0-ny*side*step;u.y=y0+nx*side*step
  if(!shut()){if(side!==u.slip||!(time-u.slipped<.8)){u.slip=side;u.slipped=time}return true}
 }
 u.x=x0;u.y=y0
 return false
}
// A hero who gets nowhere for half a second makes the bodies ahead step aside, never through him.
function pressOut(dx,dy,dt){
 const p=hero.press
 if(!p||time-p.at>.3||D(hero.x-p.x,hero.y-p.y)>24){hero.press={x:hero.x,y:hero.y,at:time,t:0};return}
 p.at=time;p.t+=dt
 if(p.t<.5)return
 const l=D(dx,dy)||1
 for(const o of bodiesNear(hero.x,hero.y,92)){
  const x=o.x-hero.x,y=o.y-hero.y,d=D(x,y)
  if(!o.dead&&!o.still&&d<girth(o)*2&&(x*dx+y*dy)/(l*d||1)>.3)giveWay(o,dx,dy,dt)
 }
}
function giveWay(o,dx,dy,dt){
 const x0=o.x,y0=o.y,side=Math.sign(dx*(o.y-hero.y)-dy*(o.x-hero.x))||1,step=dt*70
 o.yielded=time
 for(const [x,y] of [[-dy*side,dx*side],[dx-dy*side,dy+dx*side],[dx,dy]]){
  const k=D(x,y)||1
  o.x=x0+x/k*step;o.y=y0+y/k*step
  if(!blocked(o.x,o.y)&&!neighbour(o,x0,y0)&&!blocksStep(o,x0,y0,hero,o))return
 }
 o.x=x0;o.y=y0
}
// Rising where somebody already stands: take the nearest free place instead.
function standClear(u){
 const x0=u.x,y0=u.y,free=()=>!blocked(u.x,u.y)&&D(u.x-hero.x,u.y-hero.y)>=girth(u)&&!mobs.some(o=>o!==u&&!o.dead&&D(u.x-o.x,u.y-o.y)<spacing(u,o))
 scatterBodies() // he may land far from where the index knows him
 if(free())return
 for(const l of [20,34,48,64])for(let i=0;i<12;i++){u.x=x0+l*Math.cos(i*Math.PI/6);u.y=y0+l*Math.sin(i*Math.PI/6);if(free())return}
 u.x=x0;u.y=y0
}
// The same rule for patrols of the west, which plan their own steps.
// The detour is never longer than `most`: at the edge of his land a walker is set back, and that must not feed the next step.
function keepApart(u,x0,y0,most=Infinity){
 u.crowded=!!neighbour(u,x0,y0)
 if(!u.crowded)return
 const dx=u.x-x0,dy=u.y-y0,o=neighbour(u,x0,y0)
 glide(u,x0,y0,dx,dy,Math.min(most,D(dx,dy)),o,()=>neighbour(u,x0,y0)||blocked(u.x,u.y)||blocksStep(u,x0,y0,hero,u))
}
function openWay(x0,y0,x1,y1){
 const n=Math.ceil(D(x1-x0,y1-y0)/12)
 for(let i=1;i<n;i++)if(blocked(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n))return false
 return true
}
function move(u,spot,dt){
 if(u.stun>0){u.walk=false;u.gait=0;return}
 const follow=u.state==='fight'||u.state==='chase'
 // Inside walls the way back is the way out: the last places that were certainly passable.
 if(world.halls){
  if(follow){const t=u.trail??=[],last=t.at(-1);if(!last||D(last[0]-u.x,last[1]-u.y)>36)t.push([u.x,u.y])}
  else if(u.state==='home'){
   // As soon as home lies straight ahead the detour is over: a trail point may be taken by someone else.
   if(u.trail?.length&&openWay(u.x,u.y,spot[0],spot[1]))u.trail=null
   const t=u.trail
   if(t?.length&&D(t.at(-1)[0]-u.x,t.at(-1)[1]-u.y)<9)t.pop()
   if(t?.length)spot=t.at(-1)
  }else u.trail=null
 }
 const back=u.trail?.length&&u.state==='home'
 let dx=(follow?hero.x:spot[0])-u.x,dy=(follow?hero.y:spot[1])-u.y
 if(follow){
  const d=D(dx,dy),k=Math.max(0,d-pursuit.stop)/(d||1)
  dx*=k;dy*=k
  for(const o of bodiesNear(u.x,u.y,46))if(o!==u&&!o.dead&&o.state!=='idle'){
   const x=u.x-o.x,y=u.y-o.y,l=D(x,y)
   if(l<45){dx+=x*(45-l)/(l||1);dy+=y*(45-l)/(l||1)}
  }
 }else if(u.state==='home'){
  u.homeTime+=dt
  // Way back blocked for too long: reappear at home instead of standing against a rock.
  if(u.homeTime>15&&D(dx,dy)>12){const at=u.trail?.[0]||spot;u.x=at[0];u.y=at[1];scatterBodies();u.trail=null;u.homeTime=0;u.spawn=.8;u.state='idle';u.walk=false;return}
  if(!back&&D(dx,dy)<6){u.state='idle'}
 }
 // Someone who has just been pushed aside does not close the gap at once.
 if(follow&&time-u.yielded<.45){u.walk=false;u.gait=0;return}
 const len=D(dx,dy),step=Math.min(len,dt*(follow?pursuit.speed:u.route&&u.state==='idle'?pursuit.stroll:pursuit.back))
 const x0=u.x,y0=u.y
 u.walk=len>.15&&(u.pack||u.route||u.state!=='idle')
 if(u.walk){
  u.x+=dx*step/len;u.y+=dy*step/len
  if(u.state!=='idle')keepOut(u,dx,dy,step)
  // The river and the camp hold everyone on their own side.
  if(world.halls)stayInside(u,x0,y0)
  else{
  const north=spot[1]<sectionAt(spot[0]).y,[left,top,right,bottom]=u.land||passLand
  u.x=clamp(u.x,left,right)
  const {y:water,half}=sectionAt(u.x),margin=half+2
  u.y=north?clamp(u.y,top,water-margin):clamp(u.y,water+margin,bottom)
  }
  keepApart(u,x0,y0,step*3)
  if(blocksStep(u,x0,y0,hero,u)){u.x=x0;u.y=y0}
  const travel=D(u.x-x0,(u.y-y0)/.8)
  // Legs move only when the body does.
  if(travel<step*.12){u.walk=false;u.gait=0;return}
  u.heading=Math.atan2(dx,dy/.8);u.dir=Math.sign(dx)||u.dir
  u.stride=(u.stride||mobs.indexOf(u)*2)+travel*(u.leader||u.i?.09:.125)
  u.gait=Math.min(1,step/(dt*46||1))
 }
}
// Slide around props. Never jump farther than a couple of steps out of one.
function keepOut(u,dx,dy,step){
 for(const [px,py,r] of solidsAt(u.x,u.y)){
  const x=u.x-px,y=u.y-py,l=D(x,y)
  if(l>=r)continue
  const out=Math.min(r-l,step*2)/(l||1),side=Math.sign(x*dy-y*dx)||1
  u.x+=x*out-side*y/(l||1)*step*.8
  u.y+=y*out+side*x/(l||1)*step*.8
 }
}
