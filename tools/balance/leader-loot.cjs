'use strict'
// Сивогрив: чинна босова таблиця проти окремої. Решта правил гри не змінюється.
const current=require('./current-model.cjs'),proposed=require('./proposed-model.cjs')
const {session,ENCOUNTERS}=require('./progression.cjs'),{BUILDS}=require('./builds.cjs')
const TABLES={
  'Чинна (босова)':null,
  'Проміжна':[.10,.35,.35,.14,.05,.01],
  'Елітна P1':proposed.PARAMS.drop.tables.elite
}
function pick(r,table){for(let q=5;q>0;q--){if(r<table[q])return q;r-=table[q]}return 0}
// Та сама формула n, рівня й властивостей, що в roll() гри; змінюється лише вибір якості.
function rollWith(table,rng,o){
  if(!table||o.firstKill||o.foe?.key!=='leader')return current.roll(rng,o)
  const q=pick(rng(),table),j=Math.floor(rng()*6)
  const x={j,q,n:3+q*2+Math.floor(rng()*4)+Math.floor(o.lv/2),level:Math.max(1,o.lv-1,q-1),stat:[0,1,4,2,5,3][j],min:Math.max(0,q-2)}
  if(q&&q!==5)x.pre=Math.floor(rng()*4)
  if(q>=2&&q!==5)x.post=Math.floor(rng()*4)
  return x
}
const variant=table=>({...current,roll:(rng,o)=>rollWith(table,rng,o)})
const ROUTES={'Лише зграя':ENCOUNTERS.filter(k=>k[0]==='leader'),'Увесь маршрут':undefined}
// Квантиль за цензурованих даних: null означає «не сталося за горизонт».
function quantile(times,p){const v=times.map(t=>t??Infinity).sort((a,b)=>a-b)[Math.min(times.length-1,Math.floor(p*times.length))];return isFinite(v)?v/3600:null}
function farm({table,route,hours,runs,rng,decision=4,build='Універсал',startLevel=10}){
  const model=variant(TABLES[table]),first=[],firstLeader=[],kills=[],per={unique:0,set:0,leader:0,drops:0}
  for(let i=0;i<runs;i++){
    let any=null,leader=null,k=0
    session(model,BUILDS[build],rng.fork(i),{hours,marks:[],startLevel,decision,encounters:ROUTES[route],onDrop(t,f,o){
      if(t>hours*3600)return
      per.drops++
      if(f.key==='leader'){k++;per.leader++}
      if(o.q===5){per.unique++;any??=t;if(f.key==='leader')leader??=t}
      if(o.q===4)per.set++
    }})
    first.push(any);firstLeader.push(leader);kills.push(k)
  }
  const q=v=>({p10:quantile(v,.1),median:quantile(v,.5),p90:quantile(v,.9),min:quantile(v,0),max:quantile(v,1),reached:v.filter(x=>x!==null).length/v.length})
  const h=hours*runs
  return {table,route,decision,hours,runs,any:q(first),leader:q(firstLeader),leaderPerHour:per.leader/h,uniquePerHour:per.unique/h,setPerHour:per.set/h,dropsPerHour:per.drops/h}
}
function compare({runs=400,hours=10,rng}){
  const rows=[]
  for(const route of Object.keys(ROUTES))for(const table of Object.keys(TABLES))rows.push(farm({table,route,hours,runs,rng:rng.fork([route,table].join())}))
  for(const decision of [0,8])for(const table of Object.keys(TABLES))rows.push(farm({table,route:'Лише зграя',hours,runs,decision,rng:rng.fork([decision,table].join())}))
  return rows
}
module.exports={TABLES,ROUTES,rollWith,variant,farm,compare,quantile}
