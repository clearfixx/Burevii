// CORE-09.1. How far must the hero leave before the fallen rise? The old game and three radii, idle and on the road.
// node tools/audit/vigil.cjs [--hours 8] [--seeds 5]     → docs/data/respawn-vigil.json
const {arg,write,spread,BUILDS}=require('./common.cjs'),{world,trip,summary}=require('./expeditions.cjs')
const hours=+arg('hours',8),seeds=+arg('seeds',5),RADII=[0,200,250,300],LINE='vigil:300'
const version=r=>t=>{if(!t.includes(LINE))throw Error('pursuit.js: no '+LINE);return t.replace(LINE,'vigil:'+r)}
const IDLE=`var idle=(x,y,lv,gear,hours,prepare)=>{begin(heroOf(lv,gear,${JSON.stringify(BUILDS['врівноважений'])}),0);prepare?.();hero.x=x;hero.y=y;hero.hp=calc().hp;crowd.seen=-1
 let t=0,first=null;while(t<hours*3600&&!hero.dead){tick(1/30);t+=1/30;if(t<600)first=fallen.length}
 const r={hours:t/3600,dead:!!hero.dead,kills:fallen.length,firstMinutes:first,later:fallen.length-first,xp:earned.xp,coins:s.gold,levels:earned.xp/experience(lv)};hero.dead=0;return r}`
const night=[],edge=[],roads=[]
for(const r of RADII){
 const g=world(null,version(r));g(IDLE)
 for(const [what,x,y] of [['один дух',-879,-459],['два вепри',-770,87],['зграя Сивогрива',-95,-565]])for(const lv of [10,20,30]){
  g.reseed(1);night.push({radius:r,what,lv,...g.json(`idle(${x},${y},${lv},1,${hours})`)})}
 // Just outside the radius: can anybody still come by himself? Twelve directions, twelve minutes each.
 if(r)for(const [what,x,y] of [['два вепри',-770,87],['зграя Сивогрива',-95,-565]]){
  let worst={kills:-1}
  for(let k=0;k<12;k++)for(const far of [10,60,130]){const a=k*Math.PI/6,l=r+far,px=x+l*Math.cos(a),py=y+l*Math.sin(a)
   if(g(`blocked(${px},${py})||${py}>pursuit.camp&&${px}>-354`))continue
   g.reseed(1);const own=g(`${JSON.stringify(what)}==='зграя Сивогрива'?(o=>o.pack):(o=>[[-770,87],[-882,40]].some(([a,b])=>o.x===a&&o.y===b))`)
   // Only the ones in question stay, or a neighbour would be counted.
   const q=g.json(`idle(${px},${py},20,1,.2,()=>{for(const u of mobs)if(!(${own.toString()})(u)){u.dead=1e9}})`)
   if(q.kills>worst.kills)worst={...q,x:px,y:py,far}}
  edge.push({radius:r,what,...worst})}
 for(const place of ['Старі вуглярні','Біла Варта','Глухий бір'])for(const lv of [10,20]){
  const runs=Array.from({length:seeds},(_,k)=>trip(g,{lv,gear:1,difficulty:0,place,seed:k+1})),q=summary(runs)
  roads.push({radius:r,place,lv,n:q.n,returned:q.returned,time:q.time,kills:q.kills,backKills:q.backKills,xpHour:q.xpHour})}
 // The thieves' patrol walks far from home: the hero waits at the far end of its loop.
 {g.reseed(1);night.push({radius:r,what:'дозір у норах, дальній кінець обходу',lv:20,...g.json(`(()=>{begin(heroOf(20,1,${JSON.stringify(BUILDS['врівноважений'])}),0);s.quests={book:2};clearRubble();const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+40;passGate(2);hide();hero.x=-640;hero.y=-835
  let t=0,first=0;while(t<3600*2&&!hero.dead){tick(1/30);t+=1/30;if(t<600)first=fallen.length};const r={hours:t/3600,dead:!!hero.dead,kills:fallen.length,firstMinutes:first,later:fallen.length-first,xp:earned.xp,coins:s.gold,levels:earned.xp/experience(20)};hero.dead=0;comeOut();return r})()`)})}
 process.stderr.write(r+' ')
}
write('respawn-vigil.json',{hours,seeds,night,edge,roads})
for(const x of night)console.log(x.radius,x.what,x.lv,x.hours.toFixed(1)+'h',x.dead?'dead':'','k',x.kills,'after 10 min',x.later,'xp',x.xp,'coins',x.coins)
for(const x of edge)console.log('edge',x.radius,x.what,x.kills,'at +',x.far)
for(const x of roads)console.log(x.radius,x.place,x.lv,x.returned+'/'+x.n,x.time.median,x.kills.median,x.backKills.median,x.xpHour.median)
