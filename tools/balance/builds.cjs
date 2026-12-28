'use strict'
const ATTRS=['Міць','Статура','Вправність','Пильність','Стійкість','Воля']
// Частки очок: Міць, Статура, Вправність, Пильність, Стійкість, Воля.
const BUILDS={
  'Універсал':[1,1,1,1,1,1],'Берсерк':[.6,.2,.2,0,0,0],'Дуеліст':[.25,.1,.5,.15,0,0],
  'Критовик':[.25,.1,.15,.5,0,0],'Страж':[.25,.3,0,0,.45,0],'Кровопивця':[.3,.1,.2,0,0,.4],'Велет':[.35,.45,0,0,0,.2]
}
const PURE=Object.fromEntries(ATTRS.map((n,i)=>['Лише '+n,ATTRS.map((_,k)=>+(k===i))]))
function allocate(points,weights){
  const total=weights.reduce((a,b)=>a+b,0),raw=weights.map(w=>w/total*points),a=raw.map(Math.floor)
  const order=raw.map((x,i)=>[x-a[i],i]).sort((x,y)=>y[0]-x[0]||x[1]-y[1])
  for(let i=0,left=points-a.reduce((x,y)=>x+y,0);i<left;i++)a[order[i][1]]++
  return a
}
// Однакове нейтральне спорядження без властивостей, щоб порівнювати самі характеристики.
function gear(model,lv,q=1,{pre,post}={}){
  return Array.from({length:6},(_,j)=>({j,q,n:model.id==='current'?Math.round(3+q*2+1.5+Math.floor(lv/2)):Math.round(model.power(lv)*model.PARAMS.power.quality[q]),level:lv,pre,post}))
}
const points=lv=>3*(lv-1)
const make=(model,weights,lv,options)=>({lv,a:allocate(points(lv),weights),eq:options?.naked?[]:gear(model,lv,options?.q,options)})
module.exports={ATTRS,BUILDS,PURE,allocate,gear,points,make}
