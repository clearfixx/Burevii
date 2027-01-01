// CORE-11D. Models of special loot side by side: how many things an hour, how long the droughts are, when the first set is whole.
// Real enemies, real throws; only the pace of the player is given. node tools/audit/fortune.cjs [--hours 400]     → docs/data/core11/fortune.json
const {game,arg,write,round,middle}=require('./common.cjs')
const MODELS={
 'A · як було':{profile:'development',old:true},
 'B · окремо, за перемогу':{profile:'development',rules:{kinds:{3:{pace:0,victory:.0675},4:{pace:0,victory:.0265},5:{pace:0,victory:.0092}},patience:{from:1,grow:0,most:.5,debt:5}},plain:true},
 'C · B і терпіння':{profile:'development',rules:{kinds:{3:{pace:0,victory:.0675},4:{pace:0,victory:.0265},5:{pace:0,victory:.0092}}},plain:true},
 'D · час праці, перемога й терпіння':{profile:'development'},
 'release · як є':{profile:'release'},
 'release · з каналом ×0,6':{profile:'release',fortune:.6}
}
const RUN=`
 var pool=lv=>mobs.filter(u=>!u.bell&&!u.silver&&!u.crowned&&spoilsLevel(u)>=lv-3),names0=JSON.stringify(fortuneRules),release0={...lootProfiles.release}
 var play=(m,lv,difficulty,rate,hours)=>{
  Object.assign(fortuneRules,JSON.parse(names0));for(const k in m.rules||{})fortuneRules[k]=m.rules[k]
  for(const k of Object.keys(lootProfiles.release))delete lootProfiles.release[k];Object.assign(lootProfiles.release,release0,m.fortune?{fortune:m.fortune,quality:[50,30,20,0,0,0]}:{})
  lootSettings.profile=m.profile;Object.assign(s,{lv,difficulty,k:99,fortune:[0,0,0],bag:[],storage:[],eq:[null,null,null,null,null,null,makeBelt()],potions:[]});pendingDrops.length=0
  for(const u of mobs)fitFoe(u,true)
  const prey=pool(lv),all={items:0,q:[0,0,0,0,0,0]},gaps={3:[],4:[],5:[]},last={3:0,4:0,5:0},own=new Set;let t=0,set=null,copies=0,pieces4=0
  while(t<hours*3600){
   const step=-Math.log(1-rand())*3600/rate;t+=step;toil=Math.min(fortuneRules.pause,step*.85);const u=prey[Math.floor(rand()*prey.length)]
   let list;if(m.old){list=[enemyReward(u)];toil=0}else list=[...lootFrom(u),...(lootProfiles[m.profile].fortune?fortuneFrom(u):[])].filter(o=>o&&!o.belt)
   for(const o of list){all.items++;all.q[o.q]++
    if(o.q>2){gaps[o.q].push((t-last[o.q])/3600);last[o.q]=t}
    if(o.q===4){pieces4++;const key=o.set+'/'+o.j;if(own.has(key))copies++;else{own.add(key);s.storage.push(o)}
     if(set==null&&[0,1,2,3,4,5].every(j=>own.has(o.set+'/'+j)))set=t/3600
     if(own.size===24){own.clear();s.storage=[]}}}}
  lootSettings.profile='development'
  return {items:all.items/hours,q:all.q.map(n=>n/hours),gaps,set,copies:pieces4?copies/pieces4:0}}`
if(require.main===module){
 const hours=+arg('hours',300),g=game(),rows=[];g(RUN)
 const top=(l,p)=>{const v=l.slice().sort((a,b)=>a-b);return v.length?v[Math.min(v.length-1,Math.floor(v.length*p))]:null}
 for(const [model,m] of Object.entries(MODELS))for(const lv of [3,12,20,30])for(const difficulty of [0,2])for(const rate of [40,80,160,320,640]){
  if(difficulty&&![160].includes(rate))continue
  g.reseed(lv*10+difficulty);const r=g.json(`play(${JSON.stringify(m)},${lv},${difficulty},${rate},${hours})`),sets=[];for(let i=0;i<12;i++){g.reseed(500+i);sets.push(g.json(`play(${JSON.stringify(m)},${lv},${difficulty},${rate},60)`).set)}
  rows.push({model,lv,difficulty,rate,items:round(r.items,1),epic:round(r.q[3]),set:round(r.q[4]),unique:round(r.q[5]),copies:round(r.copies),
   drought:Object.fromEntries([3,4,5].map(q=>[q,{half:round(top(r.gaps[q],.5)),p95:round(top(r.gaps[q],.95)),most:round(top(r.gaps[q],1))}])),firstSet:round(middle(sets.map(x=>x??60)),1),firstSetWorst:round(Math.max(...sets.map(x=>x??60)),1)})}
 write('core11/fortune.json',{hours,rows})
}
module.exports={MODELS,RUN}
