// CORE-08.1. Where the enemies stand, how many can fall upon the hero at once, where he can catch his breath.
// node tools/audit/density.cjs            → docs/data/world-density.json
const {game,write,spread,round,BASE,middle}=require('./common.cjs')
const STEP=16
const SETUP=`
 // The map label, with small spots folded into the land around them.
 var region=(x,y)=>{
  if(x>=-354&&y>=pursuit.camp)return 'Табір Вільних'
  if(x>=-354&&y>=-1180)return 'Перевал'
  const at=[hero.x,hero.y];hero.x=x;hero.y=y;const name=locationHint();[hero.x,hero.y]=at
  return {'Згарище · Незгасла пам’ять':'Тиха варта','Покинутий табір':'Смерековий яр','Західна переправа':'Смерековий яр','Старий міст':'Перевал','Каплиця останньої варти':'Долина полеглих','Пролом':'Пролом','Дорога лісорубів':'Дорога лісорубів','Вовчий брід':'Соснова коса'}[name]||name||'Перевал'}
 // The rules of attack as they are written in west.js and pursuit.js, for an enemy at home.
 var wakes=(u,x,y)=>{
  const [a,b]=u.home||[u.x,u.y],d=D(x-a,y-b)
  if(!u.western)return y<=pursuit.camp&&d<(u.pack?pursuit.notice:pursuit.range)
  const bank=sectionAt(x)
  return d<(u.kind==='bear'?128:157)&&(y-bank.y)*(b-sectionAt(a).y)>0&&Math.abs(y-bank.y)>bank.half}
 var wakers=(x,y)=>mobs.filter(u=>wakes(u,x,y))
 for(const u of mobs)u.home??=[u.x,u.y]
 // Free width of the ground across the direction of travel.
 var width=(x,y,dx,dy)=>{const l=D(dx,dy),nx=-dy/l,ny=dx/l;let w=0;for(const k of [-1,1])for(let i=4;i<=240&&!blocked(x+nx*i*k,y+ny*i*k);i+=4)w+=4;return w}
 // Points every eight steps along a line of points.
 var along=line=>{const out=[];for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[p,q]=line[i],l=D(p-a,q-b);for(let t=0;t<l;t+=8)out.push([a+(p-a)*t/l,b+(q-b)*t/l,p-a,q-b])}out.push([...line.at(-1),1,0]);return out}
 var roadTo=(x,y,from=[0,216])=>{const {way,whole}=findPath({x:from[0],y:from[1]},{x,y},45);return {whole,line:[from,...way.map(p=>[p.x,p.y])]}}`
const TRIPS={'Лісопильня':[-1370,49],'Старі вуглярні':[-2270,-60],'Глухий бір':[-2640,-1740],'Біла Варта':[-1550,-2140],'Долина полеглих':[-1530,-3990],'Східний увал':[116,-2460]}
function staticMap(){
 const g=game();g(SETUP)
 const cells=g.json(`(()=>{const out={},q=[[0,216]],seen=new Set(['0,216'])
  for(let i=0;i<q.length;i++){const [x,y]=q[i]
   const r=out[region(x,y)]??={cells:0,by:[0,0,0,0,0],far:[]},n=wakers(x,y).length;r.cells++;r.by[Math.min(4,n)]++
   if(i%7===0)r.far.push(Math.min(...mobs.map(u=>D(u.home[0]-x,u.home[1]-y))))
   for(const [a,b] of [[x+${STEP},y],[x-${STEP},y],[x,y+${STEP}],[x,y-${STEP}]]){const k=a+','+b;if(!seen.has(k)){seen.add(k);if(!blocked(a,b))q.push([a,b])}}}
  return out})()`)
 const foes=g.json(`mobs.map((u,i)=>({i,name:u.name,x:u.home[0],y:u.home[1],western:!!u.western,bear:u.kind==='bear',pack:!!u.pack,might:u.might||1,delay:u.delay,region:region(u.home[0],u.home[1]),
  near:mobs.filter(o=>o!==u).map(o=>D(o.home[0]-u.home[0],o.home[1]-u.home[1])).sort((a,b)=>a-b)[0]}))`)
 const total=Object.values(cells).reduce((n,r)=>n+r.cells,0)
 const regions=Object.entries(cells).map(([name,r])=>{const own=foes.filter(f=>f.region===name),area=r.cells*STEP*STEP/1e6
  return {name,area,foes:own.length,density:round(own.length/area),nearestFoe:spread(own.map(f=>f.near),0),
   dangerShare:round(1-r.by[0]/r.cells,3),two:round((r.by[2]+r.by[3]+r.by[4])/r.cells,3),three:round((r.by[3]+r.by[4])/r.cells,4),distance:spread(r.far,0)}}).sort((a,b)=>b.density-a.density)
 const sum=k=>Object.values(cells).reduce((n,r)=>n+k.reduce((m,i)=>m+r.by[i],0),0)
 // Groups: enemies one standing hero can wake together.
 const groups=g.json(`(()=>{const best=new Map()
  for(const u of mobs)for(let a=-160;a<=160;a+=16)for(let b=-160;b<=160;b+=16){const x=u.home[0]+a,y=u.home[1]+b;if(blocked(x,y))continue
   const w=wakers(x,y);if(w.length<2)continue
   const k=w.map(m=>mobs.indexOf(m)).join();if(!best.has(k))best.set(k,[x,y])}
  const list=[...best].map(([k,at])=>({ids:k.split(',').map(Number),at})).sort((a,b)=>b.ids.length-a.ids.length)
  return list.filter((g,i)=>!list.slice(0,i).some(h=>g.ids.every(n=>h.ids.includes(n))))})()`)
  .map(x=>({...x,foes:x.ids.map(i=>foes[i].name),region:foes[x.ids[0]].region}))
 const roads=Object.entries(TRIPS).map(([name,[x,y]])=>{
  const r=g.json(`(()=>{const {whole,line}=roadTo(${x},${y}),points=along(line);let calm=0,longest=0,start=null,at=null;const by=[0,0,0,0],met=new Set(),tight=[]
   for(const [x,y,dx,dy] of points){const w=wakers(x,y);by[Math.min(3,w.length)]++;for(const u of w)met.add(mobs.indexOf(u))
    if(w.length){calm=0}else{if(!calm)start=[x,y];calm+=8;if(calm>longest){longest=calm;at=start}}
    if(w.length){const free=width(x,y,dx,dy);if(free<110)tight.push([Math.round(x),Math.round(y),free,w.length])}}
   return {whole,length:points.length*8,by:by.map(n=>n/points.length),met:met.size,longest,at,tight}})()`)
  return {name,...r,tight:squeeze(r.tight)}})
 const trails=g.json(`[...west.north.trails.map((t,i)=>['північ '+(i+1),t]),...west.south.trails.map((t,i)=>['південь '+(i+1),t]),...west.valley.trails.map((t,i)=>['долина '+(i+1),t])].map(([name,t])=>{
   const p=along(t),by=[0,0,0,0],tight=[];for(const [x,y,dx,dy] of p){const w=wakers(x,y);by[Math.min(3,w.length)]++;if(w.length){const free=width(x,y,dx,dy);if(free<110)tight.push([Math.round(x),Math.round(y),free,w.length])}}
   return {name,length:p.length*8,by:by.map(n=>n/p.length),tight}})`).map(t=>({...t,tight:squeeze(t.tight)}))
 // What the hero has to stand still for: chests, kilns, the caravan, letters.
 const stops=g.json(`[...boxes.filter(b=>b.id).map(b=>({name:'скриня '+b.id,x:b.x,y:b.y})),...west.coal.ovens.map(o=>({name:'піч '+o.name,x:o.x,y:o.y})),...west.caravan.sites.map(o=>({name:o.name,x:o.x,y:o.y}))]
  .map(p=>{let worst=[],least=null;for(let i=0;i<24;i++){const x=p.x+50*Math.cos(i*Math.PI/12),y=p.y+50*Math.sin(i*Math.PI/12);if(blocked(x,y))continue;const w=wakers(x,y).map(u=>mobs.indexOf(u));if(w.length>worst.length)worst=w;if(!least||w.length<least.length)least=w}return {...p,most:worst,least:least||[]}})`)
 const camp=g.json(`mobs.map((u,i)=>[i,D(Math.max(0,Math.abs(u.home[0])-195),Math.max(0,55-u.home[1],u.home[1]-330))]).sort((a,b)=>a[1]-b[1]).slice(0,3)`)
 return {accessible:total*STEP*STEP,cells:total,world:{one:round(sum([1,2,3,4])/total,4),two:round(sum([2,3,4])/total,4),three:round(sum([3,4])/total,4)},regions,groups,roads,trails,stops,camp,foes}
}
// Neighbouring points of one narrow place become one entry with the least width.
function squeeze(list){
 const out=[]
 for(const [x,y,w,n] of list){const last=out.at(-1);if(last&&Math.hypot(last.x-x,last.y-y)<90){if(w<last.width)Object.assign(last,{x,y,width:w});last.foes=Math.max(last.foes,n)}else out.push({x,y,width:w,foes:n})}
 return out
}
// The same roads walked in the running game. The hero cannot die or strike; what counts is how many are after him at once.
function walks(seeds){
 return Object.entries(TRIPS).map(([name,[x,y]])=>{
  const runs=Array.from({length:seeds},(_,k)=>{
   const g=game({seed:k+1});g(SETUP)
   return g.json(`(()=>{Object.assign(s,heroOf(10,1,${JSON.stringify({a:[1,1,0,0,1,0],skills:['axe','stamina']})}));for(const u of mobs)fitFoe(u,true)
    barbarianStrike=()=>{};hit=()=>{};save=()=>true;hero.x=rand()*240-120;hero.y=190+rand()*50
    const to={x:${x},y:${y}};walkTo(to);let taps=0,t=0,most=0,crowdTime=[0,0,0,0],met=new Set(),stuck=0
    while(t<400&&D(hero.x-to.x,hero.y-to.y)>45){if(!goal){walkTo(to);taps++}const a=hero.x,b=hero.y;tick(1/30);t+=1/30;if(D(hero.x-a,hero.y-b)<.2)stuck+=1/30
     const on=mobs.filter(u=>u.intent==='chase'||u.state==='fight'||u.state==='chase');for(const u of on)met.add(u);most=Math.max(most,on.length);crowdTime[Math.min(3,on.length)]+=1/30}
    return {time:t,arrived:D(hero.x-(${x}),hero.y-(${y}))<60,most,met:met.size,stuck,taps,share:crowdTime.map(x=>x/t)}})()`)})
  return {name,seeds,arrived:runs.filter(r=>r.arrived).length,time:spread(runs.map(r=>r.time),0),most:spread(runs.map(r=>r.most),0),met:spread(runs.map(r=>r.met),0),stuck:spread(runs.map(r=>r.stuck),1),taps:spread(runs.map(r=>r.taps),0),two:spread(runs.map(r=>r.share[2]+r.share[3]),3),three:spread(runs.map(r=>r.share[3]),3)}
 })
}
if(require.main===module){
 const data={base:BASE,step:STEP,...staticMap(),walks:walks(10)}
 write('world-density.json',data)
 const {foes,groups,...rest}=data
 console.log(JSON.stringify({...rest,groups:groups.slice(0,14)},null,0).replace(/\},\{/g,'},\n{'))
}
module.exports={staticMap,walks,TRIPS,SETUP}
