// CORE-05.1 and 05.2. Run with node tests/loot.cjs. Profiles, exclusive items, seeds and sound items.
const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{load,seeded}=require('./runtime.js')
const open=(search='?journey=1',seed=5)=>{const g=load({search,random:seeded(seed)});g('hide();if(crossing)crossing.paused=false;s.k=9;s.lv=20');return g}
const parse=(g,code)=>JSON.parse(g('JSON.stringify('+code+')'))

// 1. Development is the default and gives the loot of the game before the engine was split off; only a tooth of Сивогрив on a stranger became another relic (CORE-05.7).
{
 const h=createHash('sha256')
 for(const search of ['?journey=1','?preview=1&lv=20']){const g=load({smallMap:true,search,random:seeded(77)});assert.equal(g('lootSettings.profile'),'development')
  for(const d of [0,1,2])for(const lv of [1,20,60]){g(`s.difficulty=${d};s.lv=${lv};s.k=9`);h.update(g("JSON.stringify(mobs.flatMap(m=>Array.from({length:60},()=>enemyReward(m))))"))}
  g('s.k=1');h.update(g('JSON.stringify(enemyReward(mobs[0]))'))}
 assert.equal(h.digest('hex').slice(0,16),'e5afdea6f8ba1ec7') // CORE-11: life steal left ordinary things and shields
 const g=open();g('fortuneFrom=()=>[]');g("for(const m of mobs.filter(m=>!m.dead).slice(0,12))hit(hero,m,1e9)");assert.equal(g('pendingDrops.length'),12)
 g("lootSettings.amount=3;for(const m of mobs.filter(m=>!m.dead).slice(0,4))hit(hero,m,1e9)");assert.equal(g('pendingDrops.length'),24)
 g("lootSettings.amount=1;lootSettings.minQuality=3");for(const o of parse(g,"Array.from({length:500},()=>roll(0))"))assert.ok(o.q>=3)
 // A raised goblin leaves nothing in any profile.
 for(const p of ['development','release'])assert.equal(g(`lootSettings.profile='${p}';lootFrom({name:'Гоблін',raised:true}).length`),0)
}
// 2. Release: chances by rank, boss counts and the base quality, all from the configuration.
{
 const g=open();g("lootSettings.profile='release';s.difficulty=0")
 const names={'Вовк':['ordinary',.15],'Троль':['strong',.3],'Вартовий руїн':['elite',.6],'Сивогрив':['miniboss',1],'Вартовий криги':['boss',2.5]},N=20000
 for(const [name,[rank,mean]] of Object.entries(names)){
  const r=parse(g,`(()=>{const m={name:'${name}',lv:20},q=[0,0,0,0,0,0];let n=0,low=9,high=0;for(let i=0;i<${N};i++){const l=lootFrom(m);n+=l.length;low=Math.min(low,l.length);high=Math.max(high,l.length);for(const o of l)q[o.q]++}return {rank:lootRank(m),n,low,high,q}})()`)
  assert.equal(r.rank,rank);assert.ok(Math.abs(r.n/N-mean)<.015,name+' '+r.n/N);if(rank==='boss')assert.deepEqual([r.low,r.high],[2,3])
 }
 const q=parse(g,`(()=>{const q=[0,0,0,0,0,0],r=lootSeed(4);for(let i=0;i<200000;i++)q[lootQuality(lootProfiles.release.quality,1,r)]++;return q})()`)
 ;[50,30,15,4,.8,.2].forEach((w,i)=>assert.ok(Math.abs(q[i]/2000-w)<Math.max(.3,w*.02)&&Math.abs(q[i]/2000-w)<w*.25,i+' '+q[i]/2000))
 assert.equal(g("lootRank({name:'Гоблін',might:1.35})"),'strong');assert.equal(g("lootRank({name:'Троль-маг',might:1.35})"),'miniboss')
 g('s.k=1');assert.equal(g("lootFrom({name:'Вовк',lv:1})[0].pre"),1) // the first weapon does not depend on luck
}
// 3. Better odds with difficulty, rank and a stronger enemy; worse with a weaker one. The item level follows.
{
 const g=open();g("lootSettings.profile='release'")
 const good=(name,lv,d)=>g(`(()=>{s.difficulty=${d};const r=lootSeed(9);let n=0,all=0;while(all<9000)for(const o of lootFrom({name:'${name}',lv:${lv}},r)){all++;n+=o.q>=3}return n/all})()`)
 const base=good('Вовк',20,0);assert.ok(good('Вовк',20,1)>base*1.2&&good('Вовк',20,2)>base*1.6&&good('Вартовий криги',20,0)>base*2&&good('Вовк',45,0)>base*1.15&&good('Вовк',1,0)<base*.85)
 const lv=(foe,d)=>g(`(()=>{s.difficulty=${d};let o;while(!(o=lootFrom({name:'Вовк',lv:${foe}})[0]));return [o.level,o.ilvl??o.level].join()})()`)
 assert.deepEqual([lv(20,0),lv(20,2),lv(60,1),lv(5,0)],['20,20','20,27','20,26','20,15'])
}
// 4. Exclusive items never leave their owners.
{
 const g=open();for(const profile of ['development','release'])for(const name of ['Вовк','Троль-маг','Вартовий криги','Сивогрив','Гоблін-злодій']){
  const got=parse(g,`(()=>{lootSettings.profile='${profile}';const u={name:'${name}',lv:20,loot:1};const out=[];for(let i=0;i<15000;i++)for(const o of [...lootFrom(u),...(toil=60,fortuneFrom(u))])if(o.q===5)out.push([o.j,!!o.storm]);return out})()`)
  assert.ok(got.length>3&&got.every(([,storm])=>!storm),profile+' '+name+' '+got.length)
  assert.equal(got.some(([j])=>j===0),name==='Сивогрив',name)
 }
 for(const profile of ['development','release'])assert.deepEqual(parse(g,`(lootSettings.profile='${profile}',lootFrom({name:'Вінець Бурі',crowned:true,lv:20}).map(o=>[o.j,o.q,o.storm]))`),[[4,5,true]])
 assert.deepEqual([g("owns('storm','Вовк')"),g("owns('storm','Вінець Бурі')")],[false,true])
}
// 5. One seed, one item; every rolled item is sound, saves and names itself.
{
 const g=open(),a=open('?journey=1',99)
 for(const seed of ['"Андилар"',1,7e9])assert.equal(g(`JSON.stringify(Array.from({length:50},((r)=>()=>generateItem({},r))(lootSeed(${seed}))))`),a(`JSON.stringify(Array.from({length:50},((r)=>()=>generateItem({},r))(lootSeed(${seed}))))`))
 assert.equal(g('JSON.stringify(generateItem({quality:3},42))'),a('JSON.stringify(generateItem({quality:3},42))'))
 assert.notEqual(g('JSON.stringify(generateItem({},1))'),g('JSON.stringify(generateItem({},2))'))
 assert.equal(g(`(()=>{const r=lootSeed(3);for(let i=0;i<60000;i++){s.lv=1+i%60;s.difficulty=i%3;const o=i%2?generateItem({},r):roll(i%3,r);if(itemFaults(o).length||/undefined|NaN/.test(title(o)))return JSON.stringify(o);if(i%500===0)validateHero({...s,bag:[o]})}return ''})()`),'')
}
// 6. Full control over an item, and a refusal for every impossible one.
{
 const g=open(),make=x=>parse(g,`generateItem(${JSON.stringify(x)},1)`)
 const o=make({slot:0,level:30,ilvl:37,quality:4,power:55,weapon:'sword',prefix:4,suffix:4,set:2,wear:40,plus:2})
 assert.deepEqual([o.j,o.level,o.ilvl,o.q,o.n,o.weapon,o.pre,o.post,o.set,o.wear,o.plus],[0,30,37,4,57,'sword',4,4,2,40,2]);assert.equal(g(`title(${JSON.stringify(o)})`),'Лезо мерзлоти')
 assert.ok(make({unique:'storm'}).storm);assert.equal(make({unique:'gate'}).j,2)
 const bare=make({slot:1,quality:3,prefix:null,suffix:null});assert.deepEqual([bare.pre,bare.post],[undefined,undefined])
 for(const [code,x] of [['prefix',{slot:0,quality:2,prefix:0}],['suffix',{slot:3,quality:2,suffix:0}],['prefix',{slot:1,quality:0,prefix:0}],['suffix',{slot:0,quality:1,suffix:0}],['prefix',{unique:'gate',prefix:0}],
  ['set',{quality:3,set:1,slot:1}],['set',{quality:4,set:4,slot:1}],['unique',{unique:'storm',slot:0}],['unique',{unique:'none'}],['unique',{unique:'toString'}],['weapon',{slot:1,weapon:'sword',quality:1}],['weapon',{slot:0,weapon:'bow',quality:1}],['weapon',{slot:0,quality:5,weapon:'sword'}],
  ['quality',{quality:6,slot:1,prefix:null,suffix:null}],['level',{level:61}],['slot',{slot:7,quality:0}],['belt',{slot:6,quality:4}],['belt',{belt:'hunter',level:9}],['belt',{belt:'none'}],['slot',{belt:'worn',slot:1}],['plus',{belt:'worn',plus:1}],['set',{belt:'worn',set:1}],['wear',{wear:101}],['plus',{plus:6}],['power',{power:0}],['magic',{magic:1}]])
  assert.throws(()=>g(`generateItem(${JSON.stringify(x)},1)`),e=>e.code===code,code+' '+JSON.stringify(x))
}
console.log('loot passed')
