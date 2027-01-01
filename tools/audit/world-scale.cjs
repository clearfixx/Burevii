// CORE-13C. The campaign as it is now, and copies of it 4, 9 and 16 times as large. Synthetic land, real code, nothing is drawn.
// node --expose-gc tools/audit/world-scale.cjs [--areas 1,4,9,16] [--dense 1] [--ticks 1500]     → docs/data/core13/world.json
const fs=require('node:fs'),path=require('node:path'),{load,seeded}=require('../../tests/runtime.js')
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const hero={a:[20,20,3,3,17,3],eq:[...[0,1,2,3,4,5].map(j=>({j,q:3,n:24,level:20})),{j:6,q:0,n:12,level:20,belt:'warrior'}],potions:[],bag:[],storage:[],lv:20,xp:0,points:0,gold:500,k:90,deaths:0,boss:0,v:2,skills:{},found:[],quests:{book:4},difficulty:0,place:0}
// The old land stays; the new one grows to the west and north with trees and enemies as dense as on the real map.
const grow=`(k,dense)=>{
 const real=calc;calc=(...a)=>Object.assign(real(...a),{hp:1e9});hero.hp=1e9;wearGear=()=>{};collectDrop=()=>{};save=()=>true
 const old={left:west.left,top:west.top},W0=354-old.left,H0=365-old.top,q=Math.sqrt(k),left=354-W0*q,top=365-H0*q,trees=solids.length,foes=mobs.length
 if(k>1){
  Object.assign(west,{left,top});if(world.frame)world.frame[0]=left,world.frame[1]=top
  if(world.river)for(let x=old.left-100;x>left;x-=900)world.river.crossings.push([x,40])
  const fresh=(x,y)=>x<old.left||y<old.top,extra=trees*(k-1),cell=Math.sqrt(W0*H0*(k-1)/extra)
  for(let x=left+20;x<340;x+=cell)for(let y=top+20;y<340;y+=cell){const a=x+rand()*cell*.7,b=y+rand()*cell*.7;if(fresh(a,b)&&Math.abs(b+755)>150)solids.push([a,b,16+rand()*26])}
  const kinds=['boar','spirit','knight','bear'],stock=kinds.map(n=>mobs.find(m=>m.western&&m.kind===n&&!m.bell&&!m.silver)),want=Math.round(foes*k*dense)
  for(let t=0;mobs.length<want&&t<want*50;t++){const x=left+60+rand()*(W0*q-120),y=top+60+rand()*(H0*q-120);if(!fresh(x,y)||blocked(x,y)||Math.abs(y+755)<150)continue;const o={...stock[t%4],x,y,home:[x,y]};delete o.native;o.dead=0;o.wind=0;mobs.push(o)}
  for(const m of mobs)fitFoe(m,true)
 }
 return {trees:solids.length,foes:mobs.length,width:Math.round(W0*q),height:Math.round(H0*q)}
}`
const SCENES={
 'табір':'hero.x=0;hero.y=100;var lead=()=>{}',
 'дорога':'var step=0;var lead=()=>{step+=140/60;const L=354-west.left-300,p=step%(2*L);hero.x=200-(p<L?p:2*L-p);hero.y=-1900+160*Math.sin(step/900)}',
 'найгустіше місце':'{let best=[0];const few=mobs.length>600?mobs.filter((_,i)=>i%5===0):mobs;for(const m of few){if(m.pack||m.y>-300)continue;const n=mobs.filter(o=>D(o.x-m.x,o.y-m.y)<300).length;if(n>best[0])best=[n,m]}hero.x=best[1].x+40;hero.y=best[1].y}var lead=()=>{}'
}
const stats=v=>{v=[...v].sort((a,b)=>a-b);const at=p=>+v[Math.min(v.length-1,Math.floor(p*v.length))].toFixed(3);return {mean:+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(3),p50:at(.5),p95:at(.95),p99:at(.99),max:at(1)}}
if(require.main===module){
 const rows=[],ticks=+arg('ticks',1500)
 for(const k of arg('areas','1,4,9,16').split(',').map(Number)){
  global.gc?.();const heap=process.memoryUsage();const t0=performance.now(),g=load({store:{'bur.hero.1':JSON.stringify(hero)},search:'?journey=1',random:seeded(k*77+5)});g.json=c=>JSON.parse(g('JSON.stringify('+c+')'));g('hide();crossing.paused=false')
  const size=g.json(`(${grow})(${k},${+arg('dense',1)})`),start=performance.now()-t0,row={area:k,...size,startMs:Math.round(start),tick:{},routes:[]}
  for(const scene in SCENES){g(SCENES[scene]);g('for(let i=0;i<200;i++){lead();tick(1/60)}');const r=g.json(`(()=>{const t=[];let near=0;for(let i=0;i<${ticks};i++){lead();const a=performance.now();tick(1/60);t.push(performance.now()-a);near+=crowd.near.length}return {t,near:near/${ticks}}})()`);row.tick[scene]={...stats(r.t),near:+r.near.toFixed(1)}}
  // Routes from the camp to places ever farther away.
  for(const far of [.1,.3,.6,.95]){const r=g.json(`(()=>{const t=[],cells=[];const L=${far}*Math.min(354-west.left,365-west.top);let found=0,n=0;for(let i=0;i<8;i++){const a=Math.PI*(1.05+.4*i/8);let x=0+Math.cos(a)*L,y=100+Math.sin(a)*L;hero.x=0;hero.y=100;goal=null;const s=performance.now();const {way}=findPath(hero,{x,y},16);t.push(performance.now()-s);cells.push(pathing.cells);n++;if(way.length&&D(way.at(-1).x-x,way.at(-1).y-y)<120)found++}return {t,cells,found,n,L:Math.round(L)}})()`);row.routes.push({distance:r.L,...stats(r.t),cells:Math.max(...r.cells),found:r.found+'/'+r.n})}
  row.lattice=g.json('{cells:slate.cost.length,bytes:slate.cost.byteLength+slate.mark.byteLength+slate.state.byteLength+slate.cell.byteLength+slate.prev.byteLength+slate.price.byteLength+slate.score.byteLength+slate.heap.byteLength}')
  global.gc?.();const now=process.memoryUsage();row.heapMB=+((now.heapUsed-heap.heapUsed+now.arrayBuffers-heap.arrayBuffers)/1048576).toFixed(1)
  rows.push(row);console.error(JSON.stringify(row))
 }
 fs.mkdirSync(path.join(__dirname,'../../docs/data/core13'),{recursive:true});fs.writeFileSync(arg('out',path.join(__dirname,'../../docs/data/core13/world.json')),JSON.stringify({ticks,dense:+arg('dense',1),rows},null,1)+'\n')
}
