// CORE-10.1. The first thing a named enemy leaves: its quality, its soundness, and that it comes once in a campaign.
const {load,seeded}=require('./runtime.js'),assert=require('node:assert/strict')
const WANT=[0,0,.65,.25,.02,.08],NAMED=['Дзвонар','Сиволап'],LAND={'Дзвонар':[25,30],'Сиволап':[12,18]}
const g=load({search:'?art=light&world=west&march=4&view=free&ux=hud&lv=15',random:seeded(4)}),j=c=>JSON.parse(g('JSON.stringify('+c+')'))
g("hide();crossing.paused=false;s.k=50;var named={'Дзвонар':west.bell.keeper,'Сиволап':mobs.find(u=>u.silver)},at=(lv,d)=>{s.lv=lv;s.difficulty=d;for(const u of mobs)fitFoe(u,true)}")
// The numbers of the decision stand under the right qualities: 4 is a piece of a set, 5 is unique.
assert.deepEqual(j('trophyQuality'),[0,0,65,25,2,8]);assert.deepEqual(j('[2,3,4,5].map(q=>tiers[q])'),['Рідкісна','Епічна','Комплектна','Унікальна'])
// ---- Shares, in every profile and on every difficulty. Four standard errors at 6000 throws.
for(const who of NAMED)for(const profile of ['development','proposal','release'])for(const d of [0,2]){
 const N=6000,q=j(`(()=>{at(28,${d});lootSettings.profile='${profile}';const n=[0,0,0,0,0,0];for(let i=0;i<${N};i++)n[lootFrom(named['${who}'],lootSeed('t'+i+'${who}${profile}${d}'))[0].q]++;lootSettings.profile='development';return n})()`)
 q.forEach((n,i)=>assert(Math.abs(n/N-WANT[i])<=4*Math.sqrt(WANT[i]*(1-WANT[i])/N),[who,profile,d,i,n/N].join()))
}
// ---- Every one is a sound thing: right slot, set, affixes, level; the hero who won can wear it at once; it survives a save.
const seen=j(`(()=>{const sets=new Set,relics=new Set,slots=new Set,bad=[],levels={}
 for(const who of ${JSON.stringify(NAMED)})for(const lv of [1,5,10,12,15,18,20,25,30,45,60])for(const d of [0,1,2]){at(lv,d);s.a=[99,99,99,99,99,99]
  for(let i=0;i<400;i++){const o=lootFrom(named[who],lootSeed([who,lv,d,i].join()))[0],hero={a:[0,0,0,0,0,0],eq:Array(6).fill(null),bag:[o],storage:[],lv,xp:0,points:0,gold:0,k:1,v:2}
   if(itemFaults(o).length||!allows(o)||o.q<2||o.storm||o.q===5&&o.j===0)bad.push([who,lv,d,o]);try{validateHero(decodeHeroData(JSON.stringify(hero)))}catch{bad.push(['save',o])}
   if(o.q===4)sets.add(o.set);if(o.q===5)relics.add(o.j);slots.add(o.j);(levels[who+lv]??=new Set).add(o.level)}}
 return {sets:[...sets].sort(),relics:[...relics].sort(),slots:slots.size,bad:bad.slice(0,3),levels:Object.fromEntries(Object.entries(levels).map(([k,v])=>[k,[...v]]))}})()`)
assert.deepEqual(seen.bad,[]);assert.deepEqual(seen.sets,[0,1,2,3],'all four sets');assert.deepEqual(seen.relics,[1,2,3,4,5],'the tooth stays with Сивогрив, the eye with the storm');assert.equal(seen.slots,6)
// The level of the land, never above the hero.
for(const who of NAMED)for(const lv of [1,12,18,30,60])assert.deepEqual(seen.levels[who+lv],[Math.min(lv,LAND[who][1])],who+lv)
// ---- Common enemies and the scarce profiles are not touched; only the first thing is certain.
assert(j("(()=>{at(15,0);return Array.from({length:3000},(_,i)=>lootFrom(mobs.find(u=>u.western&&!u.silver&&u.kind==='bear'),lootSeed(i))[0].q)})()").filter(q=>q<2).length>2400)
{
 const rest=j("(()=>{at(15,0);lootSettings.amount=3;const r=Array.from({length:600},()=>lootFrom(named['Сиволап']).map(o=>o.q));lootSettings.amount=1;return r})()")
 assert(rest.every(r=>r.length===3&&r[0]>=2));assert(rest.filter(r=>r[1]<2).length>400,'the rest is ordinary')
}
assert(j("[0,1,2].flatMap(()=>lootFrom({...named['Сиволап'],raised:true}))").length===0)
assert(j("(()=>{const k=s.k;s.k=1;const q=['development','proposal'].map(p=>{lootSettings.profile=p;return lootFrom(named['Сиволап'])[0].q});s.k=k;lootSettings.profile='development';return q})()").every(q=>q>=2),'even as the very first victory')
assert.equal(g('lootSettings.profile'),'development')
// ---- Room for things of their own: one line in `uniques` and one in the table. Nobody else ever leaves it.
{
 const r=j(`(()=>{at(28,0);uniques.probe={slot:2,only:['Дзвонар']};lootTables['Дзвонар'].uniques.push('probe');const pick=[],real=generateItem;generateItem=(spec,r)=>{if(spec.unique)pick.push(spec.unique);return real(spec,r)}
  const take=who=>{pick.length=0;lootSettings.minQuality=5;for(let i=0;i<800;i++)lootFrom(named[who],lootSeed(i));lootSettings.minQuality=0;return pick.filter(x=>x==='probe').length/pick.length}
  const out=[take('Дзвонар'),take('Сиволап')];generateItem=real;delete uniques.probe;lootTables['Дзвонар'].uniques.length=0;return out})()`)
 assert(r[0]>.5&&r[0]<.66,r.join());assert.equal(r[1],0)
}
// ---- One campaign, one trophy each: at once, after a reload, after an hour, in a second tab, after death, with a full bag.
const HERO={a:[30,30,0,0,27,0],eq:Array(6).fill(null),bag:[],storage:[],lv:28,xp:0,points:0,gold:0,k:40,deaths:0,boss:0,v:2,skills:{},found:[],quests:{book:4},difficulty:0,place:0}
let now=1.8e12
const open=(store,seed=5)=>{const g=load({store,search:'?journey=1&march=4',random:seeded(seed),now,expandedTest:true});g("hide();crossing.paused=false;var run=t=>{for(let i=0;i<t*10;i++)tick(.1)};var named=()=>mobs.filter(u=>u.bell||u.silver),slay=u=>{if(u.dead)return;hero.x=u.x+40;hero.y=u.y;hit(hero,u,1e7)}");return g}
const things=g=>g('JSON.stringify([...s.bag,...pendingDrops])')
for(const full of [false,true]){
 const store={'bur.hero.1':JSON.stringify({...HERO,bag:full?Array.from({length:36},()=>({j:1,q:0,n:5,level:5})):[]})}
 let g=open(store);const twin=open(store,77),before=JSON.parse(things(g)).length
 g('for(const u of named())slay(u)');const won=things(g),list=JSON.parse(won).slice(before)
 assert.equal(list.length,2);assert(list.every(o=>o.q>=2));assert.deepEqual(JSON.parse(store['bur.hero.1']).pendingDrops,list,'written at the moment of the victory')
 // The tab that did not see it fights its own fight, and none of it is kept.
 twin('for(const u of named())slay(u)');assert.equal(JSON.stringify(JSON.parse(store['bur.hero.1']).pendingDrops),JSON.stringify(list));assert(twin('saveIssue').includes('іншій вкладці'))
 for(const pause of [0,5e3,3600e3]){now+=pause;g=open(store,pause+9);g('for(const u of named())slay(u);run(5);hero.dead=0;hero.hp=1;hit(mobs[0],hero,1e6);run(5);for(const u of named())slay(u)');assert.equal(things(g),won,'the same two things, not thrown anew')}
 g('reviewDrops();packDrops();hide()');assert.equal(g('pendingDrops.length'),full?2:0);assert.equal(things(open(store)),won)
}
// A victory kept by an older version stays a victory: no second reward, no fight.
{
 const g=open({'bur.hero.1':JSON.stringify({...HERO,quests:{book:4,bell:{silent:true,paid:false},silver:{won:true,paid:false}}})})
 g('for(const u of named())slay(u);run(60)');assert.equal(g('pendingDrops.length'),0);assert(g('named().every(u=>u.dead>0)'))
}
console.log('Trophies of the named passed')
