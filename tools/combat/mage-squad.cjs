// The troll mage and his guard in the real caves. node tools/combat/mage-squad.cjs [--n 12] [--part 0/2] [--out f.json]
const {load,seeded}=require('../../tests/runtime.js'),fs=require('node:fs')
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const LEVELS=[10,15,20,25,30,40],WAYS={
 'фронт, найближчий':[0,-800,false],'фронт, до мага':[0,-800,true],
 'бічний хід, найближчий':[440,-950,false],'бічний хід, до мага':[440,-950,true]}
// plus: how many times the smith has worked on every piece; 'cap' for as many as he can.
function fight({lv,difficulty,quality,way,seed,plus=0}){
 const [x,y,mage]=WAYS[way],g=load({search:'?art=light&world=west&ux=hud&view=free&lv='+lv,random:seeded(seed*7919+13)})
 return JSON.parse(g(`(()=>{hide();crossing.paused=false;gain=()=>{};collectDrop=()=>{};s.quests={book:2};clearRubble();s.difficulty=${difficulty}
  for(const o of s.eq)if(o){o.q=${quality};o.n=Math.round(itemPower(s.lv)*rules.item.quality[${quality}]);if(${quality}<2)delete o.post;if(!${quality})delete o.pre;const k=${plus==='cap'?'forgeCap(o)':plus};if(k){o.plus=k;o.n+=k}}
  const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+40;passGate(2);hide()
  const squad=mobs.filter(m=>m.band==='trolls'),boss=squad[0];for(const m of mobs)if(!squad.includes(m))m.dead=1e6
  hero.x=${x};hero.y=${y};hero.hp=calc().hp;hero.spawn=0;let t=0,low=1,raised=0,mageAt=0,after=0
  const real=chant;chant=dt=>{const a=squad.filter(m=>m.dead).length;real(dt);if(squad.filter(m=>m.dead).length<a){raised++;if(boss.dead)after++}}
  while(!hero.dead&&t<240&&squad.some(m=>!m.dead)){
   const near=squad.filter(m=>!m.dead).sort((a,b)=>D(a.x-hero.x,a.y-hero.y)-D(b.x-hero.x,b.y-hero.y))[0],to=${mage}&&!boss.dead?boss:near
   // The corridor and the side door first, then straight at the target.
   const p=hero.y>-860&&hero.x<60?{x:0,y:-890}:hero.x>335?{x:300,y:-950}:to,l=D(p.x-hero.x,p.y-hero.y)
   joy=l>(p===to?58:6)?{dx:(p.x-hero.x)/l*37,dy:(p.y-hero.y)/l*37}:null
   tick(1/30);t+=1/30;low=Math.min(low,hero.hp/calc().hp);if(boss.dead&&!mageAt)mageAt=t}
  return JSON.stringify({win:!hero.dead&&squad.every(m=>m.dead),t,low,raised,after,mageAt,wear:s.eq.reduce((n,o)=>n+(o.wear||0),0)/6})})()`))
}
if(require.main===module){
 const n=+arg('n',12),[part,parts]=arg('part','0/1').split('/').map(Number),rows=[];let i=0
 for(const lv of LEVELS)for(const difficulty of [0,1,2])for(const quality of [0,2,4])for(const way in WAYS){
  if(i++%parts!==part)continue
  const runs=Array.from({length:n},(_,k)=>fight({lv,difficulty,quality,way,seed:k})),avg=k=>+(runs.reduce((a,r)=>a+r[k],0)/n).toFixed(2)
  rows.push({lv,difficulty,quality,way,wins:runs.filter(r=>r.win).length,n,t:avg('t'),low:avg('low'),raised:avg('raised'),after:runs.reduce((a,r)=>a+r.after,0),wear:avg('wear')})
 }
 fs.writeFileSync(arg('out','mage.json'),JSON.stringify(rows))
}
module.exports={fight,WAYS,LEVELS}
