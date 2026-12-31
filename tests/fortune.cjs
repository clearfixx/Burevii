// CORE-11D. The separate channel of epic things, sets and uniques; belts and flasks from enemies.
const {load,seeded}=require('./runtime.js'),assert=require('node:assert/strict')
const KEY='bur.hero.1',open=(store={},seed=11,search='?journey=1')=>{const g=load({store,search,random:seeded(seed),now:1.8e12});g.json=c=>JSON.parse(g('JSON.stringify('+c+')'));g('hide();crossing.paused=false');return g}
const near=(a,b,part,m)=>assert(Math.abs(a/b-1)<=part,[m,a,b].join())
const g=open();g("s.lv=20;s.k=50;for(const u of mobs)fitFoe(u,true);var plain={...mobs.find(u=>u.name==='Вепр'),might:undefined,region:null,lv:20}")
// ---- 1. The ordinary loot is as generous as before and leaves everything better to the channel.
{
 const n=g.json("(()=>{const q=[0,0,0,0,0,0];let c=0;for(let i=0;i<6000;i++){const l=lootFrom(plain);c+=l.length;for(const o of l)q[o.q]++}return {c,q}})()");assert.equal(n.c,6000,'every enemy leaves a thing');assert.deepEqual(n.q.slice(3),[0,0,0]);near((n.q[2])/6000,.15,.12,'rare')
 assert.equal(g('lootSettings.profile'),'development');assert.deepEqual(g.json('Object.keys(lootProfiles)'),['development','release','proposal']);assert.deepEqual(g.json('[lootProfiles.release,lootProfiles.proposal].map(p=>p.fortune??null)'),[null,null],'the scarce profiles wait as they were')
 g("lootSettings.profile='release'");assert(g.json("Array.from({length:9000},()=>fortuneFrom(plain)).flat()").every(o=>o.belt));assert.equal(g("s.fortune??null"),null);g("lootSettings.profile='development'")
}
// ---- 2. By the hour of work, not by the number of victories alone. Waiting is no work.
const rate=(seconds,count=20000,code='plain')=>g.json(`(()=>{const q=[0,0,0,0,0,0];s.fortune=[0,0,0];for(let i=0;i<${count};i++){toil=${seconds};for(const o of fortuneFrom(${code}))if(!o.belt)q[o.q]++}return q.slice(3).map(n=>n/${count})})()`)
{
 const K=g.json('fortuneRules.kinds'),slow=rate(60),quick=rate(5);for(let i=0;i<3;i++){const want=x=>K[i+3].pace/3600*x+K[i+3].victory;near(slow[i],want(60),.2,'slow '+(i+3));near(quick[i],want(5),.3,'quick '+(i+3))}
 // By the clock of the game: only moving and fighting count, a reload or an open panel brings nothing, a pause has its bound.
 const h=open();h("for(const u of mobs)u.dead=1e6;hero.x=0;hero.y=100;toil=0;for(let i=0;i<600;i++)tick(1/30)");assert.equal(h('toil'),0,'standing');h("hero.strife=0;for(let i=0;i<300;i++){hero.walk=true;stepFortune(1/30)}");near(h('toil'),10,1e-6);h("for(let i=0;i<3e4;i++){hero.walk=true;stepFortune(1/30)}");assert.equal(h('toil'),h('fortuneRules.pause'));h('hero.walk=false;fortuneFrom(mobs[0])');assert.equal(h('toil'),0,'one victory spends it')
}
// ---- 3. Patience: the same average, no long droughts, and never a promise.
{
 const r=g.json(`(()=>{const run=(P)=>{const old=fortuneRules.patience;fortuneRules.patience=P;let d=0,n=0,gap=0;const gaps=[],r=lootSeed('p');for(let i=0;i<400000;i++){const [came,next]=fortuneThrow(.01,d,r);d=next;gap++;if(came){n++;gaps.push(gap/100);gap=0}}fortuneRules.patience=old;gaps.sort((a,b)=>a-b);return [n/4000,gaps[Math.floor(gaps.length*.95)],gaps.at(-1)]};return [run(fortuneRules.patience),run({from:1,grow:0,most:.5,debt:5})]})()`)
 near(r[0][0],1,.03,'average');near(r[1][0],1,.03);assert(r[0][1]<2.4&&r[1][1]>2.7,JSON.stringify(r))
 assert(g('Math.min(fortuneRules.patience.most,1*patience(5))')<=.5);assert.equal(g("fortuneThrow(9,5,()=>.51)[0]"),false,'even the longest wait promises nothing')
}
// ---- 4. Rank, difficulty and lands left behind.
{
 const base=(code,seconds=30)=>g(`fortuneBase(fortuneRules.kinds[5],${code},${seconds})`),one=base('plain');near(base("{...plain,name:'Вартовий криги'}"),one*4,1e-9);near(base("{...plain,name:'Вартовий руїн'}"),one*1.4,1e-9);near(base("{...plain,name:'Вартовий руїн',might:1.2}"),one*1.4,1e-9,'a stronger guard is no miniboss');near(base("{...plain,name:'Дзвонар'}"),one*3,1e-9)
 g('s.difficulty=2');near(base('plain'),one*1.3,1e-9);g('s.difficulty=0');const camp=g("mobs.findIndex(u=>u.region==='camp')");g('s.lv=30');near(base(`mobs[${camp}]`),one*.25,1e-9,'free levels at the camp are over');g('s.lv=20')
 g('lootSettings.amount=0');assert.deepEqual(rate(60,300),[0,0,0]);g('lootSettings.amount=1');assert.equal(g("(()=>{let n=0;for(let i=0;i<900;i++){toil=75;n+=fortuneFrom({...plain,raised:true}).length}return n})()"),0,'the raised leave nothing')
}
// ---- 5. Sound things, of the level of the land; what belongs to somebody stays his; fewer copies.
{
 const bad=g.json(`(()=>{const bad=[],r=lootSeed('q');s.a=[99,99,99,99,99,99];for(const lv of [1,9,10,20,30,60])for(const d of [0,2]){s.lv=lv;s.difficulty=d;for(const u of mobs)fitFoe(u,true);for(const u of mobs)for(const q of [3,4,5]){const o=specialThing(q,u,r);
   if(itemFaults(o).length||o.q!==q||o.storm||!allows(o)||(o.level||1)>Math.max(1,spoilsLevel(u))||q===5&&o.j===0&&u.name!=='Сивогрив')bad.push([u.name,lv,o,itemFaults(o)])}}s.lv=20;s.difficulty=0;return bad.slice(0,3)})()`);assert.deepEqual(bad,[])
 const copies=g.json(`(()=>{s.bag=[];for(let j=0;j<6;j++)for(let set=0;set<2;set++)s.bag.push({j,q:4,set,n:9,level:20});let n=0;const r=lootSeed('c');for(let i=0;i<4000;i++)if(specialThing(4,plain,r).set<2)n++;s.bag=[];return n/4000})()`);near(copies,.25,.15,'half of the pieces owned: a quarter of copies, not a half')
}
// ---- 6. Belts by the level, and flasks only into free cells.
{
 const h=open({},21);h("s.k=50;var u0=mobs.find(u=>!u.pack);u0.region=null");for(const [lv,kind] of [[1,'worn'],[9,'worn'],[10,'hunter'],[19,'hunter'],[20,'warrior'],[30,'warlord'],[60,'warlord']]){const o=h.json(`(()=>{s.lv=${lv};let o;for(let i=0;i<1e5&&!o;i++)o=beltFrom({...u0,region:null,lv:${lv}},60,rand);return o})()`);assert.equal(o.belt,kind);assert.deepEqual(h.json(`itemFaults(${JSON.stringify(o)})`),[]);assert(o.q<4)}
 const often=code=>h(`(()=>{${code};let n=0;for(let i=0;i<40000;i++)if(beltFrom({...u0,lv:20},60,rand))n++;return n})()`);assert(often("s.lv=20;s.eq[6]=makeBelt('worn',1);s.bag=[]")>3*often("s.bag=[makeBelt('warrior',20)]"));h('s.bag=[]')
 h("s.lv=20;s.eq[6]=makeBelt('hunter',10);s.potions=Array(8).fill('minor');var events=[];survival.on('potionAcquired',e=>events.push(e))");for(let i=0;i<400;i++)assert.equal(h("potionFrom({...u0,lv:20})"),null);assert.equal(h('events.length'),0)
 h("s.potions[3]=null;var got=null;for(let i=0;i<5000&&!got;i++)got=potionFrom({...u0,lv:20})");assert(['major','regular'].includes(h('got')));assert.equal(h('s.potions[3]'),h('got'));assert.deepEqual(h.json('events.map(e=>[e.count,e.source])'),[[1,'loot']])
 h("s.lv=9;s.potions.fill(null);for(let i=0;i<9000;i++)potionFrom({...u0,lv:9})");assert(h.json('s.potions').every(p=>p==='minor'),'nothing he may not drink yet')
}
// ---- 6b. A real victory hands the special thing over, next to the ordinary ones, and saves it at once.
{
 const store={},h=open(store,37);h("s.k=50;const gift=generateItem({slot:3,quality:4,set:1,level:1},1);const before=fortuneFrom;fortuneFrom=e=>{before(e);return [gift]};hit(hero,mobs.find(u=>!u.pack&&!u.dead),1e7)")
 const gift=h.json('gift');assert.equal(h.json('pendingDrops').filter(o=>JSON.stringify(o)===JSON.stringify(gift)).length,1);assert.deepEqual(JSON.parse(store[KEY]).pendingDrops,h.json('pendingDrops'))
}
// ---- 7. In the save: together with the victory, whole numbers, and a reload throws nothing anew.
{
 const store={},h=open(store,31);h("s.k=50;toil=60;hit(hero,mobs.find(u=>!u.pack&&!u.dead),1e7)");const kept=JSON.parse(store[KEY]);assert.equal(kept.fortune.length,3);assert(kept.fortune.every(Number.isSafeInteger)&&kept.fortune.some(n=>n>0));const again=open(store,99);assert.deepEqual(again.json('s.fortune'),kept.fortune);assert.equal(again('toil'),0);assert.deepEqual(again.json('pendingDrops'),kept.pendingDrops)
 for(const bad of [[1,2],[1,2,-3],[1,2,.5],[1,2,6e4],'x',{0:1}])assert.equal(open({[KEY]:JSON.stringify({...kept,fortune:bad})})('journeyFailed'),true,JSON.stringify(bad));const {fortune,...old}=kept;assert.equal(open({[KEY]:JSON.stringify(old)})('journeyFailed'),false)
}
// ---- 8. Room for CORE-12: a boss with a table of his own. Two lines of data, no other code; here they are only a probe.
{
 const store={},h=open(store,41);const add="Object.assign(uniques,{probe:{slot:4,only:['Дзвонар'],name:'Пробна річ',traits:[['Проба','hp',50],['Спрага','leech',12]]},other:{slot:4,only:['Сиволап'],name:'Інша',traits:[['Проба','evade',30]]}});lootTables['Дзвонар'].uniques.push('probe');lootTables['Дзвонар'].share=.8;lootTables['Сиволап'].uniques.push('other')"
 h("s.lv=30;s.k=9;"+add);const r=h.json(`(()=>{const out={};lootSettings.minQuality=5;for(const n of ['Дзвонар','Сиволап','Вартовий криги','Вовк']){const c={own:0,all:0,strange:0};for(let i=0;i<3000;i++){const o=uniqueFrom({name:n,lv:30},{},lootSeed(n+i));c.all++;if(o.relic===(n==='Дзвонар'?'probe':'other'))c.own++;if(o.relic&&!uniques[o.relic].only.includes(n))c.strange++;if(itemFaults(o).length)c.strange+=1e6}out[n]=[c.own/c.all,c.strange]}lootSettings.minQuality=0;return out})()`)
 near(r['Дзвонар'][0],.8+.2/6,.06);near(r['Сиволап'][0],.5+.5/6,.08);for(const n in r)assert.equal(r[n][1],0,n);assert.equal(r['Вовк'][0],0)
 h("s.bag=[generateItem({unique:'probe'},1),generateItem({unique:'silence'},1)];save()");const o=h.json('s.bag[0]');assert.deepEqual([o.relic,o.leech>=8&&o.leech<=15,h('title(s.bag[0])'),h('title(s.bag[1])'),h.json('mods(s.bag[0]).map(m=>m[1])')],['probe',true,'Пробна річ','Серце Тиші',['hp','leech']])
 const back=open(store,42);assert.equal(back('journeyFailed'),false);assert.deepEqual(back.json('s.bag[0]'),o,'a game that does not know the thing keeps it whole');back('openInventory(false);item(0)');assert(!/undefined|NaN/.test(back.elements.panel.innerHTML));back(add);assert.equal(back('title(s.bag[0])'),'Пробна річ')
}
console.log('Fortune passed')
