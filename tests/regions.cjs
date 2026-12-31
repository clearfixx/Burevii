// CORE-09.2. Regional levels: bounds, early visits, fading experience, loot by danger. Today's campaign is untouched.
const {load,seeded}=require('./runtime.js'),assert=require('node:assert/strict')
const field=lv=>{const g=load({search:'?art=light&world=west&march=4&view=free&ux=hud&lv='+lv,random:seeded(4)});g('hide();crossing.paused=false;collectDrop=()=>{}');g.json=c=>JSON.parse(g('JSON.stringify('+c+')'));g.level=n=>g(`s.lv=${n};for(const u of mobs)fitFoe(u,true)`);return g}
const WANT={camp:[1,5],crossing:[4,8],mill:[6,10],kilns:[8,12],ford:[9,13],ridge:[10,15],grove:[12,18],watch:[15,20],east:[17,23],valley:[20,27],chapel:[25,30]}
const g=field(12)
assert.deepEqual(Object.fromEntries(g.json('regions').map(r=>[r.id,[r.min,r.max]])),WANT)
// ---- Landmarks lie where the names say, every enemy and every free step has a land.
for(const [x,y,id] of [[0,216,'camp'],[-57,-82,'camp'],[-740,-626,'crossing'],[0,-755,'crossing'],[-1270,135,'mill'],[-560,58,'mill'],[-2270,-105,'kilns'],[-1960,-620,'ford'],[-1130,-1060,'ford'],[-1000,-1060,'crossing'],[-740,-1310,'ridge'],[-740,-1560,'ridge'],[-2530,-1700,'grove'],[-2680,-2310,'grove'],[-1550,-2140,'watch'],[62,-1680,'east'],[125,-4040,'east'],[-1630,-2420,'watch'],[-1540,-3250,'valley'],[-2220,-3860,'valley'],[-1530,-3990,'chapel'],[-1410,-4200,'chapel']])assert.equal(g(`regionAt(${x},${y}).id`),id,[x,y].join())
assert.equal(g('mobs.every(u=>u.region)'),true)
const count=g.json('mobs.reduce((n,u)=>{n[u.region]=(n[u.region]||0)+1;return n},{})');assert.equal(Object.values(count).reduce((a,b)=>a+b),137);assert.equal(Object.keys(count).length,11)
assert.equal(g('west.bell.keeper.region'),'chapel');assert.equal(g('mobs.find(u=>u.silver).region'),'grove')
// ---- Levels follow the hero only inside the bounds, whoever he is and wherever he stands.
for(const lv of [1,5,10,15,20,25,30,60]){g.level(lv);for(const u of g.json('mobs.map(u=>[u.region,u.lv])'))assert.equal(u[1],Math.min(WANT[u[0]][1],Math.max(WANT[u[0]][0],lv)))}
g.level(12);const before=g('mobs[8].lv');g('hero.x=-1530;hero.y=-3990;mobs[8].x=-1530;mobs[8].y=-3990;fitFoe(mobs[8],true)');assert.equal(g('mobs[8].lv'),before,'a land is where he lives, not where he is met')
g.level(9);g('s.xp=need()-1;gain(1)');assert.equal(g('s.lv'),10);assert.equal(g("mobs.find(u=>u.region==='crossing').lv"),8);assert.equal(g("mobs.find(u=>u.region==='ridge').lv"),10)
// ---- Equal levels are equal everywhere; below the bound danger grows smoothly.
{
 const f=(key,lv,id)=>g.json(`foeStats('${key}',${lv},0,${id?`regions.find(r=>r.id==='${id}')`:'null'})`)
 assert.deepEqual(f('knight',22,'valley'),f('knight',22));let last=f('knight',20,'valley').atk
 for(let lv=19;lv>=1;lv--){const a=f('knight',lv,'valley');assert.equal(a.lv,20);assert(a.atk>=last&&a.max>=f('knight',20,'valley').max);last=a.atk}
 assert(f('knight',15,'valley').atk/f('knight',20,'valley').atk<1.5);assert(f('knight',8,'valley').atk/f('knight',20,'valley').atk>5)
}
// ---- Experience: full inside, fading above, no gain in hunting the strong.
{
 const xp=(key,lv,id)=>g(`foeReward('${key}',${lv},0,regions.find(r=>r.id==='${id}'))`)
 for(const id of Object.keys(WANT)){const [a,b]=WANT[id];let last=Infinity
  for(let lv=b;lv<=b+30;lv++){const x=xp('bear',lv,id);assert(x<=last&&x>=1);last=x}
  assert(last<=xp('bear',b,id)*.08,'thirty levels later almost nothing')}
 for(const lv of [1,5,10,15])for(const key of ['boar','knight','bear'])assert(xp(key,lv,'chapel')<=Math.round((4+lv+3)*g.json('rules.foes')[key][4]),'at most three levels above the hero')
 assert(xp('knight',10,'ridge')>=xp('knight',10,'camp')*1.8,'the camp stops feeding a grown hero')
}
// ---- Loot and coins follow the danger, never far above the hero. The generous table itself is the same.
{
 g('lootSettings.profile="development";s.k=50;s.difficulty=0')
 const drop=(lv,id,profile='development')=>{g.level(lv);return g.json(`(()=>{lootSettings.profile='${profile}';const u=mobs.find(u=>u.region==='${id}'&&!u.pack&&!u.lake),r=[];for(let i=0;i<300;i++)r.push(...lootFrom(u));lootSettings.profile='development';return r.map(o=>[o.level,o.ilvl??o.level,itemFaults(o).length])})()`)}
 for(const profile of ['development','proposal']){
  for(const [level,ilvl,bad] of drop(30,'camp',profile)){assert.equal(level,5);assert.equal(ilvl,5);assert.equal(bad,0)}
  for(const [level,ilvl] of drop(10,'chapel',profile)){assert.equal(level,10);assert.equal(ilvl,13)}
  for(const [level,ilvl] of drop(22,'valley',profile)){assert.equal(level,22);assert.equal(ilvl,22)}
 }
 assert.equal(drop(30,'camp').length,300,'one thing from everybody, as before')
 g.level(30);const pay=g("coinsFrom(mobs.find(u=>u.region==='camp'))"),far=g("coinsFrom({...mobs.find(u=>u.region==='camp'),region:'chapel',lv:30})");assert(pay<far)
}
// ---- What signs and maps may ask.
g.level(12)
assert.deepEqual(g.json('[[0,216],[-740,-1310],[-1550,-2140],[-1530,-3990]].map(([x,y])=>{const r=regionInfo(x,y);return [r.name,r.recommended,r.max,r.foes,r.danger,r.gap]})'),[['Табір Вільних',1,5,5,'calm',0],['Хребет Вітрів',10,15,12,'fair',0],['Біла Варта',15,20,15,'risky',3],['Каплиця останньої варти',25,30,25,'deadly',13]])
assert(g('regionInfo(0,216).experience<.5&&regionInfo(-740,-1310).experience===1'))
// ---- No regions in the caves, in today's campaign and on the smaller field maps: everything as it was.
g("s.quests={book:2};clearRubble();{const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+40};passGate(2);hide()")
assert.equal(g('regionInfo()'),null);assert(g('mobs.every(u=>!u.region&&u.lv===12)'));g('comeOut()');assert.equal(g('mobs.every(u=>u.region)'),true)
for(const search of ['?journey=1','?art=light&world=west&march=3&view=free&ux=hud&lv=20','']){const o=load({search,random:seeded(4)});o('s.lv=20;for(const u of mobs)fitFoe(u,true)');assert(o('mobs.every(u=>!u.region&&u.lv===20)'),search);assert.equal(o('regionInfo(0,0)'),null);assert.equal(o('victoryXp(mobs[0])'),o("foeReward(foeKeys[mobs[0].name],20)"));assert.equal(o('spoilsLevel(mobs[0])'),20)}
console.log('Regional levels passed')
