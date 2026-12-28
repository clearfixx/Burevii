'use strict'
// Відтворюваний генератор sfc32 із незалежними іменованими потоками.
function hash(text){
  let h=0x811c9dc5
  for(const ch of String(text)){h^=ch.codePointAt(0);h=Math.imul(h,0x01000193)}
  h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35)
  return (h^h>>>16)>>>0
}
function createRng(seed){
  let a=hash(seed+'|a'),b=hash(seed+'|b'),c=hash(seed+'|c'),d=1
  const next=()=>{
    const t=(a+b|0)+d|0
    d=d+1|0;a=b^b>>>9;b=c+(c<<3)|0;c=c<<21|c>>>11;c=c+t|0
    return (t>>>0)/4294967296
  }
  for(let i=0;i<16;i++)next()
  next.fork=name=>createRng(seed+'/'+name)
  return next
}
module.exports={createRng}
