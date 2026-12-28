'use strict'
// Калібрування P2: рівноцінність характеристик проти одиночного ворога, боса І зграї.
const model=require('./p2-model.cjs'),{expected}=require('./combat.cjs')
const {allocate,points}=require('./builds.cjs'),{solve}=require('./fit.cjs')
const ENCOUNTERS={boar:['boar'],knight:['knight'],pack:['leader','wolf','wolf'],guardian:['guardian']}
const TARGET={level:30,specialist:.6}
const LEVELS=[1,5,10,15,20,25,30,35,40,45,50,55,60]
const even=lv=>allocate(points(lv),[1,1,1,1,1,1])
// Частка речей із властивостями у звичайного гравця: 0 на 1-му рівні, 80 % з 30-го.
const coverage=lv=>Math.min(.8,.8*(lv-1)/29)
// Типове спорядження: добротні речі та середнє від усіх можливих властивостей із цим покриттям.
function typical(lv,P=model.PARAMS){
  const eq=[],extra=[],k=model.affixScale(lv,P)*coverage(lv)
  for(let j=0;j<6;j++){
    eq.push({j,q:1,n:model.power(lv,P)*P.power.quality[1],level:lv})
    for(const [list,slots] of [[P.prefix,P.prefixSlots],[P.suffix,P.suffixSlots]]){
      const v=model.options(slots,j);for(const i of v)extra.push({stat:list[i][0],n:list[i][1]*k/v.length})
    }
  }
  return {eq,extra}
}
// Дуельний індекс для групи: у скільки разів можна посилити всіх ворогів одночасно.
function groupIndex(M,s,foes){
  const wins=k=>{
    const e=foes.map(f=>expected(M,s,{...f,hp:f.hp*k,atk:f.atk*k}));let loss=0,left=e.reduce((t,x)=>t+x.inRate,0)
    for(const x of e){loss+=Math.max(0,left-x.sustain)*x.ttk+x.extra;left-=x.inRate}
    return loss<s.hp
  }
  let lo=0,hi=1;while(wins(hi)&&hi<1e6){lo=hi;hi*=2}
  for(let i=0;i<45;i++){const mid=(lo+hi)/2;if(wins(mid))lo=mid;else hi=mid}
  return lo
}
const withParams=P=>({...model,hero:b=>model.hero(b,{...P,raw:true})})
const index=(P,b,enc,area=b.lv)=>groupIndex(model,model.hero(b,{...P,raw:true}),ENCOUNTERS[enc].map(k=>model.foe(k,area,P)))
const score=(P,b,area)=>Object.keys(ENCOUNTERS).reduce((t,e)=>t+Math.log(index(P,b,e,area)),0)/4
function curves(P){
  const M=withParams(P),off=[],def=[]
  for(const lv of LEVELS){
    const e=expected(M,M.hero({lv,a:even(lv),...typical(lv,P)}),{hp:1e6,atk:1e4,armor:0,lv})
    off.push(e.dps);def.push(e.ehp)
  }
  return {offence:solve(LEVELS,off),defence:solve(LEVELS,def),off,def}
}
function specialist(lv,i){
  const total=points(lv),a=allocate(total-Math.round(total/2),[0,1,2,3,4,5].map(k=>+(k!==i)))
  a[i]=Math.round(total/2);return a
}
const KNOBS=[['might'],['vigor'],['evade','evadePen','deft'],['percep','percepPower'],['resist','resistBlock'],['willRegen']]
function worth(P,i,lv=TARGET.level){
  const g=typical(lv,P);return score(P,{lv,a:specialist(lv,i),...g})-score(P,{lv,a:[0,0,0,0,0,0],...g})
}
function calibrate(start=model.PARAMS,passes=80){
  const P=JSON.parse(JSON.stringify(start))
  for(let n=0;n<passes;n++){
    const c=curves(P);P.offence=c.offence;P.defence=c.defence
    KNOBS.forEach((names,i)=>{const k=Math.max(.6,Math.min(1.6,TARGET.specialist/Math.max(1e-3,worth(P,i))));for(const x of names)P[x]*=k})
  }
  const c=curves(P);P.offence=c.offence;P.defence=c.defence
  return {P,curves:c,worth:KNOBS.map((_,i)=>worth(P,i))}
}
module.exports={calibrate,typical,coverage,groupIndex,index,score,curves,specialist,worth,even,ENCOUNTERS,TARGET,LEVELS,KNOBS}
if(require.main===module){
  const {P,curves:c,worth:w}=calibrate()
  console.log(KNOBS.flat().map(k=>k+' '+P[k].toFixed(3)).join('  '));console.log('рівноцінність',w.map(x=>x.toFixed(3)).join(' '))
  console.log('offence',c.offence.map(x=>+x.toPrecision(4)),'defence',c.defence.map(x=>+x.toPrecision(4)))
}
