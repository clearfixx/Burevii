// CORE-11G. The record of the game: it counts right, changes nothing, and a damaged one never costs the hero.
const {load,seeded}=require('./runtime.js'),assert=require('node:assert/strict')
const KEY='bur.hero.1',gear=[0,1,2,3,4,5].map(j=>({j,q:3,n:24,level:20})),hero=(o={})=>({a:[20,20,0,0,17,0],eq:[...gear,{j:6,q:0,n:12,level:20,belt:'warrior'}],potions:Array(12).fill(null),potion:'major',bag:[],storage:[],lv:20,xp:0,points:0,gold:5000,k:40,deaths:2,boss:0,v:2,skills:{},found:[],quests:{},...o})
const open=(h,store={},{seed=3,patch,slot='1'}={})=>{if(h)store['bur.hero.'+slot]=JSON.stringify(h);const draw=seeded(seed);let draws=0;const g=load({store,search:'?journey='+slot,random:()=>(draws++,draw()),now:1.8e12,...(patch?{patch}:{})});g.json=c=>JSON.parse(g('JSON.stringify('+c+')'));g.store=store;g.draws=()=>draws
 if(!g('journeyFailed'))g("hide();crossing.paused=false;var play=(t,dt=1/60)=>{for(let i=0;i<Math.round(t/dt);i++)tick(dt)},near=()=>mobs.filter(u=>!u.dead&&!u.pack).sort((a,b)=>D(a.x-hero.x,a.y-hero.y)-D(b.x-hero.x,b.y-hero.y))[0],chase=t=>{for(let i=0;i<t*60;i++){const u=near();if(!goal||goal.dead)goal=u;tick(1/60)}}");return g}
const near=(a,b,e,m)=>assert(Math.abs(a-b)<=e,`${m}: ${a} ≠ ${b}`)
const NAMES=['stepStats','tallyBlow','tallyVictory','tallyLoot','tallyGold','tallyHeal','tally']
// ---- 1. The same fights with and without the counting: every draw, every number, every thing is the same.
{
 const run=quiet=>{const g=open(hero({k:90}),{},{seed:11});if(quiet)for(const n of NAMES)g(n+'=()=>{}');g("chase(200);s.gold+=9;hero.x=0;hero.y=120;buyPotion('minor',3);hero.hp=30;usePotion('minor');chase(120);save()")
  const saved=JSON.parse(g.store[KEY]);delete saved.stats;return [g.draws(),JSON.stringify(saved),g("JSON.stringify([hero.hp,hero.x,hero.y,time,mobs.map(u=>[u.hp,u.x,u.y,u.dead])])"),g.json('getStatistics().hero')]}
 const [a,b]=[run(false),run(true)];assert.equal(a[0],b[0],'random draws');assert.equal(a[1],b[1]);assert.equal(a[2],b[2]);assert(a[3].victories>5&&a[3].damage.taken>0&&a[3].healing.regen>0,'there was something to count');assert.equal(b[3].victories,0)
}
// ---- 2. Time: steps and fights. Not standing about, not a hidden page; a menu and a pause make no steps at all.
{
 const g=open(hero()),t=()=>g.json('getStatistics().session.time');g('for(const u of mobs)u.dead=1e6;hero.x=0;hero.y=100;hero.strife=0;resetSession()')
 g('play(20)');near(t().active,20,.1,'a short stop counts');g('play(600)');near(t().active,30,.1,'a long one does not');assert.equal(t().battle,0)
 g("for(let i=0;i<10;i++){keys={KeyD:1};play(1);keys={KeyA:1};play(1)}keys={};");near(t().active,50,.2,'walking');g('document.hidden=true;keys={KeyD:1};play(5);document.hidden=false;keys={}');near(t().active,50,.2,'hidden')
 g("hero.x=0;hero.y=100;var u=mobs.find(u=>!u.pack);u.dead=0;u.hp=u.max=1e9;u.atk=0;u.x=30;u.y=100;resetSession();for(let i=0;i<2700;i++){u.x=hero.x+30;u.y=hero.y;hero.hp=calc().hp;tick(1/60)}");near(t().battle,45,.1,'fight');near(t().active,45,.1,'a long fight on one spot is play')
 // The frame loop itself: an open panel and a pause.
 g("resetSession();hero.walk=false;openPanel('x','y')");const at=t().active;g('last=0;for(let i=1;i<50;i++)loop(i*16)');assert.equal(t().active,at,'menu');g('hide();crossing.paused=true;for(let i=50;i<99;i++)loop(i*16)');assert.equal(t().active,at,'pause');g('crossing.paused=false;keys={KeyD:1};for(let i=99;i<160;i++)loop(i*16)');assert(t().active>at+.5)
}
// ---- 3. Gold: in − out is what the purse has gained, whatever happened; each deed under its own name.
{
 const g=open(hero({bag:[{j:1,q:2,n:14,level:18}]})),gold=()=>g.json('getStatistics().session.gold'),ends=()=>{const G=gold();assert.equal(G.earned-G.spent,g('s.gold')-5000);assert.equal(g('s.stats.purse'),g('s.gold'));return G}
 g("var u=near();hit(hero,u,1e7)");const coins=g('s.gold')-5000;assert.deepEqual(ends().bySource,{coins,sales:0,rewards:0})
 g("hero.x=0;hero.y=120;buyPotion('minor',2)");assert.equal(ends().byPurpose.potions,16);assert.equal(g("fillBelt('superior').ok"),false);assert.equal(ends().byPurpose.potions,16)
 g("s.eq[0].wear=40;repairScreen()");const bill=g('repairCost(s.eq[0])');g(`mend(-1,${bill})`);assert(bill>0);assert.equal(ends().byPurpose.repair,bill)
 const deal=(mode,o)=>{const n=g('s.gold');g(`modal=true;offer={mode:'${mode}',i:${o},o:serviceSource('${mode}')[${o}],price:quote('${mode}',serviceSource('${mode}')[${o}]).price};acceptOffer()`);return g('s.gold')-n}
 const forge=deal('forge',1);assert(forge<0);assert.equal(ends().byPurpose.forge,-forge);const sale=deal('sell',0);assert(sale>0);assert.equal(ends().bySource.sales,sale);const buy=deal('buy',0);assert(buy<0);assert.equal(ends().byPurpose.goods,-buy)
 // Storage refuses: the deal is undone, and the record knows nothing of it.
 const before=JSON.stringify(gold());g('var kept=save;save=()=>false');for(const m of ['forge','buy'])assert.equal(deal(m,2),0);assert.equal(g("buyPotion('minor').reason"),'storage');g("s.eq[1].wear=30;repairScreen()");g("mend(-1,repairCost(s.eq[1]))");g('hide();save=kept');assert.equal(JSON.stringify(gold()),before);ends()
 // A cache and a quest have no call of their own.
 g("hide();interact(boxes.find(b=>b.id&&!b.folio&&!b.hunterCache&&!s.found.includes(b.id)))");const found=ends().bySource.rewards;assert(found>0);g('hide();s.quests.book=3;modal=true;returnBook()');assert.equal(ends().bySource.rewards,found+g('book.gold'))
 // Unnamed gold right before a named deed, without a step between them.
 {const was=gold();g('s.gold+=50;hit(hero,near(),1e7)');assert.equal(ends().bySource.rewards,was.bySource.rewards+50)}
 // The page closes before the next step: the gold is not lost, only its name.
 g('s.gold+=77;save()');const h=open(null,g.store);h('tick(1/60)');assert.equal(h('s.stats.purse'),h('s.gold'));assert.equal(h.json('getStatistics().session.gold').earned,77)
}
// ---- 4. Health: what was, plus everything healed, minus everything taken, is what there is.
{
 const g=open(hero({eq:[{j:0,q:4,set:1,n:24,level:20,leech:8,post:4},...gear.slice(1),{j:6,q:0,n:12,level:20,belt:'warrior'}],potions:Array(12).fill('major'),k:90}));g("resetSession();hero.hp=calc().hp;var hp0=hero.hp,falls=0;for(let i=0;i<40;i++){chase(5);if(hero.hp<calc().hp*.6)usePotion('major');if(s.deaths>2)break}")
 const v=g.json('getStatistics().session');assert.equal(g('s.deaths'),2,'this one must live');near(g('hp0')+v.healing.total-v.damage.taken,g('hero.hp'),1e-6,'balance of health');for(const k of ['regen','potion','leech'])assert(v.healing[k]>0,k);assert.equal(v.healing.other,0)
 assert.equal(v.potions.find(p=>p.id==='major').used,12-g("potionCount('major')")+v.potions.find(p=>p.id==='major').found);assert(v.victories>3&&v.damage.dealt>0);assert.equal(v.loot.total,g('pendingDrops.length'))
 g('for(const u of mobs)u.dead=1e6;stopPotion();hero.strife=0;hero.hp=10;tick(1/60);var was=hero.hp;hero.hp=calc().hp;tick(1/60)');near(g.json('getStatistics().session.healing.other'),g('calc().hp-was'),1e-6,'Рута');const o=g.json('getStatistics().session.healing.other')
 // Overkill is no damage; getting up after death is no healing.
 g('var left=hero.hp;resetSession();hit(mobs[0],hero,1e6);play(4)');const d=g.json('getStatistics().session');assert.deepEqual([d.deaths,d.healing.other],[1,0]);near(d.damage.taken,g('left'),1e-9,'only what was left');assert.equal(g('!hero.dead'),true)
}
// ---- 5. Loot by quality and bosses by name; a guard made strong by his place is no boss.
{
 const g=open(hero({lv:30}));g("lootFrom=()=>[0,1,1,2,3,4,5].map(q=>q===4?generateItem({slot:1,quality:4,set:0,level:9},1):q===5?generateItem({unique:'silence'},1):({j:1,q,n:5}));fortuneFrom=()=>[makeBelt('hunter')];potionFrom=()=>null;resetSession()")
 g("hit(hero,mobs.find(u=>u.bell),1e9);hit(hero,mobs.find(u=>u.silver),1e9);hit(hero,mobs.find(u=>u.might&&!u.bell&&!u.silver),1e9)");const v=g.json('getStatistics().session');assert.equal(v.victories,3);assert.deepEqual(v.bosses.filter(b=>b.victories).map(b=>[b.name,b.victories]).sort(),[['Дзвонар',1],['Сиволап',1]])
 assert.deepEqual(v.loot.byQuality.map(q=>q.count),[3,6,3,3,3,3]);assert.equal(v.loot.belts,3);assert.equal(v.loot.total,24);assert(v.bosses.length>=5)
}
// ---- 6. Session and hero; reload; rates; other slots; the backup; the export.
{
 const store={},g=open(hero(),store);g('hit(hero,near(),1e7);hit(hero,near(),1e7);save()');assert.deepEqual([g('getStatistics().session.victories'),g('getStatistics().hero.victories')],[2,2]);assert.equal(g('getStatistics().hero.victoriesPerHour'),null,'too early for a rate')
 const h=open(null,store);assert.deepEqual([h('getStatistics().session.victories'),h('getStatistics().hero.victories')],[0,2]);h('hit(hero,near(),1e7)');assert.deepEqual([h('getStatistics().session.victories'),h('getStatistics().hero.victories')],[1,3]);assert.deepEqual(h.json('getStatistics().hero.since'),{level:20,victories:40});h('resetSession()');assert.deepEqual([h('getStatistics().session.victories'),h('getStatistics().hero.victories')],[0,3])
 h("tally('active',7200)");assert.equal(h('getStatistics().session.victoriesPerHour'),0);near(h('getStatistics().hero.victoriesPerHour'),1.5,.01,'rate')
 const copy=h.json('getStatistics()');h("getStatistics().hero.since.level=1;getStatistics().hero.loot.byQuality.length=0");assert.deepEqual(h.json('getStatistics()'),copy,'only copies go out')
 const file=JSON.parse(h('exportStatistics()'));assert.equal(file.format,'burevii-stats-1');assert.deepEqual(file.hero,copy.hero);assert.deepEqual([file.level,file.difficulty,file.profile,file.test],[20,'Мандрівник','development',false]);assert(!h('exportStatistics()').includes('Infinity'))
 const other=open(hero(),store,{slot:'2'});assert.equal(other('getStatistics().hero.victories'),0,'each hero has his own');h('save()')
 const back=h.json(`parseBackup(JSON.stringify({format:'burevii-hero-1',hero:JSON.parse(localStorage['${KEY}'])}))`);assert.equal(back.stats.n.victories,3)
}
// ---- 7. A record of any kind of nonsense: the hero opens, the sound part stays.
for(const [bad,want] of [[undefined,0],[null,0],[5,0],['x',0],[[1],0],[{},0],[{n:7},0],[{n:{victories:-3}},0],[{n:{victories:'9'}},0],[{n:{victories:1e300}},0],[{n:{victories:8,strange:4,'loot.9':1},since:{level:3,victories:1},purse:5000},8],[{n:{victories:8},purse:-1,since:{level:'x'}},8]]){
 const g=open(hero(bad===undefined?{}:{stats:bad}));assert.equal(g('journeyFailed'),false);assert.equal(g('getStatistics().hero.victories'),want,JSON.stringify(bad));assert.deepEqual(g.json("Object.keys(s.stats.n)").filter(k=>/strange|9/.test(k)),[]);assert.equal(g('save()'),true);assert.equal(g.json('getStatistics().hero.gold.earned'),0)
}
// ---- 8. It stays small, and it speaks to nobody.
{
 const g=open(hero());g("for(const k of statKeys)tally(k,12345.678912345)");assert(g('JSON.stringify(s.stats).length')<2600,'size '+g('JSON.stringify(s.stats).length'))
 const text=require('node:fs').readFileSync(__dirname+'/../dist/stats.js','utf8');assert(!/fetch|XMLHttp|WebSocket|sendBeacon|https?:|navigator|random\(|rand\(/.test(text))
}
console.log('Statistics passed')
