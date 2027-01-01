// CORE-13. The same loot rules at two paces: 160 victories an hour, as the models assumed, and 338, as a living player had at levels 2 to 5 on the first difficulty.
// node tools/audit/paces.cjs [--hours 300]     → docs/data/core13/paces.json. Nothing of the game is changed.
const {game,arg,write,round,middle}=require('./common.cjs'),{MODELS,RUN}=require('./fortune.cjs')
const hours=+arg('hours',300),g=game(),rows=[];g(RUN)
for(const model of ['D · час праці, перемога й терпіння','release · як є','release · з каналом ×0,6'])for(const lv of [3,12,30])for(const rate of [160,338]){
 g.reseed(lv*10+1);const m=JSON.stringify(MODELS[model]),r=g.json(`play(${m},${lv},0,${rate},${hours})`),sets=[];for(let i=0;i<12;i++){g.reseed(900+i);sets.push(g.json(`play(${m},${lv},0,${rate},80)`).set??80)}
 rows.push({model,lv,rate,items:round(r.items,1),epic:round(r.q[3],1),set:round(r.q[4],1),unique:round(r.q[5],2),firstSet:round(middle(sets),1)})
}
write('core13/paces.json',{hours,rows});for(const r of rows)console.log(Object.values(r).join(' | '))
