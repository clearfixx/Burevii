// Tables of docs/ECONOMY_BALANCE.md: node tools/economy/profile-report.cjs survey.json [more.json]
// Kills, repairs and trips come from the survey. Rare finds are too rare for it, so their rates are the measured kills by rank
// times the chances that dist/loot.js gives for that rank, 60 000 victories each.
const fs=require('node:fs'),{load,seeded}=require('../../tests/runtime.js')
const rows=process.argv.slice(2).flatMap(f=>JSON.parse(fs.readFileSync(f)).rows)
const D=['Мандрівник','Ветеран','Буревій'],P={development:'Dev',release:'Release',proposal:'Пропозиція'},ORDER=['development','release','proposal']
const sum=(r,f)=>r.runs.reduce((n,x)=>n+f(x),0),hour=(r,f)=>sum(r,f)/sum(r,x=>x.seconds)*3600
const fmt=(x,d=0)=>Number.isFinite(x)?Number(x.toFixed(d)).toLocaleString('uk-UA'):'—'
const span=h=>!Number.isFinite(h)?'—':h<1?fmt(h*60)+' хв':h<10?fmt(h,1)+' год':fmt(h)+' год'
const names={ordinary:'Вовк',strong:'Троль',elite:'Вартовий руїн',miniboss:'Троль-маг',boss:'Вартовий криги'},cache={}
function odds(profile,difficulty,lv,rank){
 const key=[profile,difficulty,rank].join()
 return cache[key]??=(()=>{const g=load({search:'?journey=1',random:seeded(7)});return JSON.parse(g(`(()=>{lootSettings.profile='${profile}';s.k=9;s.lv=30;s.difficulty=${difficulty};
  const u={name:'${names[rank]}',lv:30,loot:${{miniboss:1,boss:1}[rank]??0}},q=[0,0,0,0,0,0],N=60000;for(let i=0;i<N;i++)for(const o of lootFrom(u))q[o.q]++;return JSON.stringify(q.map(n=>n/N))})()`))})()
}
// Finds an hour of a quality. Сивогрив has his own table in Development; the survey does not tell him from the other minibosses, so he is counted by it.
const finds=(r,q)=>Object.entries(r.runs.reduce((n,x)=>{for(const k in x.ranks)n[k]=(n[k]||0)+x.ranks[k];return n},{})).reduce((n,[rank,kills])=>n+kills/sum(r,x=>x.seconds)*3600*
 (r.profile==='development'&&rank==='miniboss'&&r.place==='pass'?wolf(r.difficulty)[q]:odds(r.profile,r.difficulty,r.lv,rank)[q]),0)
const wolves={}
function wolf(d){return wolves[d]??=(()=>{const g=load({search:'?journey=1',random:seeded(7)});return JSON.parse(g(`(()=>{s.k=9;s.lv=30;s.difficulty=${d};const u={name:'Сивогрив',leader:true},q=[0,0,0,0,0,0],N=60000;for(let i=0;i<N;i++)for(const o of lootFrom(u))q[o.q]++;return JSON.stringify(q.map(n=>n/N))})()`))})()}
// How many set pieces it takes until six different ones of one set: a chosen set, and whichever of the four closes first.
const chosen=24*(1+1/2+1/3+1/4+1/5+1/6)
const any=(()=>{const r=seeded(5);let all=0;for(let i=0;i<20000;i++){const have=[0,0,0,0];let n=0;for(;;){n++;const k=Math.floor(r()*4);have[k]|=1<<Math.floor(r()*6);if(have[k]===63)break}all+=n}return all/20000})()
const net=r=>hour(r,x=>x.sold-x.paid+x.unsold-x.due+(x.coins||0))
const get=o=>rows.find(r=>Object.entries(o).every(([k,v])=>r[k]===v))
const three=(o,f,d)=>ORDER.map(profile=>{const r=get({...o,profile});return r?fmt(f(r),d):'—'}).join(' / ')
module.exports={rows,get,net,hour,finds,chosen,any,odds}
if(require.main===module){
 const LV=[1,5,10,15,20,30,40,50,60]
 console.log('Комірка: Dev / Release / Пропозиція.\n\n### Перевал\n\n| Рівень | Складність | Речей/год | Чисте золото/год | Ремонт/год | Стан речей, % | Повернень/год | Смертей/год | Досвід/год |\n|---:|---|---:|---:|---:|---:|---:|---:|---:|')
 const line=(lv,d,place)=>{const o={label:'профіль',lv,difficulty:d,place};console.log('| '+[lv,D[d],three(o,r=>hour(r,x=>x.items)),three(o,net),three(o,r=>hour(r,x=>x.repair)),three(o,r=>sum(r,x=>x.condition)/r.runs.length*100),three(o,r=>hour(r,x=>x.trips),1),three(o,r=>hour(r,x=>x.deaths),1),three(o,r=>hour(r,x=>x.xp))].join(' | ')+' |')}
 for(const lv of LV)for(const d of [0,1,2])line(lv,d,'pass')
 console.log('\n### Підземелля\n\n| Рівень | Складність | Речей/год | Чисте золото/год | Ремонт/год | Стан речей, % | Повернень/год | Смертей/год | Досвід/год |\n|---:|---|---:|---:|---:|---:|---:|---:|---:|')
 for(const lv of LV.filter(x=>x>=10))for(const d of [0,1,2])line(lv,d,'caves')
 console.log('\n### Перша знахідка й комплект, перевал\n\nСередній час бою в звичайному темпі.\n\n| Рівень | Складність | Профіль | Епічна | Комплектна | Унікальна | Обраний комплект, 6/6 | Будь-який комплект, 6/6 |\n|---:|---|---|---:|---:|---:|---:|---:|')
 for(const lv of LV)for(const d of [0,1,2])for(const profile of ORDER){const r=get({label:'профіль',lv,difficulty:d,place:'pass',profile}),one=q=>span(1/finds(r,q));console.log('| '+[lv,D[d],P[profile],one(3),one(4),one(5),span(chosen/finds(r,4)),span(any/finds(r,4))].join(' | ')+' |')}
 console.log('\n### Окупність походу в підземелля\n\nЧисте золото: підземелля як % від перевалу, і за один похід від табору до табору.\n\n| Рівень | Складність | % від перевалу | За похід |\n|---:|---|---:|---:|')
 for(const lv of LV.filter(x=>x>=10))for(const d of [0,1,2]){const at=(profile,place)=>get({label:'профіль',lv,difficulty:d,place,profile});console.log('| '+[lv,D[d],ORDER.map(p=>{const a=net(at(p,'pass')),b=net(at(p,'caves'));return a>0?fmt(b/a*100):b>0?'лише воно в плюсі':'обидва в мінусі'}).join(' / '),ORDER.map(p=>{const r=at(p,'caves');return fmt(net(r)/Math.max(.1,hour(r,x=>x.trips)))}).join(' / ')].join(' | ')+' |')}
 console.log('\n### Комплект проти рідкісних речей на високих рівнях, перевал\n\nЧисте золото за годину.\n\n| Рівень | Складність | Рідкісні речі | Комплект |\n|---:|---|---:|---:|')
 for(const lv of [40,50,60])for(const d of [0,1,2])console.log('| '+[lv,D[d],three({label:'профіль',lv,difficulty:d,place:'pass'},net),three({label:'комплект',lv,difficulty:d},net)].join(' | ')+' |')
 console.log('\n### Пропозиція: чим покрити ремонт, «Мандрівник», перевал\n\n| Рівень | Варіант | Чисте золото/год | Стан речей, % | Смертей/год | Поїздок без грошей на ремонт/год |\n|---:|---|---:|---:|---:|---:|')
 for(const lv of [10,20,30,40,60])for(const [name,o] of [['без змін',{label:'без монет'}],['ремонт ×0,4',{label:'ремонт ×0,4'}],['монети з ворогів',{label:'профіль',profile:'proposal',difficulty:0,place:'pass'}]]){const r=get({lv,...o});console.log('| '+[lv,name,fmt(net(r)),fmt(sum(r,x=>x.condition)/r.runs.length*100),fmt(hour(r,x=>x.deaths),1),fmt(hour(r,x=>x.unpaid),1)].join(' | ')+' |')}
 console.log('\nКомплектних речей до обраного комплекту:',chosen.toFixed(1),'· до будь-якого:',any.toFixed(1))
}
