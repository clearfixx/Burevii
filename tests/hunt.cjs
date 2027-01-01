// CORE-12B. Hunting the two bosses again: the wait, the return, the strength, the story that is not told twice, and the six things.
const {load,seeded}=require('./runtime.js'),assert=require('node:assert/strict')
const KEY='bur.hero.1',gear=[0,1,2,3,4,5].map(j=>({j,q:3,n:24,level:20})),IDS=['silver','bell'],NAME={silver:'Сиволап',bell:'Дзвонар'},LAND={silver:[12,18],bell:[25,30]}
const hero=(o={})=>({a:[27,27,3,3,24,3],eq:[...gear,{j:6,q:0,n:12,level:20,belt:'warrior'}],potions:[],potion:'major',bag:[],storage:[],lv:28,xp:0,points:0,gold:500,k:40,deaths:0,boss:0,v:2,skills:{},found:[],quests:{book:4},difficulty:0,place:0,...o})
const open=(h,store={},{seed=3,slot='1',now=1.8e12}={})=>{if(h)store['bur.hero.'+slot]=JSON.stringify(h);const g=load({store,search:'?journey='+slot+'&march=4',random:seeded(seed),now});g.json=c=>JSON.parse(g('JSON.stringify('+c+')'));g.store=store
 if(!g('journeyFailed'))g("hide();crossing.paused=false;var news=[];for(const t of hunting.events)hunting.on(t,e=>news.push({...e}));var foe=id=>mobs.find(u=>quarryOf(u)===id),away=()=>{hero.x=0;hero.y=100;for(const u of mobs)if(!quarryOf(u))u.dead=1e6},walk=t=>{for(let i=0;i<t;i++){keys=i%2?{KeyA:1}:{KeyD:1};for(let j=0;j<10;j++)tick(.1);if(hero.dead)break}keys={}},slay=id=>{const u=foe(id);hero.hp=calc().hp;hero.x=u.x+40;hero.y=u.y;const n=pendingDrops.length;hit(hero,u,1e9);return pendingDrops.slice(n)};away()");return g}
const read=g=>JSON.parse(g.store[KEY]),near=(a,b,e,m)=>assert(Math.abs(a-b)<=e,`${m}: ${a} ≠ ${b}`)
// ---- 1. The first meeting is as it was; the wait is active play only; he returns only when nobody is near.
for(const id of IDS){
 const g=open(hero());const first=g.json(`getBoss('${id}')`);assert.deepEqual([first.state,first.storyWon,first.wins,first.available,first.respawn.left],['story',false,0,false,null]);assert.equal(g(`foe('${id}').lv`),Math.min(28,LAND[id][1]),'the story boss keeps the level of his land')
 const plain=g.json(`(()=>{const u=foe('${id}'),f=foeStats(foeKeys[u.name],s.lv,0,regions.find(r=>r.id===u.region));return [u.max,u.atk,f.max,f.atk]})()`);assert.deepEqual(plain.slice(0,2),plain.slice(2))
 g(`slay('${id}')`);assert.deepEqual(g.json(`[s.hunts.${id}.wins,s.hunts.${id}.left,getBoss('${id}').state]`),[1,1200,'waiting']);assert.equal(read(g).hunts[id].wins,1,'in the save at once')
 g('away();walk(100)');near(g(`s.hunts.${id}.left`),1100,1,'walking');g('for(let i=0;i<600;i++)tick(.1)');near(g(`s.hunts.${id}.left`),1070,1.5,'thirty idle seconds count, the next thirty do not')
 const left=g(`s.hunts.${id}.left`);g('document.hidden=true;walk(20);document.hidden=false');assert.equal(g(`s.hunts.${id}.left`),left,'a hidden page');g('openPanel("x","y");last=0;for(let i=1;i<60;i++)loop(i*16);hide()');assert.equal(g(`s.hunts.${id}.left`),left,'a menu')
 // Between sessions the wait neither runs nor starts anew.
 g('save()');const h=open(null,g.store,{now:1.8e12+9e8});near(h(`s.hunts.${id}.left`),left,1e-9,'a fortnight later');assert(h(`foe('${id}').dead>0`))
 h('walk(1)');h(`s.hunts.${id}.left=2;hero.x=foe('${id}').home[0]+300;hero.y=foe('${id}').home[1];for(const u of mobs)if(!quarryOf(u))u.dead=1e6`);h('for(let i=0;i<8;i++){hero.strife=4;tick(.5);hero.x=foe("'+id+'").home[0]+300;hero.y=foe("'+id+'").home[1]}');assert.deepEqual(h.json(`[foe('${id}').dead>0,getBoss('${id}').state,getBoss('${id}').available,news.length]`),[true,'near',false,0],'never beside the hero')
 h('away();tick(.1)');assert.deepEqual(h.json(`[foe('${id}').dead,getBoss('${id}').state,getBoss('${id}').available]`),[0,'alive',true]);assert.deepEqual(h.json('news.map(e=>[e.type,e.boss,e.name,e.level])'),[['bossReady',id,NAME[id],28]]);h('tick(.1)');assert.equal(h('news.length'),1,'told once')
 assert.deepEqual(h.json(`[foe('${id}').x,foe('${id}').y]`).map(Math.round),h.json(`foe('${id}').home`).map(Math.round));assert.equal(h(`foe('${id}').hp===foe('${id}').max`),true)
 // Alive stays alive through a reload, with the same strength, and a flight from him brings no second one.
 const strong=h.json(`[foe('${id}').max,foe('${id}').atk,foe('${id}').lv]`);h('save()');const t=open(null,h.store);assert.deepEqual(t.json(`[foe('${id}').max,foe('${id}').atk,foe('${id}').lv,foe('${id}').dead]`),[...strong,0])
}
// ---- 2. The story is told once: flags, rewards, words, the certain first thing. A reload gives nothing again.
for(const id of IDS){
 const g=open(hero({quests:{book:4,bell:{silent:true,paid:true},silver:{won:true,paid:true}},found:[1,2,3],hunts:{[id]:{wins:1,left:0,misses:0,found:[]}}}));g("msg='';exclusiveFrom=()=>[];fortuneFrom=()=>[];potionFrom=()=>null")
 const before=g.json('[s.found,west.bell.silent,west.bell.paid,west.tracking.won,west.tracking.paid]');assert.equal(g(`foe('${id}').hunted`),true);const gold=g('s.gold'),xp=g('s.xp'),things=g.json(`slay('${id}')`)
 assert.deepEqual(g.json('[s.found,west.bell.silent,west.bell.paid,west.tracking.won,west.tracking.paid]'),before);assert.equal(g('msg'),'','no words of the story');assert.equal(g('s.gold')-gold,g(`coinsFrom(foe('${id}'))`),'coins of one enemy, no purse of a quest');assert(g('s.xp')>xp);assert.equal(things.length,1)
 const state=()=>g.json('[s.hunts,s.gold,pendingDrops]'),was=state(),h=open(null,g.store,{seed:77});assert.deepEqual(h.json('[s.hunts,s.gold,pendingDrops]'),was);h(`if(!foe('${id}').dead)slay('${id}');walk(5)`);assert.equal(h(`s.hunts.${id}.wins`),2);assert.equal(h('pendingDrops.length'),was[2].length,'the fallen one gives nothing after a reload')
}
{
 // The certain rare thing belongs to the first victory alone.
 const g=open(hero());g("exclusiveFrom=()=>[];fortuneFrom=()=>[]");const q=(hunted)=>g.json(`(()=>{const u=foe('bell');u.hunted=${hunted};return Array.from({length:400},(_,i)=>lootFrom(u,lootSeed(i))[0].q)})()`);assert(q(false).every(x=>x>=2));assert(q(true).filter(x=>x<2).length>250)
}
// A hero who had won before these rules waits once and can hunt; the unbeaten one is not touched. Quests stay as they were.
{
 const g=open(hero({quests:{book:4,silver:{won:true,paid:false}}}));assert.deepEqual(g.json('s.hunts'),{silver:{wins:1,left:1200,misses:0,found:[]}});assert.equal(g("foe('bell').dead"),0);assert.equal(g('west.tracking.paid'),false);g('save()');assert.deepEqual(read(g).quests.silver,{won:true,paid:false})
 g("s.hunts.silver.left=.05;away();walk(1)");assert.equal(g("foe('silver').dead"),0);g("slay('silver')");assert.equal(g('west.tracking.paid'),false,'the hunter still owes for the first one');assert.equal(g('west.tracking.won'),true)
}
// In the caves the wait goes on, and he rises when the hero is out.
{
 const g=open(hero({hunts:{silver:{wins:1,left:30,misses:0,found:[]}},quests:{book:4,silver:{won:true,paid:true}}}));g("{const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+40;passGate(2);hide()}for(const u of mobs)u.dead=1e6;for(let i=0;i<400;i++){hero.strife=4;tick(.1)}")
 assert.equal(g('s.hunts.silver.left'),0);assert.deepEqual(g.json("[getBoss('silver').state,getBoss('silver').storyWon,news.length]"),['near',true,0]);g('comeOut();away();tick(.1)');assert.equal(g("getBoss('silver').state"),'alive')
}
// ---- 3. Strength: never below his first level; level and loot follow the hero; a level alone never makes it harder.
{
 const g=open(hero({hunts:{silver:{wins:1,left:0,misses:0,found:[]},bell:{wins:1,left:0,misses:0,found:[]}},quests:{book:4,bell:{silent:true,paid:true},silver:{won:true,paid:true}}}))
 const at=(id,lv)=>g.json(`(()=>{s.lv=${lv};for(const u of mobs)fitFoe(u,true);const u=foe('${id}'),v=heroStats(${lv},Array(6).fill(Math.floor(${lv-1}/2)),${JSON.stringify(gear)});return {lv:u.lv,max:u.max,atk:u.atk,armor:u.armor,loot:spoilsLevel(u),xp:victoryXp(u),blows:u.max/strikeDamage(v,u,false)/v.rate,harm:takenDamage(v,u,false)/v.hp}})()`)
 for(const id of IDS){const first=LAND[id][0];for(const lv of [5,first,first+1,first+9,45,60]){const r=at(id,lv);assert.equal(r.lv,Math.max(first,lv));assert.equal(r.loot,Math.min(r.lv,lv+3));assert(r.xp>0)}
  let last=null;for(let lv=first;lv<=60;lv++){const r=at(id,lv);if(last){assert(r.max>=last.max&&r.atk>=last.atk,'he grows too');assert(r.xp>last.xp,'and pays more')}last=r}
  // Same things, attributes of the level: the fight hardly changes, and with the new things of that level it gets easier (docs/data/core12/scale.json).
  for(const lv of [first,first+10,40]){const a=at(id,lv),b=at(id,lv+5);assert(b.blows<=a.blows*1.07&&b.harm<=a.harm*1.02,`${id} ${lv}: ${b.blows/a.blows} ${b.harm/a.harm}`)}}
 g('s.lv=40;for(const u of mobs)fitFoe(u,true)');const own=g.json("(()=>{const out=[];for(let i=0;i<60;i++){s.hunts.bell.misses=9;out.push(...exclusiveFrom(foe('bell'),lootSeed('l'+i)))}return out})()");assert(own.length>20&&own.every(o=>(o.level||40)===40),'things of the level of the fight')
 g('s.difficulty=2;for(const u of mobs)fitFoe(u,true)');const hard=g.json("[foe('bell').max,foe('bell').atk]");g('s.difficulty=0;for(const u of mobs)fitFoe(u,true)');near(hard[0]/g("foe('bell').max"),1.62,.01,'difficulty');near(hard[1]/g("foe('bell').atk"),1.45,.01,'difficulty')
}
// ---- 4. The throw: twenty in a hundred, more after every miss, never more than half; one more look at a thing already found.
{
 const g=open(hero());assert.deepEqual(g.json('[0,1,2,8,9,99].map(huntChance)').map(x=>+x.toFixed(3)),[.2,.237,.274,.496,.5,.5])
 g("var u=foe('silver');slayQuarry(u);var seq=[];var dice=()=>seq.shift()??.5");const go=(list)=>g.json(`(()=>{seq=${JSON.stringify(list)};return exclusiveFrom(u,dice)})()`)
 assert.deepEqual(go([.2]),[]);assert.equal(g('s.hunts.silver.misses'),1);assert.deepEqual(go([.238]),[]);const a=go([.27,0]);assert.equal(a[0].relic,'silverfang');assert.equal(g('s.hunts.silver.misses'),0);assert.deepEqual(g.json('s.hunts.silver.found'),['silverfang'])
 assert.equal(go([0,0,.5])[0].relic,'silverhide','a copy: thrown again');assert.equal(go([0,0,.4])[0].relic,'silverhide','again a copy: it stays');assert.deepEqual(g.json('s.hunts.silver.found'),['silverfang','silverhide']);assert.equal(go([0,.99])[0].relic,'silverstep')
 assert.deepEqual(g.json("news.filter(e=>e.type==='exclusiveFound').map(e=>[e.id,e.fresh,e.found,e.total,e.item.relic])"),[['silverfang',true,1,3,'silverfang'],['silverhide',true,2,3,'silverhide'],['silverhide',false,2,3,'silverhide'],['silverstep',true,3,3,'silverstep']])
 // The first victory has its chance too, and the real victory brings the thing into the save.
 let got=0;for(let i=0;i<40;i++){const h=open(hero(),{},{seed:100+i*37}),list=h.json("slay('bell')");const own=list.filter(o=>o.relic);if(own.length){got++;assert.deepEqual(read(h).hunts.bell.found,[own[0].relic]);assert(read(h).pendingDrops.some(o=>o.relic===own[0].relic))}else assert.equal(read(h).hunts.bell.misses,1)}assert(got>=2&&got<=18,'first victories with a thing: '+got)
}
// ---- 5. From nowhere else: every enemy, every profile, the channel, the trader, the ordinary unique of the boss himself.
{
 const g=open(hero({lv:30}));const r=g.json(`(()=>{const keys=Object.values(quarry).flatMap(q=>q.things),hits=[],see=(o,w)=>{if(o&&keys.includes(o.relic))hits.push(w)};lootSettings.minQuality=5
  for(const p of Object.keys(lootProfiles)){lootSettings.profile=p;for(const u of mobs)for(let i=0;i<12;i++)for(const h of quarryOf(u)?[true,false]:[false])for(const o of lootFrom({...u,hunted:h},lootSeed([p,u.name,i,h].join())))see(o,'loot '+u.name)}
  lootSettings.profile='development';lootSettings.minQuality=0;for(const u of [foe('bell'),foe('silver'),mobs[0]])for(let i=0;i<800;i++){see(specialThing(5,u,lootSeed('c'+i)),'channel');see(uniqueFrom(u,{},lootSeed('q'+i)),'unique')}
  for(let i=0;i<300;i++){for(const o of showcase(i))see(o,'trader');see(roll(1,lootSeed(i)),'roll');see(generateItem({quality:5},lootSeed(i)),'generator')}for(const o of stock)see(o,'stock');for(const u of mobs)if(!quarryOf(u))see(exclusiveFrom(u,()=>0)[0],'throw');return [...new Set(hits)]})()`)
 assert.deepEqual(r,[]);assert.equal(g('lootSettings.profile'),'development')
}
// ---- 6. The things themselves: sound, unique, forged, repaired, kept by a save, shown without a hole in the text.
const THINGS={silverfang:[4,'Ікло Сиволапа'],silverhide:[1,'Шкура ватажка'],silverstep:[3,'Вовчий крок'],lastpeal:[0,'Останній передзвін'],bellseal:[4,'Печатка мовчання'],bellvow:[5,'Обітниця Дзвонаря']}
for(const [key,[slot,name]] of Object.entries(THINGS)){
 const g=open(hero({lv:30}));g(`var o=generateItem({unique:'${key}',level:30},5);s.bag=[o];s.eq[${slot}]=null`);const o=g.json('o');assert.deepEqual([o.j,o.q,o.relic,g('title(o)'),g.json('itemFaults(o)')],[slot,5,key,name,[]])
 for(const f of ['openInventory(false)','item(0)','item(0,false)']){g(f);assert(!/undefined|NaN|null/.test(g.elements.panel.innerHTML),f)}assert(g.elements.panel.innerHTML.includes(name));assert(!/undefined|NaN/.test(g('details(o)')))
 g('act(0,0)');assert.equal(g(`s.eq[${slot}]?.relic`),key);const fresh=g.json('calc()'),raw=g.json('calc().raw');g(`s.eq[${slot}].wear=80`);const worn=g.json('calc().raw');for(const k of ['beast','surge','stun','lasting','vow'])if(raw[k])assert(worn[k]<raw[k]&&worn[k]>0,'wear weakens '+k);assert(g(`repairCost(s.eq[${slot}])`)>0);g(`s.eq[${slot}].wear=0`);assert.deepEqual(g.json('calc()'),fresh)
 assert(g(`forgeCap(s.eq[${slot}])`)>=3);g(`s.eq[${slot}].plus=2;s.eq[${slot}].n+=2;save()`);const h=open(null,g.store);assert.deepEqual(h.json(`s.eq[${slot}]`),g.json(`s.eq[${slot}]`));assert.equal(h(`title(s.eq[${slot}])`),name)
}
// ---- 7. What each property does, in the game itself.
const wear=(key,o={})=>{const g=open(hero({lv:30,...o}));if(key)g(`{const o=generateItem({unique:'${key}',level:30},5);s.eq[o.j]=o}`);g("hero.hp=calc().hp;for(const u of mobs)fitFoe(u,true);var boar=mobs.find(u=>u.kind==='boar'),guard=mobs.find(u=>u.kind==='knight'&&!u.bell)");return g}
{
 const g=wear('silverhide');assert.deepEqual(g.json("[12,45].map(level=>heroStats(45,s.a,[null,generateItem({unique:'silverhide',level},1)]).raw.beast)"),[20,20],'a percentage does not grow with the level');for(const [foe,k] of [['boar',.8],["mobs.find(u=>u.pack)",.8],["foe('silver')",.8],['guard',1],["foe('bell')",1]])near(g(`warded(calc(),${foe})`),k,1e-9,foe);assert(g('takenDamage(calc(),boar,false)')<g("(()=>{const a=calc();a.raw.beast=0;return takenDamage(a,boar,false)})()"))
}
{
 const g=wear('silverstep');g('away();hero.walk=true');const run=()=>g('(()=>{hero.x=-100;hero.y=100;vx=vy=0;keys={KeyD:1};for(let i=0;i<30;i++)tick(1/60);const x=hero.x;for(let i=0;i<30;i++)tick(1/60);keys={};return (hero.x-x)*2})()');const slow=run();g('var v=mobs[0];v.dead=0;v.hp=1;hit(hero,v,9)');const fast=run();near(fast/slow,1.3,.03,'the chase');g('for(let i=0;i<300;i++)tick(1/60)');near(run()/slow,1,.01,'and it ends');assert.equal(g("news.filter(e=>e.type==='surgeStarted').length"),1)
 const n=wear(null);n('away();var v=mobs[0];v.dead=0;v.hp=1;hit(hero,v,9)');assert.equal(n('surgeLeft'),0)
}
{
 const g=wear('lastpeal');g("away();guard.dead=0;guard.hp=guard.max=1e9;guard.x=30;guard.y=-200;hero.x=0;hero.y=-200;rand2=0;var n=0;for(let i=0;i<4000;i++){guard.stun=0;guard.steady=0;stunFoe(guard,calc());if(guard.stun)n++}");near(g('n/4000'),.15,.025,'chance')
 g("guard.steady=0;guard.wind=.2;while(!(guard.stun>0))stunFoe(guard,calc())");near(g('guard.stun'),1.2,1e-9,'an ordinary one');assert.equal(g('guard.wind'),0);const at=g.json('[guard.x,guard.y]');g("hero.x=100;hero.y=-200;crossing.paused=false;var hp=hero.hp,peal=heroStats;heroStats=(...a)=>{const v=peal(...a);v.raw.stun=0;return v};guard.stun=1.2;for(let i=0;i<60;i++)tick(1/60)");assert.deepEqual(g.json('[guard.x,guard.y]'),at,'no step');assert.equal(g("news.some(e=>e.type==='enemyStunned')"),true)
 g("hero.x=guard.x+45;hero.y=guard.y;guard.stun=1.2;guard.cd=0;guard.wind=0;hero.hp=calc().hp;var was=hero.hp;for(let i=0;i<70;i++)tick(1/60)");assert.equal(g('hero.hp>=was'),true,'no blow');g('for(let i=0;i<400;i++)tick(1/60)');assert(g('hero.hp<was||s.deaths>0'),'afterwards he strikes again')
 g("heroStats=peal;var b=foe('bell');b.dead=0;b.steady=0;b.stun=0;while(!(b.stun>0))stunFoe(b,calc())");near(g('b.stun'),.6,1e-9,'a boss shakes it off sooner');g('var hits=0;for(let i=0;i<500;i++){b.stun=0;stunFoe(b,calc());if(b.stun)hits++}');assert.equal(g('hits'),0,'never twice in a row')
 // On his own ground and in a chase: a western patrol, and a beast of the first land. And the axe does it in a real blow.
 for(const who of ["mobs.find(u=>u.western&&u.kind==='knight'&&!u.bell)","mobs.find(u=>!u.western&&!u.pack&&!u.lake&&u.kind!=='spirit'&&u.y>-500)"]){const t=wear('lastpeal');t(`heroStats=(f=>(...a)=>{const v=f(...a);v.raw.stun=0;return v})(heroStats);away();var q=${who};q.dead=0;q.hp=q.max=1e9;[q.x,q.y]=q.home||[q.x,q.y];hero.x=q.x+105;hero.y=q.y;q.state='chase';q.anchor=[q.x,q.y];q.intent='rest';scatterBodies();var x0=q.x;q.stun=1;for(let i=0;i<50;i++)tick(1/60)`);assert.equal(t('q.x'),t('x0'),'held '+who);t('for(let i=0;i<60;i++)tick(1/60)');assert(t('Math.abs(q.x-x0)')>8,'goes on '+who)}
 {const t=wear('lastpeal');t("away();guard.dead=0;guard.hp=guard.max=1e9;guard.x=40;guard.y=-200;hero.x=0;hero.y=-200;for(let i=0;i<300&&!guard.stun;i++){guard.steady=0;barbarianStrike(guard,calc())}");assert(t('guard.stun>0'),'a landed blow')}
 // Without the axe no dice are thrown at all.
 const n=wear(null);n('var d=0,old=rand;');assert.equal(n('(()=>{const a=calc();guard.steady=0;for(let i=0;i<500;i++)stunFoe(guard,a);return guard.stun||0})()'),0)
}
{
 const g=wear('bellseal',{potions:Array(12).fill('minor')});near(g('hinder(10,calc())'),7,1e-9,'the seal');g('hero.hp=20;usePotion("minor")');near(g('s.potionWait'),3.5,1e-9,'the flask');near(g('getPotionCooldown().total'),3.5,1e-9,'the flask');g("away();guard.dead=0;guard.hp=1e9;guard.x=40;guard.y=-200;hero.x=0;hero.y=-200;tick(1/60)");near(g('hero.strife'),2.8,1e-9,'weariness');near(wear(null)('hinder(10,calc())'),10,1e-9,'without it')
}
{
 const g=wear('bellvow');g('hero.hp=calc().hp*.36');assert.equal(g('warded(calc(),guard)'),1);g('hero.hp=calc().hp*.34');near(g('warded(calc(),guard)'),.7,1e-9,'the vow');g('{const o=generateItem({unique:"silverhide",level:30},5);s.eq[1]=o;hero.hp=calc().hp*.3}');near(g('warded(calc(),boar)'),.56,1e-9,'both')
}
{
 // Life steal: within the bounds of a unique thing and under the common cap, with the set and another source.
 const g=wear('silverfang');for(let i=0;i<60;i++){const n=g(`generateItem({unique:'silverfang',level:30},${i}).leech`);assert(n>=8&&n<=15)}g("s.eq[4].leech=15;s.eq[0]={j:0,q:5,n:30,level:30,leech:15}");assert.equal(g('calc().leech'),20);assert.equal(g('survival.getLifestealStats().sum'),30)
}
// ---- 8. What the book of trophies reads: known things stay known when they are sold; only copies go out.
{
 const g=open(hero());g("var u=foe('bell');slayQuarry(u);u.dead=1;var seq=[0,.4];var got=exclusiveFrom(u,()=>seq.shift()??.5);s.bag.push(...got)");let b=g.json("getBoss('bell')");assert.equal(b.things.length,3);assert.deepEqual(b.things.map(t=>[t.id,t.found,t.owned]),[['lastpeal',false,false],['bellseal',true,true],['bellvow',false,false]]);g('s.bag=[];west.bell.silent=true;save()');const h=open(null,g.store);b=h.json("getBoss('bell')");assert.deepEqual([b.things[1].found,b.things[1].owned,b.found,b.total,b.wins,b.storyWon],[true,false,1,3,1,true])
 assert.deepEqual(h.json('hunting.getBosses().map(b=>b.id)'),IDS);assert.equal(h("getBoss('x')"),null);assert.equal(h("getBoss('constructor')"),null);assert.equal(h("getExclusive('silence')"),null);h("getBoss('bell').things.length=0;getBoss('bell').home[0]=5;hunting.rules.respawn=1");assert.equal(h("getBoss('bell').things.length"),3);assert.equal(h("foe('bell').home[0]"),-1410);assert.equal(h('huntRules.respawn'),1200)
 for(const t of h.json("getBoss('silver').things"))assert(t.name&&t.slotName&&t.traits.every(x=>x.about),JSON.stringify(t))
 assert.equal(h('statistics.get().hero.bosses.length')>0,true);h("s.hunts.bell.left=0;away();walk(1)");h("slay('bell')");assert.equal(h("statistics.get().session.bosses.find(b=>b.id==='bell').victories"),1)
}
// ---- 9. The save: every strange record is refused and not overwritten; a sound one goes through the backup; slots are apart.
{
 const won={book:4,bell:{silent:true,paid:true}},fine={wins:2,left:600.5,misses:3,found:['bellvow']},ok=h=>{const store={[KEY]:JSON.stringify(h)},g=open(null,store);return !g('journeyFailed')}
 assert(ok(hero({quests:won,hunts:{bell:fine}})));assert(ok(hero()));assert(ok(hero({quests:won,hunts:{bell:{...fine,found:['laterthing']}}})),'a thing of a later game')
 for(const bad of [[],5,'x',{wolf:fine},{bell:null},{bell:{...fine,wins:0}},{bell:{...fine,wins:1.5}},{bell:{...fine,left:-1}},{bell:{...fine,left:1201}},{bell:{...fine,left:'9'}},{bell:{...fine,misses:-1}},{bell:{...fine,found:'x'}},{bell:{...fine,found:['bellvow','bellvow']}},{bell:{...fine,found:['<b>']}},{bell:{...fine,found:[7]}},{bell:{...fine,found:['__proto__']}}])assert(!ok(hero({quests:won,hunts:bad})),JSON.stringify(bad))
 const g=open(hero({quests:won,hunts:{bell:fine}}));assert.deepEqual(g.json(`parseBackup(JSON.stringify({format:'burevii-hero-1',hero:JSON.parse(localStorage['${KEY}'])})).hunts.bell.found`),['bellvow']);const o=open(hero(),g.store,{slot:'2'});assert.equal(o('s.hunts??null'),null)
}
console.log('Hunt passed')
