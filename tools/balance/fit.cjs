'use strict'
// Квадратична апроксимація a+b(x−1)+c(x−1)² за найменшою відносною похибкою.
function solve(xs,ys){
  const m=[[0,0,0],[0,0,0],[0,0,0]],v=[0,0,0]
  xs.forEach((x,i)=>{const b=[1,x-1,(x-1)**2].map(t=>t/ys[i]);for(let r=0;r<3;r++){v[r]+=b[r];for(let c=0;c<3;c++)m[r][c]+=b[r]*b[c]}})
  const det=a=>a[0][0]*(a[1][1]*a[2][2]-a[1][2]*a[2][1])-a[0][1]*(a[1][0]*a[2][2]-a[1][2]*a[2][0])+a[0][2]*(a[1][0]*a[2][1]-a[1][1]*a[2][0])
  return [0,1,2].map(k=>det(m.map((r,i)=>r.map((x,j)=>j===k?v[i]:x)))/det(m))
}
module.exports={solve}
