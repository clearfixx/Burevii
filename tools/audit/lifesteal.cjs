// CORE-11C. Which bound on the sum of life steal keeps a good thing worth having and nobody immortal.
// A siege: groups come one after another without a rest, for ten minutes at most, no flasks. node tools/audit/lifesteal.cjs [--part 0/1]
const {arg,write}=require('./common.cjs'),{arena,series}=require('./survival.cjs')
const CROWDS={'Вартовий і два вепри':['knight,boar,boar'],'Пролом: 4 вартові й дух ×1,2':['knight,knight,knight,knight,spirit',1.2],'Вартовий криги':['guardian']}
if(require.main===module){
 const [part,parts]=arg('part','0/1').split('/').map(Number),fights=+arg('fights',8),g=arena(),rows=[];let i=0
 for(const lv of [10,15,20,25,30])for(const kit of [2,3])for(const difficulty of [0,1,2])for(const crowd of Object.keys(CROWDS))for(const percent of [0,5,8,10,15,20,25,30]){
  if(i++%parts!==part)continue
  // The percentage is put on the finished hero: the question is about the sum, not about where it comes from.
  g(`leechNow=${percent}`)
  rows.push({lv,kit,difficulty,crowd,percent,...series(g,{lv,kit,difficulty,foes:[CROWDS[crowd]],dress:{leech:0},fights,rules:{rounds:200,limit:600,pause:0}})})}
 write('core11/lifesteal.json',{fights,rows})
}
