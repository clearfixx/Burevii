// CORE-10. Tables of MINIBOSS_LOOT, RELEASE_LOOT_AUDIT, CAMPAIGN_READINESS and CORE_10_REPORT between the marks, from docs/data/core10.
const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'../../docs'),data=f=>JSON.parse(fs.readFileSync(path.join(root,'data/core10',f),'utf8'))
const {game,middle}=require('./common.cjs')
const R=data('release-loot.json').runs,A=fs.existsSync(path.join(root,'data/core10/campaign-readiness.json'))?data('campaign-readiness.json'):null
const f=(x,n=1)=>x==null||!Number.isFinite(x)?'—':x.toFixed(n).replace('.',','),pc=(x,n=0)=>x==null||!Number.isFinite(x)?'—':(x*100).toFixed(n).replace('.',',')+' %'
const table=(head,rows)=>['| '+head.join(' | ')+' |','|'+head.map((_,i)=>i?'---:':'---').join('|')+'|',...rows.map(r=>'| '+r.join(' | ')+' |')].join('\n')
const P=['development','release','proposal'],BANDS=[1,5,10,15,20,25],heads=BANDS.map(b=>b+'–'+({1:5,25:30}[b]||b+5)),of=(p,d=0)=>R.filter(r=>r.profile===p&&r.difficulty===d)
const ends=(v,n=1)=>{v=v.filter(x=>x!=null);return v.length?`${f(middle(v),n)} (${f(Math.min(...v),n)}…${f(Math.max(...v),n)})`:'—'}
const by=(p,b,g,d=0)=>middle(of(p,d).map(r=>r.bands[b]).filter(Boolean).map(g)),bands=(g,show,d=0)=>table(['Профіль',...heads],P.map(p=>[p,...BANDS.map(b=>show(by(p,b,g,d)))]))
const net=b=>(b.coins+b.sold-b.repair)/b.time*3600
// A first time that has not come in every run: how many times it has.
const firsts=(key,plain,d)=>p=>{const v=of(p,d).map(r=>(plain?r.firstPlain:r.first)[key]),got=v.filter(Boolean);return got.length?`${ends(got.map(x=>x.h))} год · рівень ${Math.round(middle(got.map(x=>x.lv)))}${got.length<v.length?` · ${got.length} з ${v.length}`:''}`:'не траплялося'}
const times=d=>table(['Подія',...P],[['Перша епічна','q3'],['Перша унікальна','q5'],['Перша частина комплекту','q4'],['Повний комплект, з докупівлею в Лади','set'],['Повний комплект лише зі здобичі','setByLuck'],['Рівень 30','end']].map(([n,k])=>[n,...P.map(k==='end'?p=>ends(of(p,d).map(r=>r.hours))+' год':firsts(k,false,d))]))
let shares=null
function throws(){if(shares)return shares;const g=game();g("s.k=50;s.lv=28;for(const u of mobs)fitFoe(u,true);var named={'Дзвонар':west.bell.keeper,'Сиволап':mobs.find(u=>u.silver)}")
 return shares=g.json(`(()=>{const out={},N=40000,take=(who,p)=>{lootSettings.profile=p;const q=[0,0,0,0,0,0];for(let i=0;i<N;i++)for(const o of lootFrom(named[who],lootSeed(who+p+i)))q[o.q]++;lootSettings.profile='development';return q.map(n=>n/N)}
  for(const p of ${JSON.stringify(P)})out[p]=take('Дзвонар',p);const t=lootTables['Дзвонар'].trophy;delete lootTables['Дзвонар'].trophy;for(const p of ${JSON.stringify(P)})out['old '+p]=take('Дзвонар',p);lootTables['Дзвонар'].trophy=t;return out})()`)}
const T={
 shares:()=>table(['Якість','`q`','Задано','Стало, 40 000 кидків','Було: development','Було: release','Було: proposal'],[['Звичайна',0,0],['Добротна',1,0],['Рідкісна',2,.65],['Епічна',3,.25],['Комплектна',4,.02],['Унікальна',5,.08]].map(([n,q,w])=>[n,q,pc(w),pc(throws().development[q],1),...P.map(p=>pc(throws()['old '+p][q],1))])),
 fill:()=>bands(b=>36/(b.items/b.field)/60,x=>f(x)+' хв'),
 over:()=>bands(b=>b.over/b.trips,pc),most:()=>bands(b=>b.items/b.trips,x=>f(x,0)),
 worn:()=>bands(b=>b.worn/b.time*3600,x=>f(x)),big:()=>bands(b=>b.big/b.time*3600,x=>f(x)),used:()=>bands(b=>b.big/b.items,x=>pc(x,1)),
 trips:()=>bands(b=>b.trips/b.time*3600,x=>f(x)),forced:()=>bands(b=>b.over/b.time*3600,x=>f(x)),needy:()=>bands(b=>b.needy/b.trips,pc),
 net:()=>bands(net,x=>f(x/1000)),nethard:()=>bands(net,x=>f(x/1000),2),
 times:()=>times(0),hard:()=>times(2),
 purse:()=>table(['Профіль','Лишилося золота','Куплено частин','Витрачено на них','Підсилення','Ремонт','Загибелей'],P.map(p=>{const s=k=>ends(of(p).map(r=>Object.values(r.bands).reduce((n,b)=>n+b[k],0)),0);return [p,ends(of(p).map(r=>r.gold),0),s('bought'),s('boughtGold'),s('forgedGold'),s('repair'),ends(of(p).map(r=>r.deaths),0)]})),
 named:()=>table(['Профіль','Трофеїв','Рідкісна','Епічна','Комплектна','Унікальна','Одягнено одразу','Стали першою унікальною','Стали першою епічною'],P.map(p=>{const all=[0,2].flatMap(d=>of(p,d)),t=all.flatMap(r=>Object.values(r.named)),n=q=>t.filter(x=>x.q===q).length,first=k=>all.filter(r=>r.first[k]?.by).length+' з '+all.length;return [p,t.length,n(2),n(3),n(4),n(5),all.reduce((k,r)=>k+Object.values(r.bands).reduce((m,b)=>m+b.trophyWorn,0),0),first('q5'),first('q3')]})),
 fine:()=>table(['Профіль','Епічних','Комплектних','Унікальних','Усього речей'],P.map(p=>{const s=g=>ends(of(p).map(r=>Object.values(r.bands).reduce((n,b)=>n+g(b),0)),0);return [p,s(b=>b.q[3]),s(b=>b.q[4]),s(b=>b.q[5]),s(b=>b.items)]})),
 uniques:()=>table(['Профіль','Унікальних за весь шлях, без трофеїв','Очікувано з двох трофеїв','Частка трофеїв'],P.map(p=>{const v=of(p).map(r=>Object.values(r.bands).reduce((n,b)=>n+b.q[5],0)-Object.values(r.named).filter(x=>x.q===5).length),m=v.reduce((a,b)=>a+b,0)/v.length;return [p,f(m)+` (${Math.min(...v)}…${Math.max(...v)})`,'0,16',pc(.16/(m+.16))]})),
 queue:()=>table(['Речей у черзі','Розмір запису, тис. знаків','Разом із копією, частка сховища','Один запис, мс'],A.queue.rows.map(r=>[r.items,f(r.chars/1000,0),pc(r.share),f(r.saveMs)])),
 checks:()=>table(['Перевірка','Обсяг','Помилок'],[['Старі збереження: справжні, рівні 1–60, під землею, на двох картах по черзі',A.oldSaves.count,A.oldSaves.failed],['Чотири історії у випадковому порядку',A.stories.count+' проходжень, '+A.stories.steps+' кроків, '+A.stories.reloads+' перезавантажень',A.stories.bad.length],['Обрив після кожного запису',A.writes.reduce((n,w)=>n+w.writes,0)+' записів',A.writes.reduce((n,w)=>n+w.torn,0)],['Схованки: повторне відкриття, перезавантаження, інша карта',A.caches.count,A.caches.twice+A.caches.empty],['Речі: випадкові дії, відмови сховища, обриви',A.items.count+' героїв, '+A.items.made+' речей, '+A.items.reloads+' перезавантажень',0],['Одночасні вкладки',A.tabs.length+' сценарії',A.tabs.filter(x=>!x.ok).length],['Пошкоджене, повне й чуже сховище',A.recovery.length+' сценаріїв',A.recovery.filter(x=>!x.ok).length],['Переходи в підземелля й назад',A.places.length+' перевірок',A.places.filter(x=>!x.ok).length],['Загибель героя в кожній землі',A.death.places,A.death.ok?0:1]])
}
for(const file of ['MINIBOSS_LOOT.md','RELEASE_LOOT_AUDIT.md','CAMPAIGN_READINESS.md','CORE_10_REPORT.md']){const p=path.join(root,file);if(!fs.existsSync(p))continue
 fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace(/<!--t:(\w+)-->[\s\S]*?<!--\/t-->/g,(_,n)=>{if(!T[n])throw Error('no table '+n);return `<!--t:${n}-->\n${T[n]()}\n<!--/t-->`}))}
if(process.argv.includes('--show'))for(const n of process.argv.includes('all')?Object.keys(T).filter(n=>A||!['queue','checks'].includes(n)):process.argv.slice(process.argv.indexOf('--show')+1))console.log('\n'+n+'\n'+T[n]())
