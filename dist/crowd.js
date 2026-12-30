// CORE-07.3. How often each enemy is thought about. Nearby ones and those on their way home on every tick,
// walkers out of sight ten times a second, the calm ones far away not at all. No drawing, no combat numbers, nothing to save.
// Time is never lost: whoever was skipped gets the whole pause at once for his timers, wounds and grave.
// Places are never made up for: a patrol goes on from the spot where it was left, so nobody jumps.
const pace=Object.freeze({
 few:64,       // up to this many the whole world is always awake, exactly as before
 near:560,     // full care, or farther if the screen shows more
 edge:160,     // beyond the edge of the screen
 belt:480,     // the next ring, where only those who are up to something act
 rest:.1,      // seconds between two steps of the ring
 step:.15,     // the longest step anybody makes there
 review:.25,   // seconds between two looks at the whole world
 jump:64       // a hero who has moved farther than this is looked at anew at once
})
const crowd={list:null,size:-1,at:-1,seen:-1,x:0,y:0,
 awake:[],     // near and ring together, in the order of mobs
 near:[],      // those who act on this tick
 due:[],       // those whose timers run on this tick: the same and, at a review, the sleepers
 pack:[],raisers:[],bands:new Map(),served:0,reviews:0}
const crowded=()=>mobs.length>pace.few
const counted=()=>crowd.at===time&&crowd.list===mobs&&crowd.size===mobs.length
// Whoever acts now. Called outside a tick, everybody does.
const acting=()=>counted()?crowd.near:mobs
const timed=()=>counted()?crowd.due:mobs
const ofPack=()=>counted()&&crowded()?crowd.pack:mobs.filter(o=>o.pack)
const ofBand=band=>counted()&&crowded()?crowd.bands.get(band)||[]:mobs.filter(o=>o.band===band)
// Nothing to do but stand: no chase, no way home, no blow in the air.
const atRest=u=>!u.wind&&!(u.swing>0)&&(u.western?!u.intent||u.intent==='rest'&&!u.waypoint:!u.state||u.state==='idle')
const strolls=u=>!u.western&&!!u.route
function lieDown(u){
 u.tier=2;u.walk=false;u.gait=0
 if(u.dead){u.leg=0;u.stall=0;u.trail=null;if(!u.western)u.state='idle'}
}
function rally(dt){
 if(!crowded()){
  if(crowd.list!==mobs||crowd.size!==mobs.length)for(const u of mobs){u.clockLag=u.lag=u.tier=0;u.at=undefined}
  crowd.list=mobs;crowd.size=mobs.length;crowd.at=time;crowd.near=crowd.due=mobs;crowd.served=0
  return
 }
 const fresh=crowd.list!==mobs||crowd.size!==mobs.length
 // Another place: the time spent elsewhere has been settled by whoever swapped the lists.
 if(crowd.list!==mobs)for(const u of mobs)u.at=time-dt
 const review=fresh||time-crowd.seen>=pace.review||time<crowd.seen||D(hero.x-crowd.x,hero.y-crowd.y)>pace.jump
 crowd.list=mobs;crowd.size=mobs.length;crowd.at=time;crowd.served=0
 if(review)reviewAll(dt,fresh)
 const near=crowd.near=[]
 for(let i=0;i<crowd.awake.length;i++){
  const u=crowd.awake[i],gap=time-u.at
  if(!u.tier)u.lag=0
  // A little early for every third one, so that the ring never acts all at once.
  else if(gap>=pace.rest||gap>=pace.rest/2&&(i+crowd.reviews)%3===0)u.lag=Math.min(pace.step,gap)
  else continue
  // Catch clocks up on promotion, without taking a long movement step.
  u.clockLag=gap>dt+1e-9?gap:0
  u.at=time;near.push(u)
 }
 if(!review){crowd.due=near;return}
 // Sleepers: the pause goes into the timers in tick(), the wounds close here.
 crowd.due=near.slice()
 for(const u of mobs)if(u.tier===2){
  u.clockLag=u.lag=time-u.at;u.at=time
  crowd.due.push(u);crowd.served++
  if(!u.dead&&u.hp<u.max){u.hp=Math.min(u.max,u.hp+u.lag*u.max*.08);if(u.hp===u.max)u.fury=0}
 }
}
function reviewAll(dt,fresh){
 crowd.seen=time;crowd.x=hero.x;crowd.y=hero.y;crowd.reviews++
 if(fresh){
  crowd.pack=mobs.filter(u=>u.pack);crowd.raisers=mobs.filter(u=>u.raiser);crowd.bands=new Map()
  for(const u of mobs)if(u.band){if(!crowd.bands.has(u.band))crowd.bands.set(u.band,[]);crowd.bands.get(u.band).push(u)}
 }
 const near=Math.max(pace.near,D(W,H)/2/Z+pace.edge),belt=near+pace.belt
 crowd.awake=[]
 for(const u of mobs){
  u.at??=time-dt
  if(!u.pack)u.home??=[u.x,u.y]
  const d=D(u.x-hero.x,u.y-hero.y),was=u.tier
  // The way home among the trees needs short steps, or he sticks at one of them.
  const busy=!u.western&&!u.dead&&!atRest(u)
  u.tier=d<near||u.reward>0||u.alarm>time||busy?0:u.dead?2:!atRest(u)||u.pack||u.raiser||d<belt&&strolls(u)?1:2
  if(u.tier<2)crowd.awake.push(u)
  else if(was!==2)lieDown(u)
 }
}
// A roused band acts together, however far its members stand.
function wakeBand(band){
 if(!crowded()||!counted())return
 let any=false
 for(const u of ofBand(band)){if(u.tier)any=true;u.alarm=time+1}
 if(any)crowd.seen=-1
}
