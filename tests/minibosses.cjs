// CORE-09.3. Дзвонар and Сиволап: numbers of their own, a certain reward, one death in a campaign.
const {load,seeded}=require('./runtime.js'),assert=require('node:assert/strict'),{arena,series}=require('../tools/audit/combat.cjs')
const g=load({search:'?art=light&world=west&march=4&view=free&ux=hud&lv=15',random:seeded(4)});g("hide();crossing.paused=false;s.k=50");const j=c=>JSON.parse(g('JSON.stringify('+c+')'))
g("var bell=west.bell.keeper,silver=mobs.find(u=>u.silver)")
// ---- Strength is counted once: no multiplier beside the row of its own.
for(const [who,key,id] of [['bell','bell','chapel'],['silver','silver','grove']]){
 assert.equal(g(`${who}.might`),undefined);assert.equal(g(`foeKeys[${who}.name]`),key);assert.equal(g(`lootRank(${who})`),'miniboss')
 for(const d of [0,1,2])assert(g(`(()=>{s.difficulty=${d};fitFoe(${who},true);const f=foeStats('${key}',s.lv,0,regions.find(r=>r.id==='${id}'));return ${who}.max===Math.round(f.max*challenge[${d}].hp)&&Math.abs(${who}.atk-f.atk*challenge[${d}].attack)<1e-9})()`))
}
g('s.difficulty=0');assert.equal(g('mobs.filter(u=>u.kind==="bear"&&!u.silver).every(u=>foeKeys[u.name]==="bear")&&mobs.filter(u=>u.name==="Крижаний дух").every(u=>foeKeys[u.name]==="spirit")'),true,'the common ones keep their rows')
assert(j("[victoryXp(silver),victoryXp(mobs.find(u=>u.kind==='bear'&&u.region==='grove'))]").reduce((a,b)=>a/b)>3.5)
// ---- Something always falls, in every profile and at every amount of the workshop.
for(const profile of ['development','proposal','release'])for(const amount of [1,.1,0])for(const who of ['bell','silver'])
 assert(j(`(()=>{lootSettings.profile='${profile}';lootSettings.amount=${amount};const r=Array.from({length:200},()=>lootFrom(${who}).length);lootSettings.profile='development';lootSettings.amount=1;return r})()`).every(n=>n>=1),[profile,amount,who].join())
assert.equal(j(`(()=>{lootSettings.amount=0;const n=lootFrom(mobs[8]).length;lootSettings.amount=1;return n})()`),0,'others obey the workshop')
assert.equal(g('lootSettings.profile'),'development');assert.equal(j('Array.from({length:50},()=>lootFrom(silver).length)').every(n=>n===1),true)
// ---- The fight at the levels of their lands, and the swing that can still be left.
assert.equal(g('foeWindup(silver)'),.95);assert.equal(g('foeInterval(silver)'),2.15);assert.equal(g('foeWindup(bell)'),.34)
{
 const a=arena(),r=(foe,lv,gear,o={})=>series(a,{foe,lv,gear,fights:8,...o})
 for(const [foe,lv] of [['Сиволап',12],['Сиволап',15],['Дзвонар',25],['Дзвонар',27]]){const x=r(foe,lv,1);assert(x.win===1&&x.kill.median>=8&&x.kill.median<=13,foe+lv+JSON.stringify(x.kill));assert(x.kill.median>r('Вартовий ×1,2',lv,1).kill.median*1.8,'longer than a common guard')}
 assert.equal(r('Дзвонар',15,1).win,0,'too early');assert(r('Сиволап',12,1,{style:'dance'}).lostHealth.max<.05,'whoever steps out of the swing is not hurt')
}
// ---- One death in a campaign: experience, coins, loot and the story are paid once, whatever is reloaded and when.
const HERO={a:[30,30,0,0,27,0],eq:Array(6).fill(null),bag:[],storage:[],lv:30,xp:0,points:0,gold:0,k:40,deaths:0,boss:0,v:2,skills:{},found:[],quests:{book:4},difficulty:0,place:0}
for(const pause of [0,5e3,40e3,3600e3]){
 const store={'bur.hero.1':JSON.stringify(HERO)};let now=1.8e12
 const open=()=>{const g=load({store,search:'?journey=1&march=4',random:seeded(5),now,expandedTest:true});g("hide();crossing.paused=false;var run=t=>{for(let i=0;i<t*10;i++)tick(.1)};var named=()=>mobs.filter(u=>u.bell||u.silver)");return g}
 let g=open();assert.equal(g('named().length'),2);assert.equal(g('named().every(u=>!u.dead&&!u.might)'),true)
 g('for(const u of named()){hero.x=u.x+40;hero.y=u.y;hit(hero,u,1e7)}');const paid=g('[s.k,s.gold,s.lv,s.xp,pendingDrops.length].join()');assert(g('pendingDrops.length>=2'))
 for(let i=0;i<3;i++){now+=pause;g=open();assert.equal(g('[s.k,s.gold,s.lv,s.xp,pendingDrops.length].join()'),paid);assert(g('west.bell.silent&&west.tracking.won'))
  g('hero.x=-1530;hero.y=-3980;run(20);hero.x=0;hero.y=200;run(90)');assert(g('named().every(u=>u.dead>0)'),'nobody comes back');g('save()')}
 // The story reward: once, although the cache is opened again after every reload.
 g('hero.x=-2640;hero.y=-1740;readHunterCache();hide()');const gold=g('s.gold');assert.equal(gold-Number(paid.split(',')[1]),85+65)
 for(let i=0;i<2;i++){now+=pause;g=open();g('hero.x=-2640;hero.y=-1740;readHunterCache();hide()');assert.equal(g('s.gold'),gold)}
}
// Saves made before this change, with the victory already in them, stay valid and silent.
{
 const store={'bur.hero.1':JSON.stringify({...HERO,quests:{book:4,bell:{silent:true,paid:true},silver:{won:true,paid:true}}})},g=load({store,search:'?journey=1&march=4',random:seeded(5),expandedTest:true})
 assert(g('!journeyFailed&&mobs.filter(u=>u.bell||u.silver).every(u=>u.dead>0)'))
}
console.log('Named enemies passed')
