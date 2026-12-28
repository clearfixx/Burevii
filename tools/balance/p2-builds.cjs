'use strict'
const model=require('./p2-model.cjs'),{allocate,points}=require('./builds.cjs'),K=require('./p2-calibrate.cjs')
// Міць, Статура, Вправність, Пильність, Стійкість, Воля. Вампіризм у P2 — вибір речей, а не очок.
const BUILDS={
  'Універсал':[1,1,1,1,1,1],'Берсерк':[.6,.2,.2,0,0,0],'Дуеліст':[.25,.1,.5,.15,0,0],
  'Критовик':[.25,.1,.15,.5,0,0],'Страж':[.25,.3,0,0,.45,0],'Незламний':[.3,.2,.1,0,0,.4],'Велет':[.35,.45,0,0,0,.2]
}
const alloc=(name,lv)=>allocate(points(lv),BUILDS[name])
const item=(j,q,lv,pre,post,P=model.PARAMS)=>({j,q,n:Math.round(model.power(lv,P)*P.power.quality[q]),level:lv,...(q&&q!==5?{pre}:{}),...(q>=2&&q!==5?{post}:{})})
// Найкраще спорядження за індексом: перебір якості (епічна, комплектна, унікальна) та властивостей по комірках.
// Значення n — середнє для якості; комплект зберігається, коли його бонуси вигідніші.
function best(name,lv,{area=lv,quality=[3,4,5],P=model.PARAMS}={}){
  const a=alloc(name,lv),raw={...P,raw:true}
  const value=eq=>K.score(raw,{lv,a,eq},area)
  let top=null
  for(const start of quality){
    let eq=[0,1,2,3,4,5].map(j=>item(j,start,lv,model.options(P.prefixSlots,j)[0],model.options(P.suffixSlots,j)[0],P)),v=value(eq)
    for(let better=true;better;){
      better=false
      for(let j=0;j<6;j++)for(const q of quality)for(const pre of q===5?[null]:model.options(P.prefixSlots,j))for(const post of q===5?[null]:model.options(P.suffixSlots,j)){
        const e=eq.slice();e[j]=item(j,q,lv,pre,post,P);const x=value(e)
        if(x>v+1e-9){v=x;eq=e;better=true}
      }
    }
    if(!top||v>top.v)top={v,eq}
  }
  return {lv,a,eq:top.eq}
}
const typical=(name,lv,P)=>({lv,a:alloc(name,lv),...K.typical(lv,P)})
module.exports={BUILDS,alloc,item,best,typical}
