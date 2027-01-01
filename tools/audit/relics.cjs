// CORE-12B. What the six things of the bosses are worth in real fights, next to an epic thing and the ordinary unique of the same slot.
// One slot is changed on a hero in epic things; groups come one after another until he falls or the time is over.
// node tools/audit/relics.cjs [--what road] [--fights 20] [--part 0/1] [--set "code"] [--out file]     → docs/data/core12/relics.json
const {arg,write,BUILDS}=require('./common.cjs'),{arena,series}=require('./survival.cjs')
const THINGS={silverfang:'silence',silverhide:'cuirass',silverstep:'trail',lastpeal:'tooth',bellseal:'silence',bellvow:'crown'}
const FIELDS={'звірі':{foes:[['boar,boar,boar'],['bear',1.2]],rules:{rounds:300,limit:900,pause:4}},'змішані':{foes:[['knight,boar,boar'],['knight,spirit']],rules:{rounds:300,limit:900,pause:4}},
 'змішані, із зіллями':{foes:[['knight,knight,boar'],['knight,boar,boar']],rules:{rounds:300,limit:900,pause:3,flasks:16}},'дужий ворог':{foes:[['guardian']],rules:{limit:240}}}
const PUT=`var wear=null;{const old=outfit;outfit=(lv,kit,o={})=>{const h=old(lv,kit,o);if(o.thing){const j=uniques[o.thing].slot,n=Math.round(itemPower(lv)*rules.item.quality[5]);
  h.eq[j]={...generateItem({unique:o.thing,level:lv,power:n,...(o.thing==='silverfang'||o.thing==='tooth'?{leech:12}:{})},1),n,level:lv}}if(o.all)for(const key of o.all){const j=uniques[key].slot,plus=forgeCap({j,level:lv}),n=Math.round(itemPower(lv)*rules.item.quality[5])+plus;h.eq[j]={...generateItem({unique:key,level:lv,power:n,...(key==='silverfang'||key==='tooth'?{leech:o.most||12}:{})},1),n,plus,level:lv}}return h}}`
if(require.main===module){
 // Everything at once: does any outfit with these things make a hero who cannot fall? Against a whole set and the cap of life steal.
 if(arg('what','')==='together'){const g=arena();g(PUT);const fights=+arg('fights',10),rows=[],F={...FIELDS,'п’ятеро':{foes:[['knight,knight,knight,knight,spirit',1.2]],rules:{rounds:300,limit:900,pause:4}}}
  const WHO={'комплект, 8 %':[3,{leech:1}],'комплект, межа 20 %':[3,{leech:2,percent:10}],'п’ять речей, Ікло':[3,{all:['lastpeal','silverhide','silverstep','silverfang','bellvow'],most:15}],'п’ять речей, Печатка':[3,{all:['lastpeal','silverhide','silverstep','bellseal','bellvow']}],'Ікло 15 % і Зуб 15 %':[3,{all:['tooth','silverhide','silverstep','silverfang','bellvow'],most:15}],'комплект і одна річ, Ікло':[3,{all:['silverfang'],most:15}]}
  for(const [who,[kit,dress]] of Object.entries(WHO))for(const lv of [20,30,45,60])for(const difficulty of [0,2])for(const field of ['звірі','змішані','п’ятеро'])rows.push({who,lv,difficulty,field,...series(g,{lv,kit,difficulty,foes:F[field].foes,dress,rules:F[field].rules,fights})})
  write('core12/together.json',{fights,rows});process.exit()}
 // Boots do nothing for a hero who stands: a road through the lands and back, and how many fall in an hour of it.
 if(arg('what','')==='road'){const {world,PLACES}=require('./expeditions.cjs'),{spread}=require('./common.cjs'),g=world(),rows=[],seeds=+arg('fights',20)
  for(const [lv,place] of [[15,'Глухий бір'],[25,'Долина полеглих']])for(const who of ['epic','trail','silverstep']){
   const runs=Array.from({length:seeds},(_,k)=>{g.reseed(k+1);g(`begin(heroOf(${lv},1,${JSON.stringify(BUILDS['врівноважений'])}),0)`)
    g(`{const n=Math.round(itemPower(${lv})*rules.item.quality[${who==='epic'?3:5}]);${who==='epic'?'Object.assign(s.eq[3],{q:3,n})':`s.eq[3]=generateItem({unique:'${who}',level:${lv},power:n},1)`};for(const j of [0,1,2,4,5])Object.assign(s.eq[j],{q:3,n:Math.round(itemPower(${lv})*rules.item.quality[3])})}`)
    return g.json(`travel(${JSON.stringify(PLACES[place])},'clear',2400)`)})
   rows.push({lv,place,who,n:seeds,died:runs.filter(r=>r.dead).length,time:spread(runs.map(r=>r.time),1),kills:spread(runs.map(r=>r.kills),0),perHour:spread(runs.map(r=>r.kills/r.time*3600),0),most:spread(runs.map(r=>r.most),0)})}
  write('core12/boots.json',{seeds,rows});process.exit()}
 const g=arena();g(PUT);if(arg('set',''))g(arg('set'));const fights=+arg('fights',20),[part,parts]=arg('part','0/1').split('/').map(Number),rows=[];let i=0
 for(const [thing,plain] of Object.entries(THINGS).filter(([t])=>!arg('things','')||arg('things').split(',').includes(t)))for(const lv of [15,30,45])for(const difficulty of [0,2])for(const [field,F] of Object.entries(FIELDS)){
  if(i++%parts!==part)continue
  for(const [who,dress] of [['epic',{}],['unique',{thing:plain}],['own',{thing}]])rows.push({thing,lv,difficulty,field,who,...series(g,{lv,kit:2,difficulty,foes:F.foes,dress,rules:F.rules,fights})})
 }
 write('core12/relics.json',{fights,rows})
}
module.exports={THINGS,FIELDS,PUT}
