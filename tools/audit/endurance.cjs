// CORE-13C. Many hours of the real game without drawing: does anything grow that should not? Also how often things are counted and saved.
// node --expose-gc tools/audit/endurance.cjs [--hours 6] [--queue keep|sell] [--level 20]     → docs/data/core13/endurance-<queue>.json
const fs=require('node:fs'),path=require('node:path'),{load,seeded}=require('../../tests/runtime.js')
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const KEY='bur.hero.1',lv=+arg('level',20),gearLv=lv
const hero={a:[...Array(6)].map(()=>Math.max(3,Math.floor((lv-1)*3/6))),eq:[...[0,1,2,3,4,5].map(j=>({j,q:3,n:Math.round(8+lv*.9),level:gearLv})),{j:6,q:0,n:12,level:20,belt:'warrior'}],potions:[],bag:[],storage:[],lv,xp:0,points:0,gold:500,k:90,deaths:0,boss:0,v:2,skills:{},found:[],quests:{book:4},difficulty:0,place:0}
function begin(queue,seed=9){
 const disk={[KEY]:JSON.stringify(hero)},io={writes:0,bytes:0,ms:0}
 const store=new Proxy(disk,{set(o,k,v){io.writes++;io.bytes+=String(v).length;o[k]=String(v);return true}})
 const g=load({store,search:'?journey=1',random:seeded(seed),now:1.8e12});g.json=c=>JSON.parse(g('JSON.stringify('+c+')'));g.io=io;g.disk=disk
 g(`hide();crossing.paused=false;var calls={};for(const name of ['calc','heroStats','findPath','blocked','validateHero','save','fitFoe','generateItem','solidsIn']){const old=globalThis[name]||eval(name);const made=function(...a){calls[name]=(calls[name]||0)+1;return old.apply(this,a)};eval(name+'=made')}
 var rest=0,play=(n,dt)=>{for(let i=0;i<n;i++){
  if(hero.hp<calc().hp*.35)rest=20;if(rest>0){rest-=dt;if(!mobs.some(u=>!u.dead&&D(u.x-hero.x,u.y-hero.y)<90)){goal=null;tick(dt);continue}}
  if(!goal&&!hero.dead){let best=null,near=1e9;for(const u of mobs)if(!u.dead&&!u.bell&&!u.silver&&!(u.shun>time)){const d=D(u.x-hero.x,u.y-hero.y);if(d<near){near=d;best=u}}if(best){walkTo(best);if(!goal)best.shun=time+30}}
  tick(dt)}}`)
 return g
}
module.exports={begin,hero}
if(require.main===module){
 const queue=arg('queue','sell'),hours=+arg('hours',6),g=begin(queue),dt=1/30,rows=[];let before={writes:0,bytes:0}
 for(let half=1;half<=hours*2;half++){
  g('calls={}');const k0=g('s.k'),t0=performance.now(),slow=g.json(`(()=>{const t=[];for(let i=0;i<5400;i++){const a=performance.now();play(10,${dt});t.push((performance.now()-a)/10)}t.sort((a,b)=>a-b);return [t[2700],t[5130],t[5346],t[5399]]})()`),spent=performance.now()-t0
  // The player empties the queue and sells what he found, or never touches it.
  if(queue==='sell')g('s.gold+=pendingDrops.length;pendingDrops.length=0;groundDrops.clear();s.bag.length=0;for(const o of s.eq)if(o)delete o.wear;save()')
  else g('for(const o of s.eq)if(o)delete o.wear')
  global.gc();global.gc();const m=process.memoryUsage(),sizes=g.json('{fx:fx.length,queue:pendingDrops.length,messages:huntMessages.length,notices:dropNotices.length,mobs:mobs.length,solids:solids.length,down:Object.keys(s.down||{}).length,prints:prints.length,keep:crowd.bands.size}')
  rows.push({hours:half/2,level:g('s.lv'),victories:g('s.k')-k0,deaths:g('s.deaths'),stepMs:{p50:+slow[0].toFixed(3),p95:+slow[1].toFixed(3),p99:+slow[2].toFixed(3),worst:+slow[3].toFixed(3)},heapMB:+(m.heapUsed/1048576).toFixed(2),saveBytes:g.disk[KEY].length,writes:g.io.writes-before.writes,written:g.io.bytes-before.bytes,calls:g.json('calls'),clock:g.json('(()=>{const v=statistics.get().hero;return {active:v.time.active,battle:v.time.battle,victories:v.victories}})()'),sizes,steps:54000})
  before={writes:g.io.writes,bytes:g.io.bytes};const r=rows.at(-1);console.error(JSON.stringify({h:r.hours,lv:r.level,k:r.victories,d:r.deaths,step:r.stepMs,heap:r.heapMB,save:r.saveBytes,w:r.writes,wr:r.written,s:sizes,c:half===1?r.calls:0,sec:Math.round(spent/1000)}))
 }
 const dir=path.join(__dirname,'../../docs/data/core13');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(arg('out',path.join(dir,'endurance-'+queue+'.json')),JSON.stringify({queue,level:lv,dt,rows},null,1)+'\n')
}
