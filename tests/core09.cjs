// CORE-09.4. Long roads through many lands, there and back: nobody rises beside the hero, levels belong to the lands, the way home is as safe as the way out.
const assert=require('node:assert/strict'),{world}=require('../tools/audit/expeditions.cjs'),{BUILDS}=require('../tools/audit/common.cjs')
const g=world();g('var rises=[],wrong=0,old=step,down=new Set();step=out=>{const was=mobs.map(u=>u.dead>0);old(out);mobs.forEach((u,i)=>{if(was[i]&&!u.dead&&!u.raised)rises.push(groundDistance(u));const r=regions.find(r=>r.id===u.region);if(u.lv!==clamp(s.lv,r.min,r.max))wrong++})}')
const trip=(lv,gear,to,seed,mode='clear')=>{g.reseed(seed);g(`begin(heroOf(${lv},${gear},${JSON.stringify(BUILDS['врівноважений'])}),0);rises=[];wrong=0`);const r=g.json(`travel(${JSON.stringify(to)},'${mode}',2400)`);return {...r,...g.json('({rises:rises.length,nearest:rises.length?Math.min(...rises):null,wrong})')}}
let rises=0
for(const [name,lv,to] of [['Каплиця',25,[-1530,-3990]],['Пролом',23,[-1540,-3250]],['Глухий бір',15,[-2640,-1740]],['Старі вуглярні',10,[-2270,-60]]])for(const seed of [1,2]){
 const r=trip(lv,1,to,seed);assert(r.home,name+' і назад: '+JSON.stringify(r));assert.equal(r.wrong,0,'levels do not wander');assert(r.nearest==null||r.nearest>=299,'somebody rose beside the hero: '+r.nearest);rises+=r.rises
 assert(r.backKills>0,'the road back is not empty')
}
assert(rises>20,'the world does come back to life behind him: '+rises)
// Too early: a level 10 hero does not come home from the chapel, and is not paid for the attempt more than at home.
{
 const early=[1,2,3].map(s=>trip(10,1,[-1530,-3990],s)),home=[1,2,3].map(s=>trip(10,1,[-2270,-60],s)),rate=v=>v.reduce((n,r)=>n+r.xp,0)/v.reduce((n,r)=>n+r.time+45,0)
 assert(early.every(r=>r.dead));assert(rate(early)<rate(home),'early hunting pays no better')
}
// Back at the first camp the grown hero feels his strength.
{const r=trip(25,1,[-560,20],1);assert(r.home&&r.least>.95&&r.time<60,JSON.stringify(r))}
// Borders: walking across them changes what a sign says, step by step and in the expected order.
{
 const names=g.json("(()=>{const out=[];for(const t of west.valley.trails.slice(0,1).concat([west.north.trails[0]]))for(let i=1;i<t.length;i++)for(let k=0;k<=20;k++){const r=regionInfo(t[i-1][0]+(t[i][0]-t[i-1][0])*k/20,t[i-1][1]+(t[i][1]-t[i-1][1])*k/20);if(out.at(-1)!==r.id)out.push(r.id)}return out})()")
 assert.deepEqual(names,['watch','valley','chapel','ridge','watch'],names.join())
}
console.log('Roads through the lands passed')
