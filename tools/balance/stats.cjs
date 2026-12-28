'use strict'
const Z95=1.959964
function summary(values){
  const n=values.length
  if(!n)return {n:0,mean:NaN,sd:NaN,ci:NaN,p10:NaN,p50:NaN,p90:NaN}
  const mean=values.reduce((a,b)=>a+b,0)/n
  const sd=n>1?Math.sqrt(values.reduce((a,b)=>a+(b-mean)**2,0)/(n-1)):0
  const sorted=Float64Array.from(values).sort()
  const q=p=>sorted[Math.min(n-1,Math.floor(p*n))]
  return {n,mean,sd,ci:Z95*sd/Math.sqrt(n),p10:q(.1),p50:q(.5),p90:q(.9)}
}
// Інтервал Вілсона коректний і поблизу 0 % та 100 %.
function wilson(k,n){
  const p=k/n,z2=Z95*Z95,den=1+z2/n
  const mid=(p+z2/(2*n))/den,half=Z95*Math.sqrt(p*(1-p)/n+z2/(4*n*n))/den
  return {p,lo:Math.max(0,mid-half),hi:Math.min(1,mid+half)}
}
// Найменша вибірка, за якої 95 % довірчий інтервал частки не ширший за ±margin.
const sampleSize=(margin,p=.5)=>Math.ceil(Z95*Z95*p*(1-p)/(margin*margin))
module.exports={summary,wilson,sampleSize}
