// Tables of docs/ECONOMY_COMPARE.md: node tools/economy/compare-report.cjs a.json b.json
const fs=require('node:fs')
const rows=process.argv.slice(2).flatMap(f=>JSON.parse(fs.readFileSync(f)).rows).sort((a,b)=>a.lv-b.lv||a.difficulty-b.difficulty||a.quality-b.quality)
const D=['Мандрівник','Ветеран','Буревій'],Q={2:'рідкісні',4:'комплект'}
// Experience for the next level, the curve of dist/rules.js.
const rules=eval('('+fs.readFileSync(__dirname+'/../../dist/rules.js','utf8').match(/xp:(\{[^}]*\})/)[1]+')')
const need=lv=>Math.round((lv===1?rules.first:rules.second*rules.growth**(Math.min(lv,rules.flatFrom)-2))*(rules.base+lv))
const med=(r,f)=>{const v=r.runs.map(f).sort((a,b)=>a-b),n=v.length;return n%2?v[n>>1]:(v[n/2-1]+v[n/2])/2}
const per=k=>x=>(typeof k==='function'?k(x):x[k])/x.seconds*3600,fmt=(x,d=0)=>Number(x.toFixed(d)).toLocaleString('uk-UA')
// Two different kinds of money. Real: the purse after repairs that were paid. Potential: what the unsold bag would still bring. A fair total also owes the wear not yet repaired.
const real=per(x=>x.sold-x.paid),potential=per('unsold'),total=per(x=>x.sold-x.paid+x.unsold-x.due)
const get=(o)=>rows.find(r=>Object.entries(o).every(([k,v])=>r[k]===v))
const main=rows.filter(r=>r.label==='темп звичайний')
console.log('### Перевал і підземелля\n\nКожна пара: перевал / підземелля.\n\n| Рівень | Складність | Речі | Досвід/год | Отримане золото/год | Не продано, вартість/год | Ремонт/год | Годин до рівня | Смертей/год |\n|---:|---|---|---:|---:|---:|---:|---:|---:|')
for(const a of main.filter(r=>r.place==='pass')){const b=main.find(r=>r.place==='caves'&&r.lv===a.lv&&r.difficulty===a.difficulty&&r.quality===a.quality),two=(f,d)=>fmt(med(a,f),d)+' / '+fmt(med(b,f),d)
 console.log('| '+[a.lv,D[a.difficulty],Q[a.quality],two(per('xp')),two(real),two(potential),two(per('paid')),[a,b].map(r=>a.lv>=60?'—':fmt(need(a.lv)/med(r,per('xp')),1)).join(' / '),two(per('deaths'),1)].join(' | ')+' |')}
console.log('\n### Здобич за годину за якістю, рідкісні речі, «Мандрівник»\n\n| Рівень | Місце | Звичайні | Незвичайні | Рідкісні | Епічні | Комплекти | Легендарні |\n|---:|---|---:|---:|---:|---:|---:|---:|')
for(const r of main.filter(r=>r.quality===2&&!r.difficulty))console.log('| '+[r.lv,r.place==='pass'?'перевал':'підземелля',...[0,1,2,3,4,5].map(q=>fmt(r.runs.reduce((n,x)=>n+x.loot[q],0)/r.runs.reduce((n,x)=>n+x.seconds,0)*3600,1))].join(' | ')+' |')
console.log('\n### Темп гравця, рідкісні речі, «Мандрівник»\n\n| Рівень | Місце | Темп | Перемог/год | Досвід/год | Отримане золото/год | Меню, % часу | Повернень/год |\n|---:|---|---|---:|---:|---:|---:|---:|')
for(const lv of [10,30,60])for(const place of ['pass','caves'])for(const label of ['темп бот','темп звичайний','темп неквапливий']){const r=get({lv,place,label,difficulty:0,quality:2})
 console.log('| '+[lv,place==='pass'?'перевал':'підземелля',label.slice(5),fmt(med(r,per('kills'))),fmt(med(r,per('xp'))),fmt(med(r,real)),fmt(med(r,x=>x.menu/x.seconds*100)),fmt(med(r,per('trips')),1)].join(' | ')+' |')}
console.log('\n### Межа черги, перевал\n\n| Рівень | Гравець | Межа | Повернень/год | З них через чергу | Перемог/год | Золото разом/год | Найбільша черга | Стан речей, % |\n|---:|---|---|---:|---:|---:|---:|---:|---:|')
for(const lv of [10,30,60])for(const limit of [50,1000])for(const cap of [1,12,24,1e6]){const r=get({label:'межа',lv,limit,cap})||get({label:'темп звичайний',lv,place:'pass',difficulty:0,quality:2})
 console.log('| '+[lv,limit===50?'лагодить речі':'не зважає на знос',cap===1?'без черги':cap===1e6?'немає':cap,fmt(med(r,per('trips')),1),fmt(med(r,per('capTrips')),1),fmt(med(r,per('kills'))),fmt(med(r,total)),Math.max(...r.runs.map(x=>x.queueMax)),fmt(med(r,x=>x.condition*100))].join(' | ')+' |')}
const ratio=(f,q)=>[10,20,30,40,60].map(lv=>[0,1,2].map(d=>{const at=p=>med(main.find(r=>r.place===p&&r.lv===lv&&r.difficulty===d&&r.quality===q),f);return Math.round(at('caves')/at('pass')*100)}).join('/')).join(' | ')
console.log('\n### Підземелля як відсоток від перевалу (три складності через риску)\n\n| Показник | 10 | 20 | 30 | 40 | 60 |\n|---|---:|---:|---:|---:|---:|')
for(const q of [2,4]){console.log('| Досвід, '+Q[q]+' | '+ratio(per('xp'),q)+' |');console.log('| Золото з урахуванням непроданого, '+Q[q]+' | '+ratio(total,q)+' |')}
