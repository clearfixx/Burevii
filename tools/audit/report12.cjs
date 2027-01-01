// CORE-12A. Tables of docs/BOSS_HUNT_MODEL.md from docs/data/core12 and the careers of CORE-11F+. node tools/audit/report12.cjs [--show]
const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'../../docs'),data=f=>JSON.parse(fs.readFileSync(path.join(root,'data',f),'utf8'))
const {middle}=require('./common.cjs'),M=data('core12/model.json'),T=data('core12/trips.json'),C=data('core11/careers-plus.json').filter(r=>r.name==='release ×0,6')
const f=(x,n=1)=>x==null||!Number.isFinite(x)?'—':x.toFixed(n).replace('.',','),pc=(x,n=0)=>f(x*100,n)+' %'
const table=(head,rows)=>['| '+head.join(' | ')+' |','|'+head.map((_,i)=>i?'---:':'---').join('|')+'|',...rows.map(r=>'| '+r.join(' | ')+' |')].join('\n')
// From one victory to the next: the respawn and the road to the boss, for a hero of his land with rare things on the first difficulty.
const LAND={'Сиволап':15,'Дзвонар':27},trip=(name,o={})=>T.rows.find(r=>r.name===name&&r.lv===(o.lv||LAND[name])&&r.gear===(o.gear||1)&&r.difficulty===(o.difficulty||0)&&r.mode===(o.mode||'pass'))
const road=middle(Object.keys(LAND).map(n=>trip(n).reach.median))/60,cycle=t=>(t+road)/60,hours=(n,t)=>(n-1)*cycle(t)
const PLAIN='без захисту',BEST='зростання шансу й другий погляд',row=(guard,p)=>M.rows.find(r=>r.guard===guard&&r.p===p),heads=M.chance.map(p=>pc(p))
const grid=(guard,show)=>table(['Відродження',...heads],M.respawn.map(t=>[t+' хв',...M.chance.map(p=>show(row(guard,p),t))]))
const mark=lv=>middle(C.map(r=>(r.marks[lv]-r.marks[15])/3600))
// Chance to have it within so many victories: by throwing again with the rule of the model.
const {throwsOf,GUARDS}=require('./hunt.cjs'),{seeded}=require('./common.cjs'),PATIENCE={from:.35,grow:.918,most:.5,debt:5},cache={}
const sample=(guard,p)=>cache[guard+p]??=(()=>{const r=seeded(4242);for(let i=0;i<9;i++)r();return Array.from({length:20000},()=>throwsOf(p,GUARDS[guard],r,PATIENCE))})()
const within=(guard,p,k,n)=>sample(guard,p).filter(r=>r[k]<=n).length/20000
const band=(b,g)=>middle(C.map(r=>g(r.bands[b])/(r.bands[b].time/3600)))
const OUT={
 first:()=>grid(PLAIN,(r,t)=>`${f(hours(r.first.median,t))} · ${f(hours(r.first.p95,t))}`),
 victories:()=>table(['Шанс','У середньому','Медіана','95 % гравців','99 % гравців','Три різні: у середньому','Три різні: медіана','Три різні: 95 %'],M.chance.map(p=>{const r=row(PLAIN,p);return [pc(p),f(r.exact.mean),r.exact.median,r.exact.p95,r.first.p99,f(r.exact.all),r.all.median,r.all.p95]})),
 all:()=>grid(PLAIN,(r,t)=>`${f(hours(r.all.median,t))} · ${f(hours(r.all.p95,t))}`),
 guards:()=>table(['Захист, шанс 15 %','Перша: медіана · 95 % · 99 % перемог','Три: медіана · 95 % перемог','Друга річ — повтор','Зайвих до повного набору'],[...new Set(M.rows.map(r=>r.guard))].map(g=>{const r=row(g,.15);return [g,`${r.first.median} · ${r.first.p95} · ${r.first.p99}`,`${r.all.median} · ${r.all.p95}`,pc(r.secondIsCopy),f(r.copies)]})),
 bestFirst:()=>grid(BEST,(r,t)=>`${f(hours(r.first.median,t))} · ${f(hours(r.first.p95,t))}`),
 bestAll:()=>grid(BEST,(r,t)=>`${f(hours(r.all.median,t))} · ${f(hours(r.all.p95,t))}`),
 window:()=>table(['Відродження · перемог у вікні',...heads],M.respawn.map(t=>{const n=1+Math.floor(mark(28)/cycle(t));return [`${t} хв · ${n}`,...M.chance.map(p=>pc(within(BEST,p,'first',n))+' · '+pc(within(BEST,p,'all',n)))]})),
 farm:()=>table(['Полювання на обох, за годину',...M.respawn.map(t=>t+' хв'),'Звичайна гра, 15–20','Звичайна гра, 25–30'],(()=>{const names=Object.keys(LAND),loot=n=>T.loot.find(l=>l.name===n&&l.lv===LAND[n]&&l.profile==='release'),both=(g,t)=>names.reduce((x,n)=>x+g(n),0)/cycle(t),Q=[0,0,.65,.25,.02,.08]
  return [['Перемог над босами',...M.respawn.map(t=>f(2/cycle(t))),'—','—'],['Золото: монети й продаж',...M.respawn.map(t=>f(both(n=>trip(n).bossCoins.median+loot(n).value,t),0)),f(band(15,b=>b.coins+b.sold),0),f(band(25,b=>b.coins+b.sold),0)],
   ['Досвід',...M.respawn.map(t=>f(both(n=>trip(n).bossXp.median,t),0)),f(middle(C.map(r=>need(15,20)/((r.marks[20]-r.marks[15])/3600))),0),f(middle(C.map(r=>need(25,30)/((r.marks[30]-r.marks[25])/3600))),0)],
   ...[['Епічних',3],['Комплектних',4],['Унікальних',5]].map(([name,q])=>[name+', якщо таблиця першої перемоги діє щоразу',...M.respawn.map(t=>f(both(()=>Q[q],t),2)),f(band(15,b=>b.q[q]),2),f(band(25,b=>b.q[q]),2)])]})()),
 roads:()=>table(['Бос · рівень героя','Рівень боса','Дорога до нього, с','Бій, с','Бій на «Буревії», с','Досвід, частка рівня','Монети','Рівень речі'],Object.keys(LAND).flatMap(n=>[...new Set(T.rows.filter(r=>r.name===n).map(r=>r.lv))].map(lv=>{const r=trip(n,{lv}),h=trip(n,{lv,difficulty:2});return [n+' · '+lv,r.bossLevel??'—',f(r.reach?.median,0),f(r.fight?.median,0),h.won?f(h.fight.median,0)+(h.died?` (${h.won} з ${h.n})`:''):'не здолав',pc(r.bossXp?.median/r.need,1),f(r.bossCoins?.median,0),T.loot.find(l=>l.name===n&&l.lv===lv&&l.profile==='release').level]})))
}
const game=require('./common.cjs').game(),need=(a,b)=>game(`(()=>{let n=0;for(let i=${a};i<${b};i++)n+=experience(i);return n})()`)
const file=path.join(root,'BOSS_HUNT_MODEL.md')
if(fs.existsSync(file))fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/<!--t:(\w+)-->[\s\S]*?<!--\/t-->/g,(_,n)=>`<!--t:${n}-->\n${OUT[n]()}\n<!--/t-->`))
if(process.argv.includes('--show')){console.log('road min',road,'window h',mark(28));for(const n in OUT)console.log('\n'+n+'\n'+OUT[n]())}
