// Turns survey files into the tables of docs/ECONOMY_SURVEY.md: node tools/economy/report.cjs a.json b.json
const fs=require('node:fs')
const data=process.argv.slice(2).map(f=>JSON.parse(fs.readFileSync(f)))
const rows=data.flatMap(d=>d.rows).sort((a,b)=>a.lv-b.lv||a.difficulty-b.difficulty||a.quality-b.quality)
const D=['Мандрівник','Ветеран','Буревій'],Q={0:'звичайні',2:'рідкісні',4:'комплект'}
const per=k=>r=>r[k]/r.seconds*3600
const stat=(runs,f)=>{const v=runs.map(f).sort((a,b)=>a-b);return [v[Math.floor(v.length/2)],v[0],v.at(-1)]}
const fmt=(x,d=0)=>Number(x.toFixed(d)).toLocaleString('uk-UA')
const cell=(runs,f,d=0)=>{const [m,a,b]=stat(runs,f);return fmt(m,d)+' ('+fmt(a,d)+'–'+fmt(b,d)+')'}
const share=r=>r.income?r.repair/r.income*100:0
const table=(list,first)=>{
 console.log('| Рівень | Складність | '+first+' | Перемог/год | Дохід/год | Ремонт/год | Ремонт від доходу, % | Повернень/год | Смертей/год |\n|---:|---|---|---:|---:|---:|---:|---:|---:|')
 for(const c of list)console.log('| '+[c.lv,D[c.difficulty],c.label,cell(c.runs,per('kills')),cell(c.runs,per('income')),cell(c.runs,per('repair')),cell(c.runs,share),cell(c.runs,per('trips'),1),cell(c.runs,per('deaths'),1)].join(' | ')+' |')
}
console.log('## Перевал\n');table(rows.filter(r=>r.place==='pass'&&r.queue).map(r=>({...r,label:Q[r.quality]})),'Речі')
console.log('\n## Нори\n');table(rows.filter(r=>r.place==='caves').map(r=>({...r,label:'рідкісні'})),'Речі')
console.log('\n## Черга\n\n| Рівень | Складність | Дохід/год з чергою | Дохід/год без черги | Повернень з чергою | Без черги | З них через рюкзак |\n|---:|---|---:|---:|---:|---:|---:|')
for(const a of rows.filter(r=>!r.queue)){const b=rows.find(r=>r.queue&&r.place===a.place&&r.lv===a.lv&&r.difficulty===a.difficulty&&r.quality===a.quality)
 console.log('| '+[a.lv,D[a.difficulty],cell(b.runs,per('income')),cell(a.runs,per('income')),cell(b.runs,per('trips'),1),cell(a.runs,per('trips'),1),cell(a.runs,per('bagTrips'),1)].join(' | ')+' |')}
console.log('\n## Знос\n\n| Рівень | Складність | Ударів по герою/год | Знос за удар | Одиниць зносу на речі/год | Повний ремонт 6 речей: зв. / рідк. / компл. | Середня сила речей, % |\n|---:|---|---:|---:|---:|---:|---:|')
for(const r of rows.filter(r=>r.place==='pass'&&r.queue&&r.quality===2)){const full=[0,2,4].map(q=>rows.find(x=>x.place==='pass'&&x.queue&&x.lv===r.lv&&x.difficulty===r.difficulty&&x.quality===q).runs[0].fullRepair)
 console.log('| '+[r.lv,D[r.difficulty],cell(r.runs,per('hits')),cell(r.runs,x=>x.wearGained/Math.max(1,x.hits),2),cell(r.runs,per('wearGained')),full.join(' / '),cell(r.runs,x=>x.condition*100)].join(' | ')+' |')}
const max=k=>Math.max(...rows.flatMap(r=>r.runs.map(x=>x[k])))
console.log('\nНайбільша черга:',max('queueMax'),'· застрягань на годину, медіана:',stat(rows.flatMap(r=>r.runs),per('stuck'))[0].toFixed(1),'· не вистачило на ремонт, поїздок:',rows.map(r=>[r.lv,r.difficulty,r.quality,r.place,r.queue?'':'noqueue',r.runs.reduce((n,x)=>n+x.unpaid,0)].join('/')).filter(x=>!x.endsWith('/0')).join(' '))
