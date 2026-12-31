const {load}=require('./runtime'),assert=require('node:assert/strict'),fs=require('node:fs')
const store={}
const real=load({store,search:'?journey=1'})
real('save()')
const original=store['bur.hero.1']
const g=load({store,dev:true,search:'?journey=1&lab=1'})
const elm=id=>g.env.document.getElementById(id)
let button
elm('fieldMenu').append=b=>button=b
g.env.document.head={append(){}}
const bench=elm('bench'),out={closest:()=>null}
bench.querySelector=k=>k==='output'?out:null
g(fs.readFileSync(__dirname+'/../dist/ui-workshop.js','utf8'))
button.onclick()
const click=dataset=>bench.onclick({target:{closest:()=>({dataset})}})
const tab=i=>click({tab:String(i)})
const run=action=>click({do:action})
const set=values=>Object.entries(values).forEach(([k,v])=>elm('ws-'+k).value=String(v))
;(async()=>{
 set({coins:1000});await run('gold');assert.equal(g('s.gold'),real('s.gold')+1000)
 set({lv:30});await run('level');assert.equal(g('s.lv'),30)
 set({slot:0,q:3,level:30,plus:5,weapon:'axe',to:'bag',set:0})
 await tab(1);await run('item');assert.equal(g('s.bag.at(-1).plus'),5)
 set({to:'hero'});await run('all');assert(g('s.eq.slice(0,6).every(o=>o?.set===0)'))
 await tab(2);set({quality:1,amount:2,profile:'development'});await run('loot');assert.equal(g('lootSettings.amount'),2)
 await tab(3);set({name:'Тест'});await run('save')
 const result=elm('ws-result'),lines=[]
 Object.assign(result,{append:o=>lines.push(o.textContent),replaceChildren(){},scrollIntoView(){}})
 set({versus:'b1',foes:'wolf',enemy:1,runs:1});await run('run')
 assert.equal(lines.length,2);assert.equal(store['bur.hero.1'],original)
 console.log('Workshop controls and isolated slot passed')
})()
