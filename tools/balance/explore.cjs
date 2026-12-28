'use strict'
// Пошук по простору розподілів: чи є домінантний білд і скільки життєздатних.
const {duelIndex,expected}=require('./combat.cjs')
const {allocate,gear,points}=require('./builds.cjs')
function score(model,lv,a,key,P){
  const b={lv,a,eq:gear(model,lv,1)},s=P?model.hero(b,P):model.hero(b)
  return duelIndex(model,s,P?model.foe(key,lv,P):model.foe(key,lv))
}
function dirichlet(rng,alpha=.5){
  // alpha=0,5: сума квадратів нормальних величин дає і вузькі, і широкі білди.
  const w=Array.from({length:6},()=>{const z=Math.sqrt(-2*Math.log(1-rng()))*Math.cos(2*Math.PI*rng());return z*z})
  return w
}
function climb(f,start,total){
  let a=start.slice(),best=f(a)
  for(let step=Math.max(1,Math.floor(total/8));step>=1;step=step>1?Math.floor(step/2):0){
    for(let improved=true;improved;){
      improved=false
      for(let i=0;i<6;i++)for(let j=0;j<6;j++)if(i!==j&&a[i]>=step){
        const b=a.slice();b[i]-=step;b[j]+=step
        const v=f(b);if(v>best+1e-9){best=v;a=b;improved=true}
      }
    }
  }
  return {a,best}
}
function explore(model,lv,key,rng,n=3000,P){
  const total=points(lv),f=a=>score(model,lv,a,key,P)
  const samples=[]
  for(let i=0;i<n;i++){const a=allocate(total,dirichlet(rng));samples.push({a,v:f(a)})}
  samples.sort((x,y)=>y.v-x.v)
  let top={best:-1}
  for(const s of samples.slice(0,6)){const r=climb(f,s.a,total);if(r.best>top.best)top=r}
  const near=samples.filter(s=>s.v>=.85*top.best)
  const lead=[0,0,0,0,0,0];for(const s of near)lead[s.a.indexOf(Math.max(...s.a))]++
  return {lv,key,optimum:top.a,best:top.best,even:f(allocate(total,[1,1,1,1,1,1]))/top.best,
    none:f([0,0,0,0,0,0])/top.best,viable:near.length/n,leads:lead.map(x=>x/n),median:samples[n>>1].v/top.best}
}
module.exports={explore,score}
