// CORE-05.5. Run with node tests/laboratory.cjs. Saved builds, comparisons, and fights that agree with the game and leave it alone.
const assert=require('node:assert/strict'),{load,seeded}=require('./runtime.js')
const KEY='bur.hero.1',base={a:[20,20,0,0,17,0],eq:Array(6).fill(null),bag:[{j:1,q:2,n:9,level:20}],storage:[],lv:20,xp:5,points:0,gold:500,k:9,deaths:0,boss:0,v:2,skills:{axe:4},quests:{book:2}}
const open=(store={[KEY]:JSON.stringify(base)},seed=3)=>{const g=load({store,search:'?journey=1&lab=1',dev:true,random:seeded(seed)});g('hide();crossing.paused=false');return g}
const call=(g,code)=>JSON.parse(g('JSON.stringify(workshop.builds.'+code+')')),wait=async(g,code)=>JSON.parse(JSON.stringify(await g('workshop.builds.'+code)))
;(async()=>{
 // 1. The shelf: save, rename, restore, remove; it survives a reload and never touches the real hero.
 {
  const store={[KEY]:JSON.stringify(base)},real=store[KEY];let g=open(store);g("workshop.giveSet(1,{seed:1,to:'hero'});s.eq[0].wear=60")
  const one=call(g,"save(' Андилар ')");assert.deepEqual([one.ok,one.build.id,one.build.name,one.build.gear[0].wear],[true,'b1','Андилар',undefined]);assert.equal(g('s.eq[0].wear'),60)
  g("workshop.setLevel(60);workshop.setAttributes([90,20,10,20,30,7]);workshop.setSkills({sword:30,stamina:20});workshop.giveSet(3,{seed:2,to:'hero',weapon:'sword'})");assert.equal(call(g,"save('Крило')").build.id,'b2')
  g=open(store,4);assert.deepEqual(call(g,'list()').builds.map(b=>[b.id,b.level]),[['b1',20],['b2',60]])
  const gold=g('s.gold');assert.equal(call(g,"restore('b1')").ok,true);assert.deepEqual([g('s.lv'),g('s.a.join()'),g('pieces(s.eq,1)'),g('JSON.stringify(s.skills)'),g('s.gold')===gold,g('s.bag.length'),g('mobs[0].lv'),g('hero.hp===calc().hp')],[20,'20,20,0,0,17,0',6,'{"axe":4}',true,7,20,true])
  g("s.eq[0].n=1");assert.ok(call(g,'list()').builds[0].gear[0].n>1) // the shelf keeps its own copy
  assert.equal(call(g,"rename('b1','Щит')").build.name,'Щит');assert.equal(call(g,"remove('b1')").ok,true);assert.equal(call(g,"save('Новий','b2')").build.id,'b3');assert.equal(store[KEY],real)
  for(const [code,c] of [['unknown',"restore('b9')"],['range',"save('')"],['range',"save('<b>')"],['range',"save('"+'я'.repeat(41)+"')"],['unknown',"remove('b1')"],['unknown',"compare('zz')"],['range',"compare({level:99,attributes:[0,0,0,0,0,0],gear:Array(6).fill(null)})"],['range',"compare({level:9,attributes:[0,0,0,0,0,0],gear:[{j:0,q:1,n:4,post:1},null,null,null,null,null]})"]])assert.equal(call(g,c).code,code,c)
  // An item of the first versions, with an affix that its slot no longer gets, does not spoil the shelf.
  {
   const h=open({[KEY]:JSON.stringify({...base,eq:[{j:0,q:3,n:9,pre:0,post:0},null,null,null,null,null]})});assert.ok(h('itemFaults(s.eq[0]).length')>0)
   assert.equal(call(h,"save('Давній')").ok,true);assert.equal(call(h,'list()').builds.length,1);assert.equal(call(h,"restore('b1')").ok,true);assert.equal((await wait(h,"simulate('b1',{fights:1})")).ok,true)
  }
  store['bur.lab.builds']='[{"id":"b1"}]';const bad=open(store);assert.equal(call(bad,"save('x')").code,'shelf');assert.equal(store['bur.lab.builds'],'[{"id":"b1"}]');assert.equal(call(bad,'clear()').ok,true);assert.equal(call(bad,"save('x')").ok,true)
 }
 // 2. Numbers come from calc(), and looking at them changes nothing.
 {
  const g=open();g("workshop.setLevel(40);workshop.giveSet(1,{seed:1,to:'hero'})");call(g,"save('А')");const a=JSON.parse(g('JSON.stringify(calc())'));g("workshop.setAttributes([0,99,0,0,0,0])")
  const b=JSON.parse(g('JSON.stringify(calc())')),was=g('JSON.stringify(s)'),r=call(g,"compare('b1')");assert.equal(g('JSON.stringify(s)'),was)
  for(const x of r.stats){assert.deepEqual([x.a,x.b],[a[x.key],b[x.key]]);assert.ok(x.name)}assert.equal(r.stats.length,12);call(g,"compare('current','b1')");assert.equal(g('JSON.stringify(s)'),was);assert.ok(r.stats[0].percent>0)
 }
 // 3. The arena is another world: the live game, its storage, its random numbers and its global names stay as they were.
 {
  const store={[KEY]:JSON.stringify(base)},g=open(store);g("workshop.giveSet(1,{seed:1,to:'hero'});for(let i=0;i<30;i++)tick(1/30)")
  const picture=()=>g("JSON.stringify([s,hero,mobs,time,pendingDrops,world.id,fury,modal,solids.length,lootSettings])")+JSON.stringify(store)+Object.keys(g.env).sort(),was=picture()
  const o="{foes:'trolls',place:'caves',fights:4,strikes:true}",one=await wait(g,`simulate('current',${o})`);assert.equal(one.ok,true);assert.equal(picture(),was)
  assert.deepEqual(await wait(g,`simulate('current',${o})`),one);assert.notDeepEqual((await wait(g,`simulate('current',{...${o},seed:2})`)).result,one.result)
 }
 // 4. The fights are the game's own: the same blows a minute, damage, regeneration and repair bill as the formulas and a separate run of the game give.
 {
  const g=open();g("workshop.setLevel(30);workshop.setAttributes([40,30,10,10,0,0]);workshop.giveSet(1,{seed:1,to:'hero'})")
  const r=(await wait(g,"simulate('current',{foes:['Гоблін'],dummy:true,seconds:300,fights:4,place:'caves'})")).result
  const [blow,crit,rate,chance]=JSON.parse(g("(()=>{const v=calc(),f=foeStats('goblin',30,4);return JSON.stringify([strikeDamage(v,f,false),strikeDamage(v,f,true),v.rate,v.crit/100])})()"))
  const expected=(blow*(1-chance)+crit*chance)*rate;assert.ok(Math.abs(r.dps/expected-1)<.03,r.dps+' / '+expected);assert.ok(Math.abs(r.critRate-chance)<.03)
  // The same three trolls in the sandbox, driven by the page's loop.
  const lab=(await wait(g,"simulate('current',{foes:'trolls',place:'caves',fights:40})")).result,build=g('JSON.stringify({lv:s.lv,a:s.a,eq:s.eq,skills:s.skills})');let time=0,taken=0
  const {start,WEST}=require('../tools/combat/combat-audit.cjs')
  for(let i=0;i<40;i++){const h=load({search:WEST,random:seeded(i*31+7)});h('var wearing=wearGear');h(start);h(`wearGear=wearing;s.k=9;arena(['Троль','Троль','Троль']);Object.assign(s,${build});for(const m of mobs)fitFoe(m,true);hero.hp=calc().hp;var lost=0;const real=hit;hit=(a,b,...r)=>{const w=b.hp;real(a,b,...r);if(b===hero)lost+=w-hero.hp;impact=0};var t=play(180,30,()=>hero.dead||mobs.every(m=>m.dead))`);assert.ok(!h('hero.dead'));time+=h('t')/40;taken+=h('lost')/40}
  assert.equal(lab.winRate,1);assert.ok(Math.abs(lab.duration/time-1)<.08,lab.duration+' / '+time);assert.ok(Math.abs(lab.taken/taken-1)<.12,lab.taken+' / '+taken)
 }
 // 5. Same enemies for everyone, the best marked; a weak build dies, a dummy never does.
 {
  const g=open();g("workshop.setLevel(10)");call(g,"save('Голий')");g("workshop.setLevel(40);workshop.setAttributes([60,40,0,0,17,0]);workshop.giveSet(1,{seed:1,to:'hero'})")
  assert.deepEqual((await wait(g,"versus(['b1','current'],{fights:1})")).results.map(x=>x.foeLevel),[10,10])
  const steps=[];g.env.note=x=>steps.push(x);const r=await wait(g,"versus(['b1','current'],{foes:'troll',place:'caves',fights:5,foeLevel:20,onProgress:x=>note(x)})")
  assert.deepEqual(r.results.map(x=>x.foeLevel),[20,20]);assert.deepEqual([r.results[0].winRate,r.results[0].deathRate,r.results[1].winRate,r.best.winRate,r.best.dps],[0,1,1,[1],[1]]);assert.ok(r.results[0].deathTime>0&&r.results[0].killTime===null);assert.deepEqual([steps.length,steps.at(-1)],[10,1])
  const d=(await wait(g,"simulate('b1',{foes:['Троль'],dummy:true,fights:2,seconds:40})")).result;assert.equal(d.deathRate,0);assert.ok(d.taken>50&&d.duration>=40)
  const hard=(await wait(g,"simulate('current',{foes:'trolls',place:'caves',fights:3,difficulty:2,might:1.35})")).result,easy=(await wait(g,"simulate('current',{foes:'trolls',place:'caves',fights:3})")).result;assert.ok(hard.takenPerSecond>easy.takenPerSecond*1.3)
  for(const [code,c] of [['unknown',"simulate('b9')"],['unknown',"simulate('b1',{foes:'dragon'})"],['unknown',"simulate('b1',{foes:['Дракон']})"],['range',"simulate('b1',{foes:[]})"],['range',"simulate('b1',{fights:0})"],['unknown',"simulate('b1',{place:'moon'})"],['unknown',"simulate('b1',{speed:2})"],['range',"versus(['b1'])"],['stopped',"simulate('b1',{signal:{aborted:true}})"]])assert.equal((await wait(g,c)).code,code,c)
  g.env.fetch=async()=>({ok:false});const cold=open();cold.env.fetch=async()=>({ok:false});assert.equal((await wait(cold,"simulate('current')")).code,'arena')
  for(const x of call(g,'scenarios()'))assert.equal((await wait(g,`simulate('current',{foes:'${x.id}',place:'${x.place}',fights:1})`)).ok,true,x.id)
 }
 console.log('laboratory passed')
})().catch(e=>{console.error(e);process.exit(1)})
