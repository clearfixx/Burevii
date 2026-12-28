'use strict'
// Виводить коефіцієнти моделі P1 з цільових умов. Запуск: node tools/balance/calibrate.cjs
const model=require('./proposed-model.cjs')
const {expected,duelIndex}=require('./combat.cjs')
const {gear,allocate,points}=require('./builds.cjs')
// specialist: логарифм індексу білда, що вклав половину очок рівня 30 в одну характеристику,
// відносно героя без очок. Однакове значення для всіх шести і є умовою рівноцінності.
const TARGET={level:30,specialist:.42,step:5,affix:.02,uniqueFactor:2}
const LEVELS=[1,5,10,15,20,25,30,35,40,45,50,55,60]
const withParams=P=>({...model,hero:b=>model.hero(b,{...P,raw:true})})
const even=lv=>allocate(points(lv),[1,1,1,1,1,1])
function solve3(m,v){ // метод Крамера
  const det=a=>a[0][0]*(a[1][1]*a[2][2]-a[1][2]*a[2][1])-a[0][1]*(a[1][0]*a[2][2]-a[1][2]*a[2][0])+a[0][2]*(a[1][0]*a[2][1]-a[1][1]*a[2][0])
  return [0,1,2].map(k=>det(m.map((r,i)=>r.map((x,j)=>j===k?v[i]:x)))/det(m))
}
// Квадратична апроксимація за найменшою ВІДНОСНОЮ похибкою.
function fit(xs,ys){
  const m=[[0,0,0],[0,0,0],[0,0,0]],v=[0,0,0]
  xs.forEach((x,i)=>{const b=[1,x-1,(x-1)**2].map(t=>t/ys[i]);for(let r=0;r<3;r++){v[r]+=b[r];for(let c=0;c<3;c++)m[r][c]+=b[r]*b[c]}})
  return solve3(m,v)
}
function curves(P){
  const M=withParams(P),off=[],def=[]
  for(const lv of LEVELS){
    const s=M.hero({lv,a:even(lv),eq:gear(model,lv,1)})
    const dummy={hp:1e6,atk:1e4,armor:0,lv}
    const e=expected(M,s,dummy)
    off.push(e.dps);def.push(e.ehp)
  }
  return {offence:fit(LEVELS,off),defence:fit(LEVELS,def),off,def}
}
function gain(P,change,lv=TARGET.level){
  // Середній логарифмічний приріст проти звичайного, елітного ворога та боса.
  const M=withParams(P),a=even(lv),eq=gear(model,lv,1),s=M.hero({lv,a,eq}),t=M.hero(change({lv,a:a.slice(),eq,extra:[]}))
  return ['boar','leader','guardian'].reduce((sum,key)=>{
    const f=model.foe(key,lv,P)
    return sum+Math.log(duelIndex(M,t,f)/duelIndex(M,s,f))/3
  },0)
}
const zeroPoints=b=>{b.a=[0,0,0,0,0,0];return b}
const specialist=i=>b=>{
  const total=points(b.lv),rest=allocate(total-Math.round(total/2),[0,1,2,3,4,5].map(k=>+(k!==i)))
  rest[i]=Math.round(total/2);b.a=rest;return b
}
const worth=(P,i)=>gain(P,specialist(i))-gain(P,zeroPoints)
const addPoints=i=>b=>{b.a[i]+=TARGET.step;return b}
const addStat=(stat,n)=>b=>{b.extra.push({stat,n});return b}
function calibrate(start=model.PARAMS){
  const P=JSON.parse(JSON.stringify(start))
  const knobs=[['might','mightPen'],['vigor'],['dex'],['percep','percepPower'],['resist','resistBlock'],['will','willRegen']]
  for(let pass=0;pass<120;pass++){
    Object.assign(P,(({offence,defence})=>({offence,defence}))(curves(P)))
    knobs.forEach((names,i)=>{
      const k=Math.max(.5,Math.min(2,TARGET.specialist/Math.max(1e-6,worth(P,i))))**1.2
      for(const n of names)P[n]*=k
    })
  }
  const affix=(stat,start,goal)=>{let lo=0,hi=start;while(gain(P,addStat(stat,hi))<goal&&hi<1e5)hi*=2
    for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(gain(P,addStat(stat,mid))<goal)lo=mid;else hi=mid}return hi}
  const values={}
  for(const s of ['armor','atk','hp','crit','regen','pierce','power','leech','block'])
    values[s]={affix:affix(s,1,TARGET.affix),unique:affix(s,1,TARGET.affix*TARGET.uniqueFactor)}
  return {P,values,curves:curves(P),gains:knobs.map((_,i)=>gain(P,addPoints(i))/TARGET.step),worth:knobs.map((_,i)=>worth(P,i))}
}
module.exports={calibrate,specialist,worth,curves,gain,addPoints,addStat,TARGET,LEVELS,even,withParams}
if(require.main===module){
  const {P,values,gains,worth,curves:c}=calibrate()
  const keys=['might','mightPen','vigor','dex','percep','percepPower','resist','resistBlock','will','willRegen','offence','defence']
  console.log(Object.fromEntries(keys.map(k=>[k,P[k]])))
  console.log('приріст за очко, %',gains.map(x=>(x*100).toFixed(3)))
  console.log('ln індексу спеціалістів',worth.map(x=>x.toFixed(3)))
  console.log('властивості (рівень 30)',values)
  LEVELS.forEach((l,i)=>console.log(l,c.off[i].toFixed(1),model.poly(P.offence,l).toFixed(1),c.def[i].toFixed(0),model.poly(P.defence,l).toFixed(0)))
}
