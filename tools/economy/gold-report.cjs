// Tables of docs/GOLD.md: node tools/economy/gold-report.cjs survey.json. Income comes from the survey, prices and chances from the game.
const {rows,get,net,hour,finds}=require('./profile-report.cjs'),{load,seeded}=require('../../tests/runtime.js')
const g=load({search:'?journey=1',random:seeded(1)}),D=['Мандрівник','Ветеран','Буревій'],fmt=(x,d=0)=>Number(x.toFixed(d)).toLocaleString('uk-UA')
const piece=lv=>g(`buyPrice({ware:true,q:4,level:${lv}})`),forge=lv=>g(`(()=>{let n=0;for(let p=0;p<forgeCap({level:${lv}});p++)n+=forgePrice({level:${lv},q:4,plus:p});return n*6})()`)
// Gathering a chosen set: drops come at random, three quarters of the money go to Лада for whatever is missing, the rest to the forge.
function gather(drops,gold,price,r){
 let t=0,have=0,purse=0,bought=0,wait=-Math.log(1-r())/drops
 while(have!==63){
  const pay=(price-purse)/gold
  if(wait<pay){t+=wait;purse+=gold*wait;wait=-Math.log(1-r())/drops;if(r()<.25)have|=1<<Math.floor(r()*6)}
  else{t+=pay;wait-=pay;purse=0;bought++;let i=0;while(have>>i&1)i++;have|=1<<i}
 }
 return [t,bought]
}
function set(r){
 const random=seeded(11),runs=Array.from({length:4000},()=>gather(finds(r,4),net(r)*.75,piece(r.lv),random)).sort((a,b)=>a[0]-b[0])
 return {mean:runs.reduce((n,x)=>n+x[0],0)/4000,late:runs[3600][0],bought:runs.reduce((n,x)=>n+x[1],0)/4000}
}
module.exports={set,piece,forge}
if(require.main===module)for(const [profile,title] of [['proposal','Рідкісна здобич (профіль `proposal`)'],['development','Нинішня здобич (Development)']]){
 console.log('\n### '+title+'\n\nКомірка: перевал / підземелля.\n\n| Рівень | Складність | Чисте золото/год | З них монети/год | Ремонт/год | Смертей/год | Обраний комплект, год | У 9 з 10 випадків, год | Куплено частин |\n|---:|---|---:|---:|---:|---:|---:|---:|---:|')
 for(const lv of [1,10,20,30,40,60])for(const d of [0,1,2]){
  const pair=['pass','caves'].map(place=>get({lv,difficulty:d,place,profile})).filter(Boolean),two=(f,k)=>pair.map(r=>fmt(f(r),k)).join(' / '),sets=pair.map(set)
  console.log('| '+[lv,D[d],two(net),two(r=>hour(r,x=>x.coins)),two(r=>hour(r,x=>x.repair)),two(r=>hour(r,x=>x.deaths),1),...['mean','late','bought'].map(k=>lv<10?'—':sets.map(x=>fmt(x[k],1)).join(' / '))].join(' | ')+' |')
 }
}
if(require.main===module){
 console.log('\n### Що коштують витрати\n\nУ годинах гри на перевалі, «Мандрівник», профіль `proposal`.\n\n| Рівень | Частина комплекту, золота | Годин | Епічна, золота | Рідкісна, золота | Перше підсилення комплектної речі | Усі підсилення шести речей, золота | Годин |\n|---:|---:|---:|---:|---:|---:|---:|---:|')
 for(const lv of [1,10,20,30,40,60]){const n=net(get({lv,difficulty:0,place:'pass',profile:'proposal'})),ware=q=>g(`buyPrice({ware:true,q:${q},level:${lv}})`);console.log('| '+[lv,fmt(piece(lv)),fmt(piece(lv)/n,1),fmt(ware(3)),fmt(ware(2)),fmt(g(`forgePrice({level:${lv},q:4})`)),fmt(forge(lv)),fmt(forge(lv)/n)].join(' | ')+' |')}
}
