// CORE-07.5. CPU cost of one tick of the simulation in synthetic worlds. This is not a frame rate: nothing is drawn.
// node --expose-gc tools/world/bench.cjs [--ticks 1200] [--seeds 1] [--areas 1,4,9] [--foes 100,300,600,1000] [--out file.json]
const {world}=require('./synthetic.cjs'),fs=require('node:fs')
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
// The hero stands in the camp; walks across the west at his own pace; stands in the thick of it and fights.
const SCENES={
 camp:'hero.x=0;hero.y=80;var lead=()=>{}',
 walk:"hero.x=-700;hero.y=-600;var path=0;var lead=()=>{path+=140/60;const L=-700-west.left-80,k=Math.floor(path/L),p=path%L;hero.x=-700-(k%2?L-p:p);hero.y=-560+120*Math.sin(path/900)}",
 fight:"var thick=mobs.filter(m=>m.x<-900).map(m=>[mobs.filter(o=>D(o.x-m.x,o.y-m.y)<260).length,m]).sort((a,b)=>b[0]-a[0])[0][1];hero.x=thick.x+40;hero.y=thick.y;var lead=()=>{}"
}
const probe=`(n)=>{const t=new Float64Array(n);let near=0,mid=0,all=0;for(let i=0;i<n;i++){lead();const a=performance.now();tick(1/60);t[i]=performance.now()-a
 if(typeof crowd!=='undefined'){near+=crowd.near.length;mid+=crowd.served}else near+=mobs.length;all+=mobs.length}
 return JSON.stringify({t:Array.from(t),near:near/n,served:mid/n,all:all/n})}`
function measure({area,foes,scene,ticks=1200,seed=1}){
 const g=world({area,foes,seed});g(SCENES[scene]);g('for(let i=0;i<240;i++){lead();tick(1/60)}')
 global.gc?.();const heap=process.memoryUsage().heapUsed
 const r=JSON.parse(g(`(${probe})(${ticks})`)),grown=process.memoryUsage().heapUsed-heap
 global.gc?.();const kept=process.memoryUsage().heapUsed
 const v=r.t.sort((a,b)=>a-b),at=p=>+v[Math.min(v.length-1,Math.floor(p*v.length))].toFixed(4)
 return {area,foes,scene,seed,solids:g('solids.length'),mean:+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(4),p50:at(.5),p95:at(.95),p99:at(.99),max:at(1),
  full:+r.near.toFixed(1),served:+r.served.toFixed(1),heapMB:+(kept/1048576).toFixed(1),grownMB:+(grown/1048576).toFixed(1)}
}
module.exports={measure,SCENES}
if(require.main===module){
 const list=(k,d)=>arg(k,d).split(',').map(Number),rows=[]
 for(const area of list('areas','1,4,9'))for(const foes of list('foes','100,300,600,1000'))for(const scene of Object.keys(SCENES))for(let seed=1;seed<=+arg('seeds',1);seed++){
  const r=measure({area,foes,scene,ticks:+arg('ticks',1200),seed});rows.push(r);console.log(JSON.stringify(r))
 }
 if(arg('out'))fs.writeFileSync(arg('out'),JSON.stringify(rows))
}
