// CORE-10.3. The extended map as a campaign with real saves. The old bounds are simulated for rollback checks.
// node tools/audit/readiness.cjs [--orders 200] [--walks 12]     → docs/data/core10/campaign-readiness.json
const path=require('node:path'),{load,seeded,arg,write,round,BASE}=require('./common.cjs'),{OPS,box,setup,KEY}=require('../saves/ledger.cjs'),{DEEDS,ALL,REWARD}=require('./migration.cjs')
const fixtures=require('../../tests/fixtures/old-saves.json')
// The deeds of the migration audit throw loot away; where loot matters it is kept.
const DEEDS_LOOT='var realDrop=collectDrop;'+DEEDS+';collectDrop=realDrop'
const COPY='bur.copy.1',hero=(o={})=>({a:[20,20,0,0,17,0],eq:Array(6).fill(null),bag:[],storage:[],lv:20,xp:0,points:0,gold:0,k:40,deaths:0,boss:0,v:2,skills:{},found:[],quests:{book:4},difficulty:0,place:0,...o})
const thing=(i,o={})=>({j:i%6,q:i%3,n:9+i%9,level:20,...o})
// wide: the extended map. Otherwise the previous campaign.
const open=(store,{wide=true,seed=5,now=1.8e12,slot='1'}={})=>{const g=load({store,search:'?journey='+slot+(wide?'&march=4':''),random:seeded(seed),now,smallMap:!wide});g('hide();crossing.paused=false');g.json=c=>JSON.parse(g('JSON.stringify('+c+')'));return g}
const items=h=>[...h.eq,...h.bag,...h.storage||[],...h.pendingDrops||[]].filter(o=>o&&!(o.belt==='worn'&&o.level===1)) // the starting belt is a gift, not a thing of the old save
const faults=[],check=(ok,what)=>{if(!ok)faults.push(what);return !!ok}

// ---- 1. Saves of the past on the extended map, and there and back between the two maps.
function oldSaves(){
 const rows=[]
 const all=[...fixtures.map(f=>({name:f.from,key:f.key,save:f.save})),...[1,5,20,30,45,60].flatMap(lv=>[0,2].flatMap(difficulty=>[0,2].map(place=>({name:[lv,difficulty,place].join('/'),key:KEY,save:hero({lv,difficulty,place,a:[lv-1,lv-1,0,0,lv-1,0],bag:Array.from({length:12},(_,i)=>thing(i,{level:Math.min(lv,20)})),found:[1,4],quests:{book:lv%5},down:{'0:3':1.8e12+20e3},...(place?{arrival:{from:0,hp:30}}:{})})}))))]
 for(const {name,key,save} of all){
  const slot=key==='bur1'?'legacy':'1',store={[key]:JSON.stringify(save)},sum=h=>JSON.stringify([items(h).map(({post,leech,...o})=>o), // forbidden life steal is replaced at loading: tests/lifesteal.cjs
   h.lv,h.gold,h.k,h.found||[],h.quests?.book||0,h.points+h.a.reduce((x,y)=>x+y,0)])
  const first=open(store,{slot});let ok=!first('journeyFailed')&&first('mobs.length')===137&&sum(first.json('{...s,pendingDrops}'))===sum(save)
  for(const wide of [false,true,false,true]){first('save()');const g=open(store,{slot,wide});ok&&=!g('journeyFailed')&&sum(g.json('{...s,pendingDrops}'))===sum(save)&&g('mobs.length')===(wide?137:34)}
  check(ok,'old save '+name);rows.push({name,ok})
 }
 return {count:rows.length,failed:rows.filter(r=>!r.ok).length}
}
// ---- 2. The stories in random order with the page closed after any step: saved politely or torn away.
function stories(count){
 const bad=[];let reloads=0,steps=0
 for(let n=1;n<=count;n++){
  const store={[KEY]:JSON.stringify(hero())},dice=seeded(n*7919+13);for(let i=0;i<5;i++)dice();let now=1.8e12,paid=0,done=false,k=0
  const start=()=>{const g=open(store,{now,seed:n*31+k});g(DEEDS);return g};let g=start()
  const chests=g.json('[page("mill"),page("watch"),page("chapel"),west.tracking.cache].reduce((n,b)=>n+boxGold(b),0)')
  while(!done&&k<900){const d=ALL[Math.floor(dice()*ALL.length)],was=g('s.gold-tale'),r=dice();g(`deeds.${d}()`);k++
   if(r<.08)g('hero.hp=1;hit(mobs[0],hero,1e6);for(let i=0;i<120;i++)tick(1/30)')
   else if(r<.12)g('hide();{const d=gates().find(g=>g.to===2);if(d){hero.x=d.x;hero.y=d.y+40;passGate(2);hide();tick(.1);comeOut()}}')
   paid+=g('s.gold-tale')-was;const want=g.json('[stories(),west.coal.step,west.bell.silent,west.tracking.won,west.caravan.sites.map(p=>!!p.seen),s.found]')
   if(dice()<.35){if(dice()<.5)g('save()');now+=Math.floor(dice()*4e6);g=start();reloads++;if(JSON.stringify(g.json('[stories(),west.coal.step,west.bell.silent,west.tracking.won,west.caravan.sites.map(p=>!!p.seen),s.found]'))!==JSON.stringify(want)){bad.push({n,step:k,after:d,what:'стан не зберігся'});break}}
   done=Object.values(g.json('stories()')).every(Boolean)}
  g=start();const was=g('s.gold-tale');for(const d of [...ALL,'kiln1','kiln0','kiln2',...ALL])g(`deeds.${d}()`);paid+=g('s.gold-tale')-was;steps+=k
  if(!done||paid!==REWARD+chests)bad.push({n,done,paid,want:REWARD+chests})
 }
 for(const b of bad)check(false,'stories '+JSON.stringify(b))
 return {count,reloads,steps,bad}
}
// ---- 3. Every write of a deed is a moment at which the browser may die. Whatever is on the disk then must be whole.
function writes(){
 const rows=[]
 for(const deed of ['bell','bear','mill','cache','kilns','caravan','ribbon']){
  const data={[KEY]:JSON.stringify(hero())},log=[],store=new Proxy(data,{set(o,k,v){o[k]=v;if(k===KEY)log.push(v);return true}}),g=open(store);g(DEEDS_LOOT)
  if(deed==='cache')g('deeds.bear()');if(deed==='ribbon')g('for(const d of ["mill","watch","chapel","bell"])deeds[d]()')
  g('save()');const before=JSON.parse(data[KEY]);log.length=0
  g({kilns:'deeds.kiln1();deeds.kiln0();deeds.kiln2()',caravan:'deeds.cart();deeds.guard();deeds.trader()'}[deed]||`deeds.${deed}()`)
  // A state counts as torn when a flag of a victory or a payment is on the disk without what belongs to it.
  const torn=log.filter(t=>{const h=JSON.parse(t),q=h.quests,p=before.quests||{},paid=[['bell',90],['silver',85],['caravan',80]].filter(([k])=>q[k]?.paid&&!p[k]?.paid).reduce((n,[,x])=>n+x,0)+(q.coal===3&&p.coal!==3?75:0)
   const won=(q.bell?.silent&&!p.bell?.silent?1:0)+(q.silver?.won&&!p.silver?.won?1:0),opened=(h.found||[]).length>(before.found||[]).length
   return h.gold-before.gold<paid+(opened?1:0)||won&&(h.k<=before.k||(h.pendingDrops||[]).length<=(before.pendingDrops||[]).length)}).length
  check(!torn,'torn write '+deed+' '+torn+'/'+log.length);rows.push({deed,writes:log.length,torn})
 }
 return rows
}
// ---- 4. Caches: each once, whatever is reloaded, on both maps and in the cave.
function caches(){
 const store={[KEY]:JSON.stringify(hero())};let g=open(store);const list=g.json('boxes.filter(b=>b.id).map(b=>b.id)');let twice=0,empty=0
 for(const id of list){const take="(()=>{const w=s.gold,b=boxes.find(b=>b.id==="+id+");hide();hero.x=b.x;hero.y=b.y+44;interact(b);if(b.hunterCache)readHunterCache();hide();return s.gold-w})()"
  if(!(g(take)>0))empty++;if(g(take)>0)twice++;g=open(store);if(g(take)>0)twice++;const small=open(store,{wide:false});if(small(`boxes.some(b=>b.id===${id})`)&&small(take)>0)twice++;g=open(store)}
 check(!twice&&!empty,'caches '+twice+' twice, '+empty+' empty');return {count:list.length,twice,empty}
}
// ---- 5. Items: the ledger of CORE-04 on the big map. Numbered things may neither vanish nor double.
function walks(count,steps=250){
 let reloads=0,made=0,late=0
 for(let k=1;k<=count;k++)try{const r=ledger(k,steps,k%3?0:.25);reloads+=r.reloads;made+=r.made;late+=r.late}catch(e){check(false,'walk '+k+': '+e.message)}
 return {count,steps,reloads,made,late}
}
function ledger(seed,steps,fail){
 const b=box(),r=seeded(seed*7919+1),out={reloads:0,made:0,late:0};b.data[KEY]=JSON.stringify(hero({points:7,gold:500,a:[20,20,0,0,10,0],bag:Array.from({length:30},(_,i)=>thing(i,{uid:'b'+i})),quests:{book:2}}))
 let now=1.8e12,g,saved
 const ops={...OPS,named:'{const u=mobs.find(u=>(u.bell||u.silver)&&!u.dead);if(u&&!hero.dead){hide();hit(hero,u,1e9)}}'},gains={kill:5,killMany:45,named:5},loses={sell:1,throwOut:1,dropThrow:1}
 // Every thing, the trophies too, gets its number where it is made.
 const start=()=>{g=open(b.store,{now,seed:Math.floor(r()*1e9)+1});g(setup);g('enemyReward=reward;lootFrom=(old=>e=>{const l=old(e);for(const o of l)o.uid=s.uid=(s.uid||0)+1;return l})(lootFrom)')};start();const seen=[g('state()')]
 for(let i=0;i<steps;i++){
  if(r()<.05){b.fill(false);if(r()<.5)g('save()');saved=g('kept()');if(!seen.includes(saved))throw Error('saved state never existed');now+=Math.floor(r()*4e5);start();out.reloads++;if(g('state()')!==saved)throw Error('reload changed the hero');seen.length=0;seen.push(saved);continue}
  const names=Object.keys(ops),op=names[Math.floor(r()*names.length)],was=g.json('ids()'),stood=g('state()');b.fill(r()<fail);g(ops[op]);const now2=g.json('ids()')
  if(new Set(now2).size!==now2.length)throw Error('duplicate after '+op)
  const lost=was.filter(x=>!now2.includes(x)),got=now2.filter(x=>!was.includes(x));if(lost.length>(loses[op]||0))throw Error('lost after '+op);if(got.length>(gains[op]||0))throw Error('gained after '+op)
  if(g('s.bag.length>36||s.storage.length>36'))throw Error('overfull after '+op)
  out.made+=got.length;seen.push(g('state()'));if(!fail&&op!=='hurt'&&op!=='wait'&&op!=='later'&&g('state()')!==stood&&g('state()')!==g('kept()'))out.late++
 }
 if(out.late)check(false,'saved late '+out.late)
 return out
}
// ---- 6. Tabs: whoever saved last keeps the slot; the other one is told and cannot spoil it.
function tabs(){
 // Opening a page writes the hour, so the tab opened last owns the slot and the older one becomes a spectator.
 const rows=[],run=(name,wideA,wideB)=>{
  const store={[KEY]:JSON.stringify(hero({gold:100}))},a=open(store,{wide:wideA}),b=open(store,{wide:wideB,seed:9,now:1.8e12+6e4}),kept=store[KEY]
  a('hit(hero,mobs.find(u=>!u.dead&&!u.pack),1e7);s.gold+=5000;save();hide()')
  const calm=store[KEY]===kept,told=a('saveIssue').includes('іншій вкладці')
  b('hit(hero,mobs.filter(u=>!u.dead&&!u.pack).at(-1),1e7);s.gold+=7;save()');const goes=JSON.parse(store[KEY]).gold===b('s.gold')&&JSON.parse(store[KEY]).pendingDrops.length===1
  a('save()');const still=JSON.parse(store[KEY]).gold===b('s.gold'),again=open(store,{wide:wideA,now:1.8e12+9e4}),wakes=again('save()')===true&&again('s.gold')===b('s.gold')&&again('pendingDrops.length')===1
  rows.push({name,ok:check(calm&&told&&goes&&still&&wakes,'tabs '+name+[calm,told,goes,still,wakes])})}
 run('дві розширені',true,true);run('стара мала й нова розширена',false,true);run('нова розширена й стара мала',true,false)
 // Another slot in another tab is another hero.
 const store={[KEY]:JSON.stringify(hero()),'bur.hero.2':JSON.stringify(hero({gold:3}))},a=open(store),b=open(store,{slot:'2'});a('s.gold=11;save()');rows.push({name:'різні герої',ok:check(b('s.gold=22;save()')===true&&JSON.parse(store[KEY]).gold===11&&JSON.parse(store['bur.hero.2']).gold===22,'two slots')})
 return rows
}
// ---- 7. Broken and full storage.
function recovery(){
 const rows=[],add=(name,ok)=>rows.push({name,ok:check(ok,name)}),full=JSON.stringify(hero({gold:77,quests:{book:4,bell:{silent:true,paid:true},coal:2,silver:{won:true,paid:false},caravan:{seen:['cart'],paid:false}}}))
 let store={[COPY]:full},g=open(store);add('основного запису немає — береться копія',g('s.gold===77&&west.bell.paid&&west.coal.step===2&&west.tracking.won&&west.caravan.sites[0].seen')===true)
 store={[KEY]:full.slice(0,-9),[COPY]:full};g=open(store);add('пошкоджений запис відкладено, герой відкрито з копії',!g('journeyFailed')&&g('s.gold')===77&&JSON.parse(store['bur.broken.1'])[0]===full.slice(0,-9));store={[KEY]:full.slice(0,-9),[COPY]:'{'};g=open(store);add('пошкоджено все: нічого не затирається',g('journeyFailed')&&g('save()')===false&&store[KEY]===full.slice(0,-9)&&store[COPY]==='{')
 const strange=[{bell:7,silver:'x',coal:99,caravan:null},{bell:{silent:'yes',paid:1},silver:[],coal:-1,caravan:{seen:'cart',paid:'no'}},{}];add('чужі значення в історіях не ламають гру',strange.every(q=>{const st={[KEY]:JSON.stringify(hero({quests:{book:4,...q}}))},g=open(st);return !g('journeyFailed')&&!g('west.bell.silent||west.bell.paid||west.coal.step||west.tracking.won||west.caravan.paid')&&g('save()')===true}))
 {const b=box();b.data[KEY]=full;const g=open(b.store);g(DEEDS_LOOT);b.fill(true);g('var u=mobs.find(u=>!u.dead&&!u.pack);hit(hero,u,1e7);deeds.trader()');const stays=b.data[KEY]===full||JSON.parse(b.data[KEY]).k===40,drops=g('pendingDrops.length');b.fill(false);g('save()');add('місце скінчилося: старий запис цілий, пізніше все дописується',stays&&drops===1&&JSON.parse(b.data[KEY]).pendingDrops.length===1)}
 {const st={[KEY]:full},g=open(st);g('save()');const was=g("heroFile(heroStorage().read('1').hero)"),back=g('heroFile(parseBackup('+JSON.stringify(was)+'))');add('резервна копія зберігає всі історії',back===was&&JSON.parse(was).hero.quests.caravan.seen[0]==='cart')}
 return rows
}
// ---- 8. A bag that is full and a queue nobody empties: does it still save, and how long does it take?
function queue(){
 const kinds=[100,1000,5000,10000,20000].map(n=>{const store={[KEY]:JSON.stringify(hero({bag:Array.from({length:36},(_,i)=>thing(i)),pendingDrops:Array.from({length:n},(_,i)=>({...thing(i),ilvl:20,stat:1,min:0,pre:[4,3,3,4,0,3][i%6],post:[4,1,1,1,0,1][i%6]}))}))},g=open(store);let t=process.hrtime.bigint();for(let i=0;i<5;i++)g('save()');const ms=Number(process.hrtime.bigint()-t)/5e6
  g('var u=mobs.find(u=>!u.dead&&!u.pack);hit(hero,u,1e7)');const again=open(store);check(again('pendingDrops.length')===n+1&&again('s.bag.length')===36,'queue '+n)
  return {items:n,chars:store[KEY].length,withCopy:2*store[KEY].length,share:round(2*store[KEY].length/5.2e6),saveMs:round(ms,1)}})
 const perItem=(kinds[3].chars-kinds[2].chars)/5000;return {rows:kinds,perItem:round(perItem,0),fits:Math.floor(5.2e6/2/perItem)}
}
// ---- 9. Between the places: loot, wounds, victories, levels.
function places(){
 const rows=[],add=(name,ok)=>rows.push({name,ok:check(ok,name)}),down="{const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+40;passGate(2);hide();tick(.1)}"
 const store={[KEY]:JSON.stringify(hero({lv:14,xp:0}))};let g=open(store,{now:1.8e12});g(DEEDS)
 g('deeds.bell();deeds.bear();deeds.kiln1()');const drops=g('pendingDrops.length');g(down);add('спуск у підземелля',g('world.id')===2)
 g('hit(hero,mobs[0],1e7);s.xp=need()-1;hit(hero,mobs.find(u=>!u.dead),1e7);save()');add('рівень під землею',g('s.lv')===15);const deep=JSON.parse(store[KEY])
 add('історії не губляться, коли збережено під землею',deep.quests.bell.silent&&deep.quests.silver.won&&deep.quests.coal===1)
 g('comeOut()');add('після виходу вороги земель лишаються у своїх межах',g('mobs.every(u=>!u.region||u.lv===clamp(s.lv,regions.find(r=>r.id===u.region).min,regions.find(r=>r.id===u.region).max))')===true);add('іменні лишаються полеглими',g('west.bell.keeper.dead>0&&mobs.find(u=>u.silver).dead>0')===true)
 g(down);g('hit(mobs.find(u=>!u.dead),hero,1e7);for(let i=0;i<120;i++)tick(1/30)');add('смерть під землею повертає героя живим',g('!hero.dead&&hero.hp>0')===true)
 g('save()');g=open(store);add('перезавантаження після підземелля',g('world.id')===0&&g('west.bell.silent&&west.tracking.won&&west.coal.step===1')===true&&g('pendingDrops.length')>=drops)
 const forest=g.json('gates().map(g=>g.to)');add('брама Чорнолісу зачинена в кампанії',!forest.includes(1))
 return rows
}
// ---- 10. Death everywhere on the map: he wakes in the camp, whole, and nothing is lost.
function death(){
 const store={[KEY]:JSON.stringify(hero({gold:321,bag:[thing(1)]}))},g=open(store),spots=g.json('regions.map(r=>{const u=mobs.find(u=>u.region===r.id);return u&&[u.x,u.y]}).filter(Boolean)');let ok=true
 for(const [x,y] of spots){g(`hide();hero.x=${x}+60;hero.y=${y};hit(mobs[0],hero,1e7)`);const torn=open({...store});ok&&=torn('!hero.dead&&s.gold===321&&s.bag.length===1')===true;g('for(let i=0;i<100;i++)tick(1/20)');ok&&=g('!hero.dead&&D(hero.x-world.home[0],hero.y-world.home[1])<90&&s.gold===321&&s.bag.length===1')===true}
 return {places:spots.length,ok:check(ok,'death')}
}
module.exports={oldSaves,stories,writes,caches,walks,tabs,recovery,queue,places,death,open,hero,faults,KEY}
if(require.main===module){
 const data={base:BASE,oldSaves:oldSaves(),stories:stories(+arg('orders',200)),writes:writes(),caches:caches(),items:walks(+arg('walks',12)),tabs:tabs(),recovery:recovery(),queue:queue(),places:places(),death:death()}
 write('campaign-readiness.json',{...data,faults});console.log(JSON.stringify({...data,faults},null,1))
}
