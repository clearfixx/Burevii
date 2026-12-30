// CORE-07.4. Long ways, bridges, narrow gaps, closed places. Counts cells, not milliseconds, so it means the same on any machine.
const {load,seeded}=require('./runtime.js'),{world}=require('../tools/world/synthetic.cjs'),assert=require('node:assert/strict')
const SEARCH='?art=light&world=west&ux=hud&view=free&march=1&lv=30'
// Asks for a way and checks it: every leg is walkable, the river is crossed only where it can be.
const kit=`var route=(a,b,d)=>{hero.x=a;hero.y=b;walkTo(d);let p=goal,l=0,px=a,py=b,n=0,bad=0,hit=false
 while(p){const L=D(p.x-px,p.y-py),k=Math.ceil(L/5);if(p!==d&&(px!==a||py!==b))for(let i=1;i<k;i++)if(blocked(px+(p.x-px)*i/k,py+(p.y-py)*i/k)&&blocked(p.x+(px-p.x)*i/k,p.y+(py-p.y)*i/k))bad++
  l+=L;px=p.x;py=p.y;hit=p===d;p=p.next;n++}
 return {l,miss:D(px-d.x,py-d.y),n,hit,bad,cells:pathing.cells,probes:pathing.probes}}
var walkIt=sec=>{for(let i=0;i<sec*60&&goal;i++)tick(1/60);return !goal}`
const ask=(g,...a)=>JSON.parse(g(`JSON.stringify(route(${a.map(x=>typeof x==='object'?JSON.stringify(x):x)}))`))

// ---- The real map: free places are reached, the hero really walks there.
{
 const g=load({search:SEARCH,random:seeded(4)});g('hide();crossing.paused=false;for(const m of mobs)m.dead=1e9;'+kit)
 const R=seeded(11),spot=()=>{for(;;){const x=-2810+R()*3164,y=-1390+R()*1750;if(!g(`blocked(${x},${y})`)&&g(`[[60,0],[-60,0],[0,60],[0,-60]].some(([a,b])=>!blocked(${x}+a,${y}+b))`))return [x,y]}}
 let reached=0
 for(let i=0;i<120;i++){const [a,b]=spot(),[x,y]=spot(),r=ask(g,a,b,{x,y});assert.equal(r.bad,0);if(r.hit)reached++;else assert(r.miss<120,JSON.stringify([a,b,x,y,r]))}
 assert(reached>=112,'free places reached: '+reached+' of 120')
 const r=ask(g,0,80,{x:-2600,y:-700});assert(r.hit&&g('walkIt(60)')&&g('D(hero.x+2600,hero.y+700)')<20,'the hero arrives')
 // Taps into the solid and beyond the world end at the nearest place outside.
 for(const [x,y] of [[-1500,273],[-2522,200],[900,-400],[-9000,-9000]]){const q=ask(g,-1247,-922,{x,y});assert(!q.hit&&q.n>0&&q.cells<9000&&q.bad===0,JSON.stringify([x,y,q]))}
}
// ---- Nine times the land. Coordinates that used to share a key no longer do.
{
 const g=world({area:9,foes:0});g(kit)
 for(const [a,b,x,y] of [[0,80,-6700,-4100],[-6700,-4100,0,80],[-6700,300,-6700,-4100],[-420,-560,-6774,-560],[-420,-560,-6774,-1000]]){
  const r=ask(g,a,b,{x:x,y:y}),fly=Math.hypot(a-x,b-y)
  assert(r.miss<60&&r.bad===0,JSON.stringify([a,b,x,y,r]));assert(r.l<fly*1.45+400,'no wild detours: '+r.l+' for '+fly)
 }
 // Every reachable cell is found, wherever it lies: a full flood is the judge.
 const wrong=g(`(()=>{hero.x=-3200;hero.y=-1000;const net=lattice(hero.x,hero.y),seen=new Set([net.start]),q=[net.start]
  while(q.length){const c=q.pop(),i=c%net.cols,j=(c-i)/net.cols;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const n=c+a+b*net.cols;if(!seen.has(n)&&net.within(i+a,j+b)&&!net.shut(i+a,j+b,0,0)&&!net.shut(i,j,a,b)){seen.add(n);q.push(n)}}}
  const places=[];for(let i=0;i<4000&&places.length<60;i++){const c=Math.floor(rand()*net.size),x=net.x(c),y=net.y(c);if(net.within(c%net.cols,Math.floor(c/net.cols))&&!blocked(x,y))places.push([x,y,seen.has(c)])}
  let wrong=0;for(const [x,y,ok] of places){const r=route(-3200,-1000,{x,y});if(ok!==r.hit&&r.miss>16)wrong++}
  return [wrong,places.length,seen.size]})()`)
 assert.equal(wrong[0],0);assert(wrong[1]===60&&wrong[2]>60000,'the judge has seen the whole land: '+wrong)
}
// ---- Built places: a pocket, a gap, a wall, a river with one far bridge.
{
 const g=world({area:9,foes:0});g(kit+";solids.length=0;var X=-4500,Y=-2500;var wall=(x0,y0,x1,y1)=>{const n=Math.ceil(D(x1-x0,y1-y0)/14);for(let i=0;i<=n;i++)solids.push([x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,20])}")
 g('wall(X-100,Y-100,X+100,Y-100);wall(X+100,Y-100,X+100,Y+100);wall(X+100,Y+100,X-100,Y+100);wall(X-100,Y+100,X-100,Y-100)')
 let r=ask(g,-3900,-2500,{x:-4500,y:-2500})
 assert(!r.hit&&r.miss>110&&r.miss<150&&r.cells<400&&r.probes<600,'a closed yard: stops at its wall at once '+JSON.stringify(r))
 r=ask(g,-4500,-2500,{x:-3900,y:-2500});assert(!r.hit&&r.cells<200&&r.miss<540,'locked in, he comes to the wall nearest to the place '+JSON.stringify(r))
 // Open the yard by one body's width.
 g('solids.splice(solids.findIndex(o=>D(o[0]-X+100,o[1]-Y)<8),1);for(const o of [...solids])if(o[0]<X-90&&Math.abs(o[1]-Y)<34)solids.splice(solids.indexOf(o),1)')
 r=ask(g,-3900,-2500,{x:-4500,y:-2500});assert(r.hit&&r.bad===0&&r.l>700,'through the gap at the back '+JSON.stringify(r));assert.equal(g('walkIt(20)'),true)
 assert(g('D(hero.x-X,hero.y-Y)')<20,'and he walks through it')
 // One bridge for the whole river, four thousand steps away.
 g('solids.length=0;world.river.crossings.splice(0,world.river.crossings.length,[-6000,40])')
 r=ask(g,-1500,-600,{x:-1500,y:-1000});assert(r.hit&&r.bad===0&&r.l>9000&&r.l<9600,JSON.stringify(r))
 const [cells]=[r.cells];g('for(let i=0;i<60*70&&goal;i++)tick(1/60)');assert(g('D(hero.x+1500,hero.y+1000)')<20,'over the far bridge and back')
 // The nearer bridge is walled off, then blocked by a rock: the farther one is taken.
 g('world.river.crossings.push([-4000,40]);wall(-4090,-650,-3910,-650);wall(-4090,-650,-4090,-745);wall(-3910,-650,-3910,-745)')
 r=ask(g,-1500,-600,{x:-1500,y:-1000});assert(r.hit&&r.bad===0&&r.l>9000,'past the walled bridge '+JSON.stringify(r))
 g('var spare=world.river.crossings.shift()');r=ask(g,-1500,-600,{x:-1500,y:-1000});assert(!r.hit&&r.bad===0,'the only bridge is walled off: nobody is led through the wall '+JSON.stringify(r));g('world.river.crossings.unshift(spare)')
 g('solids.length=0;solids.push([-4000,-820,60])')
 const clear=g('JSON.stringify(bestCrossing({x:-1500,y:-600},{x:-1500,y:-1000}))');assert.equal(JSON.parse(clear)[0].x,-6000,'a bridge under a rock is no bridge')
 g('solids.length=0')
 g('world.river.crossings.length=0');r=ask(g,-1500,-600,{x:-1500,y:-1000});assert(!r.hit&&r.miss<g('riverAt(-1500).y+riverAt(-1500).half+1000')+40&&r.miss>200&&r.cells<=60000,'no bridge: down to the water '+JSON.stringify(r))
 assert(cells<3000,'and the bank was not flooded: '+cells)
}
// ---- A dozen goblins chase the hero through a gap in a wall, lose him and come home. Nobody is squeezed into the stones and everybody finds home.
for(const gap of [70,140]){
 const g=world({area:9,foes:100});g(kit+`;solids.length=0;var X=-4500,Y=-2500;for(let y=Y-400;y<=Y+400;y+=16)if(Math.abs(y-Y)>=${gap/2}+20)solids.push([X,y,20])
  var gang=mobs.filter(m=>m.route).slice(0,12);for(const m of mobs)if(!gang.includes(m))m.dead=1e9
  gang.forEach((m,i)=>Object.assign(m,{x:X+70+(i%3)*42,y:Y-63+Math.floor(i/3)*42,route:null,band:'gang',state:'idle'}));for(const m of gang)m.home=[m.x,m.y]
  hero.x=X+30;hero.y=Y;var passed=new Set(),inside=0,worst=0`)
 g(`for(let i=0;i<60*75;i++){const at=gang.map(m=>[m.x,m.y]);if(i<60*8){if(i>30)hero.x=Math.max(X-330,hero.x-1.2)}else{hero.x=0;hero.y=200}
  tick(1/60);gang.forEach((m,k)=>{if(m.x<X-25)passed.add(m);if(solids.some(o=>D(o[0]-m.x,o[1]-m.y)<o[2]-6))inside++;if(!(m.spawn>.78))worst=Math.max(worst,D(m.x-at[k][0],m.y-at[k][1]))})}`)
 const r=JSON.parse(g("JSON.stringify({passed:passed.size,inside,worst,home:gang.filter(m=>m.state==='idle'&&D(m.x-m.home[0],m.y-m.home[1])<12).length})"))
 assert(r.passed>=2&&r.inside===0&&r.worst<12&&r.home===12,'gap '+gap+': '+JSON.stringify(r))
}
// ---- A moving target is followed, a chest is approached.
{
 const g=load({search:SEARCH,random:seeded(4)});g('hide();crossing.paused=false;'+kit+';for(const m of mobs)m.dead=1e9;var foe=mobs[8];foe.dead=0;hero.x=-420;hero.y=-560;walkTo(foe)')
 assert.equal(g('(()=>{let p=goal;while(p.next)p=p.next;return p===foe})()'),true)
 g('hero.x=0;hero.y=200;const b=boxes[0];walkTo(b);var tip=goal;while(tip.next)tip=tip.next');assert.equal(g('tip===boxes[0]'),true)
}
// ---- Caves: narrow halls from end to end.
{
 const g=load({search:SEARCH,random:seeded(4)});g("hide();crossing.paused=false;s.lv=20;s.quests={book:2};clearRubble();{const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+40;passGate(2);hide()}for(const m of mobs)m.dead=1e9;"+kit)
 for(let i=0;i<12;i++){const [x,y]=JSON.parse(g(`JSON.stringify([mobs[${i}%mobs.length].x,mobs[${i}%mobs.length].y])`)),r=ask(g,0,250,{x,y});assert(r.hit&&r.bad===0,JSON.stringify([x,y,r]))}
}
console.log('Paths: long ways, bridges, gaps and closed places passed')
