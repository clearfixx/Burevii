// What forging beyond three steps does to a fight, and what happens at the edges of every stat.
// node tools/combat/forge-audit.cjs [--squad 0/2 --out f.json]
const {load,seeded}=require('../../tests/runtime.js'),{fight}=require('./mage-squad.cjs'),fs=require('node:fs')
const PLUS=[0,3,'cap'],arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const dress=`(lv,q,plus)=>{const spread=previewHero(lv,0);s.lv=lv;s.a=spread.a;s.skills=lv>1?{axe:Math.ceil((lv-1)/2),stamina:Math.max(1,Math.floor((lv-1)/2))}:{};
 s.eq=[0,1,2,3,4,5].map(j=>{const o={j,q,n:Math.max(1,Math.round(itemPower(lv)*rules.item.quality[q])),level:lv,pre:[4,3,3,4,0,3][j],post:[4,1,1,1,0,1][j],...(q===4?{set:0}:{})},k=plus==='cap'?forgeCap(o):plus;if(k){o.plus=k;o.n+=k}return o})}`
function sheet(lv,q,plus){
 const g=load({search:'?art=light&world=west&ux=hud&view=free&lv='+lv,random:seeded(1)})
 return JSON.parse(g(`(${dress})(${lv},${q},${JSON.stringify(plus)});JSON.stringify({...calc(),cap:forgeCap(s.eq[0])})`))
}
// Every edge: one attribute at the honest limit, all at the workshop limit, best and broken gear, one side of every ratio at a time.
function edges(){
 const g=load({search:'?journey=1',random:seeded(1)});g('hide()')
 return JSON.parse(g(`(()=>{const bad=[],top={},low={};let n=0
  const spreads=[[0,0,0,0,0,0],...[0,1,2,3,4,5].map(i=>[0,1,2,3,4,5].map(j=>i===j?177:0)),...[0,1,2,3,4,5].map(i=>[0,1,2,3,4,5].map(j=>i===j?999:0)),[30,30,30,29,29,29],[999,999,999,999,999,999]]
  const fits=(list,j,q)=>[null,...affixFits(list,j,q)]
  const suits=[Array(6).fill(null)]
  for(const lv of [1,30,60])for(const set of [null,0,1,2,3])for(const wear of [0,100])for(const plus of [0,9])for(let k=0;k<6;k++)suits.push([0,1,2,3,4,5].map(j=>{
   const q=set==null?3:4,p=fits(prefix,j,q),x=fits(suffix,j,q);return {j,q:set==null?3:4,...(set==null?{}:{set}),level:lv,ilvl:Math.min(100,lv+7),n:Math.round(itemPower(lv+7)*1.18*1.15)+plus,plus,wear,pre:p[k%p.length]??undefined,post:x[k%x.length]??undefined}}))
  for(const lv of [1,60])suits.push([0,1,2,3,4,5].map(j=>({j,q:5,level:lv,n:Math.round(itemPower(lv+7)*1.25*1.15)+9,...(j===4?{storm:true}:{})})))
  suits.push([0,1,2,3,4,5].map(j=>({j,q:5,level:60,n:99999})))
  const foes=Object.keys(foeKeys)
  for(const lv of [1,10,60])for(const a of spreads)for(const eq of suits){n++
   const was=s;s={...s,lv,a,eq,skills:lv===60?{axe:100,sword:100,parry:100,stamina:100,recovery:100}:{}};const v=calc()
   for(const k in v){top[k]=Math.max(top[k]??-Infinity,v[k]);low[k]=Math.min(low[k]??Infinity,v[k]);if(!Number.isFinite(v[k])||v[k]<0)bad.push([k,v[k],lv,a.join()])}
   if(v.hp<1||v.armor>75||v.dodge>55||v.block>60||v.crit>60+20||v.pierce>60||v.rate>2.5||v.leech>rules.leechCap)bad.push(['limit',lv,a.join(),JSON.stringify(v)])
   if(n%7===0)for(const z of [0,4])for(const name of foes){const f=foeStats(foeKeys[name],lv,z);for(const x of [strikeDamage(v,f,false),strikeDamage(v,f,true),takenDamage(v,f,false),takenDamage(v,f,true),evasion(v,f)])if(!Number.isFinite(x)||x<0)bad.push(['fight',name,x])}
   s=was}
  return JSON.stringify({n,bad:bad.slice(0,5),count:bad.length,top,low})})()`))
}
module.exports={sheet,edges,PLUS,dress}
if(require.main===module){
 if(process.argv.includes('--squad')){
  const [part,parts]=arg('squad','0/1').split('/').map(Number),rows=[];let i=0
  for(const lv of [10,15,20,25,30])for(const difficulty of [0,1,2])for(const quality of [2,4])for(const way of lv===10?['фронт, найближчий','фронт, до мага','бічний хід, найближчий','бічний хід, до мага']:['фронт, найближчий'])for(const plus of PLUS){
   if(i++%parts!==part)continue
   const runs=Array.from({length:12},(_,seed)=>fight({lv,difficulty,quality,way,seed,plus}));rows.push({lv,difficulty,quality,way,plus,wins:runs.filter(r=>r.win).length,t:runs.reduce((n,r)=>n+r.t,0)/12,low:runs.reduce((n,r)=>n+r.low,0)/12})
  }
  fs.writeFileSync(arg('out','squad.json'),JSON.stringify(rows))
 }else{
  for(const q of [2,4])for(const lv of [1,10,20,30,40,60]){const [a,b,c]=PLUS.map(p=>sheet(lv,q,p)),pc=(k,x,y)=>((y[k]/x[k]-1)*100).toFixed(1)+'%';console.log(q,lv,'cap',c.cap,'| +3→cap: atk',pc('atk',b,c),'hp',pc('hp',b,c),'crit',(c.crit-b.crit).toFixed(1),'block',(c.block-b.block).toFixed(1),'armor',(c.armor-b.armor).toFixed(1),'speed',pc('speed',b,c),'| 0→3: atk',pc('atk',a,b),'hp',pc('hp',a,b))}
  console.log(JSON.stringify(edges(),null,1))
 }
}
