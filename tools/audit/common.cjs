// CORE-08. Shared by the audits of the extended world. Plays the real game code of dist/ headlessly and changes nothing in it.
const path=require('node:path'),fs=require('node:fs')
const {load,seeded}=require(path.join(__dirname,'../../tests/runtime.js'))
const SEARCH='?art=light&world=west&march=4&view=free&ux=hud'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const DIFFICULTY=['Мандрівник','Ветеран','Буревій'],LEVELS=[1,5,10,15,20,25,30],GEAR=['слабке','середнє','сильне']

// Three attribute points and one training point a level. A share per attribute: might, vigour, agility, perception, resilience, will.
const BUILDS={
 'врівноважений':{a:[1,1,0,0,1,0],skills:['axe','stamina']},
 'сила':{a:[3,1,0,0,0,0],skills:['axe','stamina']},
 'крит':{a:[2,.5,0,1.5,0,0],skills:['sword','stamina'],weapon:'sword',pre:[4,3,3,4,4,3],post:[0,1,4,5,0,3]},
 'захист':{a:[.7,1.3,0,0,2,0],skills:['parry','stamina'],pre:[4,0,0,0,3,0],post:[4,1,1,1,3,1]},
 'ухилення':{a:[1,.7,2,0,0,0],skills:['axe','stamina'],pre:[4,3,3,2,4,3],post:[2,5,1,5,2,5]},
 'відновлення':{a:[1,1,0,0,0,2],skills:['axe','stamina','recovery'],post:[4,1,1,1,3,1]},
 'вампіризм':{a:[2,1,0,0,0,0],skills:['axe','stamina'],set:1,pre:[4,3,3,4,4,3],post:[4,1,4,1,4,1]}
}
// Weak: plain things three levels old, nothing at all on the first level. Middling: rare ones of the hero's level.
// Strong: a whole forged set; the first level cannot wear one, so there it is the rare things.
const HERO=`(lv,kind,B)=>{
 const n=3*(lv-1),sum=B.a.reduce((x,y)=>x+y,0),a=B.a.map(x=>Math.floor(n*x/sum));let left=n-a.reduce((x,y)=>x+y,0)
 for(let i=0;left>0;i=(i+1)%6)if(B.a[i]){a[i]++;left--}
 const skills={};B.skills.slice(0,lv<3?1:lv<6?2:3).forEach((id,i,l)=>skills[id]=1+Math.floor((lv-1)/l.length)+(i<(lv-1)%l.length?1:0))
 const fit=(list,want,j)=>{const x=list[want];return x[3].includes(j)&&(!x[4]||x[4].includes(q))?want:affixFits(list,j,q).at(-1)}
 const q=kind===0?0:kind===1||lv<5?2:4,level=kind===0?Math.max(1,lv-3):lv
 const eq=kind===0&&lv===1?Array(6).fill(null):[0,1,2,3,4,5].map(j=>{
  const o={j,q,n:Math.max(1,Math.round(itemPower(level)*rules.item.quality[q])),level}
  if(q){o.pre=fit(prefix,(B.pre||[4,3,3,4,0,3])[j],j);o.post=fit(suffix,(B.post||[4,1,1,5,0,1])[j],j)}
  if(q===4){o.set=B.set||0;o.plus=forgeCap(o);o.n+=o.plus}
  if(!j&&B.weapon)o.weapon=B.weapon
  if(typeof renewItem==='function')renewItem(o)
  return o})
 return {a,eq,skills,lv,starter:B.weapon||'axe'}
}`
const middle=list=>{const v=list.filter(x=>x!=null).sort((a,b)=>a-b),m=v.length>>1;return v.length?v.length%2?v[m]:(v[m-1]+v[m])/2:null}
const round=(x,n=2)=>x==null||!Number.isFinite(x)?null:+x.toFixed(n)
// Median and both ends of a sample. Every table of CORE-08 is made of these.
const spread=(list,n=2)=>{const v=list.filter(x=>x!=null);return v.length?{median:round(middle(v),n),min:round(Math.min(...v),n),max:round(Math.max(...v),n),n:v.length}:null}

// One game, many experiments: the dice are thrown anew before each of them.
function game({search=SEARCH,seed=1,store={},patch}={}){
 let dice=seeded(seed)
 const g=load({search,random:()=>dice(),store,patch})
 // The first throws of this generator lie close together for neighbouring seeds.
 g.reseed=n=>{dice=seeded(n*7919+13);for(let i=0;i<5;i++)dice()}
 g.reseed(seed)
 g(`hide();if(crossing)crossing.paused=false;var heroOf=${HERO}`)
 // Puts the hero, every enemy and the clock back to the first moment, or one experiment would leave traces in the next.
 g(`var firstMobs=mobs.map(u=>({...u})),firstHero={...hero},firstList=mobs,rewind=()=>{
  const back=(o,was)=>{for(const k of Object.keys(o))delete o[k];Object.assign(o,was)}
  mobs=firstList;mobs.forEach((u,i)=>back(u,firstMobs[i]));back(hero,firstHero);time=0;crowd.list=null;crowd.seen=-1;scatterBodies()
  fx=[];prints=[];fury.value=0;fury.queued=fury.pulse=null;goal=joy=null;keys={};vx=vy=0;alertPack=false;dropNotices.length=pendingDrops.length=0
  if(west?.bell){west.bell.silent=west.bell.paid=west.tracking.won=west.tracking.paid=false}}`)
 g.json=code=>JSON.parse(g('JSON.stringify('+code+')'))
 return g
}
function write(name,data){
 const file=path.join(process.env.AUDIT_DIR||path.join(__dirname,'../../docs/data'),name)
 fs.writeFileSync(arg('out',file),JSON.stringify(data,(k,v)=>typeof v==='number'?round(v,4):v,1).replace(/\n {3,}/g,' ').replace(/ +([\]}])/g,'$1')+'\n')
}
const BASE=process.env.AUDIT_BASE||'cf652011'
module.exports={load,seeded,game,arg,write,middle,round,spread,SEARCH,DIFFICULTY,LEVELS,GEAR,BUILDS,HERO,BASE}
