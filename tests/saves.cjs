// CORE-04.5. Run with node tests/saves.cjs. Items are never lost or doubled, whatever happens to the page or the storage.
const assert=require('node:assert/strict'),{load,seeded}=require('./runtime.js'),{run,box,setup,KEY}=require('../tools/saves/ledger.cjs')
const hero=(o={})=>({a:[20,20,0,0,10,0],eq:[{j:0,q:4,set:1,n:20,level:20,protected:true},null,null,null,null,null],bag:[],storage:[],lv:20,xp:0,points:7,gold:500,k:9,deaths:0,boss:0,v:2,skills:{},quests:{book:2},...o})
const things=(n,o={})=>Array.from({length:n},(_,i)=>({j:i%6,q:i%5,n:9+i%9,level:20,uid:'t'+i,...(i%5===4?{set:i%4}:{}),...o}))
const open=(store,seed=1,now=1e12)=>{const g=load({store,search:'?journey=1',random:seeded(seed),now});g(setup);return g}

// 1. Random play: twelve heroes, four of them with a storage that refuses every fourth write.
for(let k=1;k<=12;k++){const r=run(k,250,{fail:k>8?.25:0});assert.ok(r.reloads>3&&r.made>50);if(k<=8)assert.deepEqual(Object.keys(r.late).filter(x=>x!=='hurt'),[],'not saved at once '+JSON.stringify(r.late))}
// 2. Full bag and a long queue: everything waits, nothing is thrown away, order holds, wearing from the queue does not overfill the bag.
{
 const b=box();b.data[KEY]=JSON.stringify(hero({bag:things(36),pendingDrops:things(2000).map((o,i)=>({...o,uid:'q'+i}))}))
 const g=open(b.store);g("reviewDrops();packDrops();inspectDrop(0);act(-1,1);inspectDrop(0);act(-1,0)");assert.deepEqual([g('s.bag.length'),g('pendingDrops.length')],[36,2000])
 g("hide();hit(hero,mobs.find(m=>!m.dead),1e9)");assert.equal(open(b.store,2)('pendingDrops.length'),2001)
 g("hero.x=0;hero.y=120;for(let i=0;i<5;i++){shop();viewOffer('sell',0);acceptOffer()}reviewDrops();packDrops()")
 const again=open(b.store,3);assert.deepEqual([again('s.bag.length'),again('pendingDrops.length'),again('s.bag.at(-1).uid')],[36,1996,'q4'])
}
// 3. Death, in the pass and in the caves: gear, bag, queue and gold stay, and a page closed while he lies there changes nothing.
for(const caves of [false,true]){
 const b=box();b.data[KEY]=JSON.stringify(hero({bag:things(5),pendingDrops:things(3).map((o,i)=>({...o,uid:'q'+i}))}))
 const g=open(b.store);if(caves)g("const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y;passGate(2)")
 const before=g('ids()+s.gold');g("hit(mobs[0],hero,1e9)");assert.equal(open(b.store,2)('ids()+s.gold'),before)
}
// 4. Between locations: loot from both sides, the fallen stay down, the chest opens once.
{
 const b=box();b.data[KEY]=JSON.stringify(hero());const g=open(b.store)
 g("hit(hero,mobs[0],1e9);var d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y;passGate(2);hide();hit(hero,mobs[0],1e9);interact(boxes.find(b=>b.id));var gold=s.gold,box=boxes.find(b=>b.id).id")
 const n=g('pendingDrops.length'),gold=g('gold');assert.equal(n,2)
 const a=open(b.store,2,1e12+2000);assert.deepEqual([a('world.id'),a('pendingDrops.length'),a('s.gold'),a('mobs[0].dead>0')],[0,2,gold,true])
 a("var d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y;passGate(2);hide();interact(boxes.find(b=>b.id));hide()");assert.deepEqual([a('mobs[0].dead>0'),a('s.gold')],[true,gold])
}
// 5. A trade that cannot be written is undone; protected and set items keep every mark through the vault, the forge and a reload.
{
 const b=box(),kept={j:1,q:4,set:2,n:18,level:20,plus:1,wear:37,wearCarry:4,protected:true,uid:'p'};b.data[KEY]=JSON.stringify(hero({bag:[kept]}))
 const g=open(b.store);g("hero.x=0;hero.y=120");b.fill(true)
 for(const act of ["repairScreen();mend(-1,repairCost(s.bag[0]))","vault();viewOffer('store',0);acceptOffer()"])g(act);b.fill(false)
 assert.deepEqual(JSON.parse(g('JSON.stringify([s.bag,s.gold,s.storage])')),[[kept],500,[]])
 g("shop();viewOffer('sell',0);acceptOffer();act(0,3);vault();viewOffer('store',0);acceptOffer()")
 const a=open(b.store,2);assert.deepEqual(JSON.parse(a('JSON.stringify(s.storage)')),[kept]);a("vault();viewOffer('takeOut',0);acceptOffer()")
 assert.deepEqual(JSON.parse(open(b.store,3)('JSON.stringify(s.bag)')),[kept])
}
// 6. A discarded drop stays discarded even if the page dies with the list still open; so does a half-packed queue.
{
 const b=box();b.data[KEY]=JSON.stringify(hero({pendingDrops:things(50)}));const g=open(b.store)
 g("reviewDrops();inspectDrop(0);act(-1,3)");assert.equal(g('modal'),true);assert.deepEqual([...open({...b.data},2)('ids()')].includes('t0'),false)
 g('reviewDrops();packDrops()');const a=open({...b.data},3);assert.deepEqual([a('s.bag.length'),a('pendingDrops.length')],[36,13])
}
// 7. Quest: every stage survives a reload, the reward comes once and together with the final stage.
{
 for(const stage of [0,1,2,3,4])assert.equal(open({[KEY]:JSON.stringify(hero({quests:{book:stage}}))})('bookStage()'),stage)
 const data={};data[KEY]=JSON.stringify(hero({quests:{book:3}}));const writes=[]
 const store=new Proxy(data,{set(o,k,v){o[k]=v;if(k===KEY)writes.push(JSON.parse(v));return true}}),g=open(store);writes.length=0
 g("smithTalk();returnBook();returnBook()");assert.equal(g('s.gold'),700);for(const w of writes)assert.equal(w.quests.book===4,w.gold===700&&w.xp>0,'a stage without its reward')
}
// 8. Older saves: nothing missing after the first load, a kill and a second load. The original legacy save is left alone.
{
 const old={a:[5,0,0,0,0,0],eq:[{j:0,q:4,n:9,set:1,protected:true},null,null,null,null,null],bag:[{j:1,q:2,n:7},{j:2,q:4,n:9,set:1}],lv:12,xp:3,points:2,gold:77,k:40,deaths:1,boss:0}
 const count=h=>[...h.eq,...h.bag,...h.storage||[],...h.pendingDrops||[]].filter(Boolean).length
 for(const [name,key,h] of [['legacy','bur1',old],['legacy','bur1',{...old,storage:[{j:3,q:1,n:4}],found:[1,2]}],[1,KEY,{...old,v:2}],[1,KEY,{...old,v:2,pendingDrops:things(200),place:2,arrival:{from:0,hp:4}}],[1,KEY,{...old,v:2,bag:things(36),storage:things(36)}]]){
  const text=JSON.stringify(h),store={[key]:text},g=load({store,search:'?journey='+name,random:seeded(1)})
  g("hide();crossing.paused=false;var prey=mobs.find(m=>!m.dead),purse=coinsFrom(prey);hit(hero,prey,1e9)");const a=load({store,search:'?journey='+name,random:seeded(2)}),now=JSON.parse(store['bur.hero.'+name])
  assert.equal(count(now),count(h)+1);assert.deepEqual([now.gold,now.lv,a('journeyFailed')],[77+g('purse'),12,false]);if(key==='bur1')assert.equal(store.bur1,text)
  assert.ok(now.eq[0].protected&&now.eq[0].set===1);assert.equal(now.points+now.a.reduce((x,y)=>x+y),7)
 }
}
console.log('saves passed')
