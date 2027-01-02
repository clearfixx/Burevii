// CORE-15A. The shelf that answers later, over a model of a transactional disk. The real IndexedDB is asked in Chrome: tools/audit/database.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{load,seeded}=require('./runtime.js')
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8'),code=new vm.Script(['save-format.js','storage.js','storage-db.js'].map(read).join('\n')+'\n;this.api={heroStorage,deferredShelf,moveHeroes,useShelf,withSlot,browserShelf}')
const world=(localStorage={})=>{const env={localStorage,setTimeout};vm.createContext(env);code.runInContext(env);return env.api}
const KEY='bur.hero.1',plain=x=>JSON.parse(JSON.stringify(x)),tick=(ms=0)=>new Promise(r=>setTimeout(r,ms))
// kept: what is on the disk. Every send is whole or nothing, in order, and compares before it writes, as databaseDisk does.
function disk(kept=new Map){
 let line=Promise.resolve();const d={kept,refuse:0,room:Infinity,sends:0,dead:false,open:async()=>{d.opened=true;await line.catch(()=>{});return [...kept]},
  send(expect,steps){const work=async()=>{await tick();if(!d.opened)throw Error('closed');d.sends++;if(d.dead)return new Promise(()=>{});if(d.refuse>0){d.refuse--;throw Object.assign(Error('no'),{name:'UnknownError'})}
    for(const [k,t] of expect)if((kept.get(k)??null)!==t)throw Object.assign(Error(),{name:'Elsewhere'})
    const next=new Map(kept);for(const [k,t] of steps)t==null?next.delete(k):next.set(k,t);let size=0;for(const [k,t] of next)size+=k.length+t.length;if(size>d.room)throw Object.assign(Error(),{name:'QuotaExceededError'})
    kept.clear();for(const [k,t] of next)kept.set(k,t)},r=line.then(work);line=r.catch(()=>{});return r}};return d}
let serial=0;const things=n=>Array.from({length:n},()=>({j:serial%6,q:serial%4,n:9+serial%9,level:20,uid:++serial}))
const hero=(o={})=>({a:[20,20,0,0,10,0],eq:Array(6).fill(null),bag:[],storage:[],lv:20,xp:0,points:7,gold:0,k:9,deaths:0,boss:0,v:4,skills:{},quests:{book:2},pendingDrops:[],...o})
const fresh=async d=>{const w=world(),on=await w.deferredShelf(d);return {on,places:w.heroStorage('bur',on),open(n='1'){const f=this.places.read(n),s=this.places.session(n,f);return {f,save:o=>s.save({...f.hero,...o})}}}}
const onDisk=async d=>{const t=await fresh(disk(new Map(d.kept))),f=t.places.read('1');return {state:f.state,gold:f.hero?.gold,queue:f.hero?.pendingDrops.length}}
;(async()=>{
 // ---- 1. Queues of 1 000, 6 000 and 20 000: one moment is one transaction, and the game does not wait for it.
 for(const n of [1000,6000,20000]){const d=disk(),t=await fresh(d),q=things(n);t.places.create('1',hero({pendingDrops:q}));await t.on.flush();assert.equal(d.sends,1);const s=t.open();assert.equal(s.save({gold:5}),null);assert.equal(s.save({gold:6}),null);assert.equal((await onDisk(d)).gold,0,'the disk is not asked at once');await t.on.flush();assert.equal(d.sends,2,'two saves of one moment travel together')
  const f=(await fresh(d)).places.read('1');assert.equal(f.hero.gold,6);assert.deepEqual(plain(f.hero.pendingDrops),plain(q));assert(![...d.kept.keys()].some(k=>k.includes('.lock.')))}
 // ---- 2. The page dies at any moment: the disk holds one of the saves, whole, and never an older one than has been confirmed.
 {const d=disk(),t=await fresh(d);t.places.create('1',hero({pendingDrops:things(150)}));await t.on.flush();const s=t.open();let sure=0
  for(let i=1;i<=60;i++){assert.equal(s.save({gold:i,pendingDrops:things(i*7%430)}),null);if(i%4===0){await t.on.flush();sure=i}else if(i%3===0)await tick();const x=await onDisk(d);assert.equal(x.state,'good');assert(x.gold>=sure&&x.gold<=i,i+': '+x.gold);assert.equal(x.queue,x.gold?x.gold*7%430:150)}}
 // ---- 3. Two tabs without any claims, the audit of CORE-14 over the database: one writes, the other is told, and stops.
 {const d=disk(),t=await fresh(d);t.places.create('1',hero({pendingDrops:things(150)}));await t.on.flush();const a=await fresh(d),b=await fresh(d),sa=a.open(),sb=b.open(),heard=[];for(const [n,x] of [['a',a],['b',b]])x.on.onTrouble((kind,slots)=>heard.push(n+kind+slots))
  assert.equal(sa.save({gold:111,pendingDrops:things(6000)}),null);assert.equal(sb.save({gold:222,pendingDrops:things(6000)}),null);await Promise.allSettled([a.on.flush(),b.on.flush()]);assert.deepEqual(heard,['belsewhere1']);assert.deepEqual(await onDisk(d),{state:'good',gold:111,queue:6000})
  assert.equal(sb.save({gold:223}),'elsewhere');b.on.set('bur.settings','{}');await b.on.flush();assert.equal(d.kept.get('bur.settings'),'{}','other things of that tab go on');assert.equal((await onDisk(d)).gold,111)
  for(let i=0;i<40;i++){assert.equal(sa.save({gold:1000+i}),null);if(i%3===0)await tick()}await a.on.flush();assert.equal((await onDisk(d)).gold,1039,'the owner is never mistaken for a stranger')
  // After the other has let go, a new look at the disk opens the way.
  await b.on.reload();assert.equal(b.open().save({gold:7}),null);await b.on.flush();assert.equal((await onDisk(d)).gold,7);sa.save({gold:8});await a.on.flush().catch(()=>{});assert.equal((await onDisk(d)).gold,7)
  const used=new Set(['hero','copy'].flatMap(k=>JSON.parse(d.kept.get('bur.'+k+'.1')).parts.map(p=>p[0])));assert([...d.kept.keys()].filter(k=>k.startsWith('bur.part.')).length===used.size)}
 // ---- 4. The disk refuses. The hero goes on in memory, the player is told, the next save brings everything, in the right order.
 for(const between of [0,1,3]){const d=disk(),t=await fresh(d),heard=[];t.places.create('1',hero());await t.on.flush();t.on.onTrouble(k=>heard.push(k));const s=t.open();d.refuse=1;for(let i=1;i<=3;i++){s.save({gold:i,pendingDrops:things(120*i)});if(between)await tick(between)}
  await t.on.flush();assert.deepEqual(await onDisk(d),{state:'good',gold:3,queue:360});assert.deepEqual(heard,['failed']);assert.equal(t.on.state().trouble,null);assert.equal(s.save({gold:4}),null);await t.on.flush();assert.equal((await onDisk(d)).gold,4)}
 {const d=disk(),t=await fresh(d);t.places.create('1',hero());await t.on.flush();const s=t.open();d.refuse=9;s.save({gold:1});await assert.rejects(t.on.flush());assert.equal((await onDisk(d)).gold,0,'the last good record stays');assert.equal(t.on.state().trouble,'UnknownError');d.refuse=0;await t.on.flush();assert.equal((await onDisk(d)).gold,1)}
 // No room: what was kept aside goes first; if that is not enough, the old record stays and room brings the saving back.
 {const d=disk(),t=await fresh(d),heard=[];t.places.create('1',hero());t.on.set('bur.before.2','x'.repeat(30000));await t.on.flush();t.on.onTrouble(k=>heard.push(k));d.room=40000;const s=t.open();s.save({gold:1,pendingDrops:things(250)});await t.on.flush();assert.equal((await onDisk(d)).gold,1);assert.equal(d.kept.has('bur.before.2'),false);assert.deepEqual(heard,[])
  s.save({gold:2,pendingDrops:things(3000)});await assert.rejects(t.on.flush(),{name:'QuotaExceededError'});assert(heard.includes('full'));assert.equal((await onDisk(d)).gold,1);// The long queue is still the older generation for one save more.
  s.save({gold:3,pendingDrops:[]});s.save({gold:4});await t.on.flush();assert.equal((await onDisk(d)).gold,4)}
 // The page closes before the disk has answered: the next one carries the last moment in. Once, and not over somebody else's hero.
 {const d=disk(),box={},aside={get:k=>box[k]??null,set:(k,t)=>{box[k]=t},remove:k=>{delete box[k]},keys:()=>Object.keys(box)},w=world(),visit=async(from=d)=>{const on=await w.deferredShelf(from,aside),places=w.heroStorage('bur',on),f=places.read('1');return {on,f,save:places.session('1',f).save}}
  const t=await fresh(d);t.places.create('1',hero({pendingDrops:things(150)}));await t.on.flush();const a=await visit();a.save({...a.f.hero,gold:5,pendingDrops:things(260)});await a.on.flush();d.dead=true;a.save({...a.f.hero,gold:6,pendingDrops:things(390)});await tick();a.save({...a.f.hero,gold:7,pendingDrops:things(410)});a.on.rescue();await tick(5)
  assert.equal(Object.keys(box).length,1);const left={...box},d2=disk(new Map(d.kept)),b=await visit(d2);assert.deepEqual([b.f.state,b.f.hero.gold,b.f.hero.pendingDrops.length],['good',7,410]);assert.deepEqual(box,{});b.save({...b.f.hero,gold:8});await b.on.flush()
  // The first of the two moments had landed after all.
  {const d3=disk(new Map(d.kept)),m=JSON.parse(Object.values(left)[0]);assert.equal(m.length,2);await d3.open();await d3.send(m[0].expect,m[0].steps);Object.assign(box,left);assert.equal((await visit(d3)).f.hero.gold,7);assert.deepEqual(box,{})}
  Object.assign(box,left);const c=await visit(d2);assert.equal(c.f.hero.gold,8,'an old rescue does not come back');assert.deepEqual(box,{});c.on.rescue();assert.deepEqual(box,{},'nothing on its way: nothing is left behind');box['bur.rescue.1']='{';assert.equal((await visit(d2)).f.hero.gold,8);assert.deepEqual(box,{})}
 // ---- 5. The heroes move over. The old place is only read.
 const v138=JSON.stringify(require('./fixtures/save-v138.json')),old=require('./fixtures/old-saves.json')
 const house=()=>{const data={'bur.settings':'{"volume":5}','bur.hero.2':v138,bur1:JSON.stringify(old[0].save),'bur.hero.3':'{broken'},w=world(data);w.heroStorage().create('1',hero({gold:11,pendingDrops:things(950)}));const f=w.heroStorage().read('1');w.heroStorage().session('1',f).save({...f.hero,gold:12});return [data,w]}
 {const [data,w]=house(),was={...data},d=disk(),to=await w.deferredShelf(d),res=await w.moveHeroes(to);assert.deepEqual(plain(res),[1,2,3,'legacy'].map(n=>({slot:String(n),result:'moved'})));assert.deepEqual(data,was)
  for(const [k,t] of Object.entries(data))assert.equal(d.kept.get(k),t,k);for(const n of ['1','2','3','legacy'])assert.equal(JSON.stringify(w.heroStorage('bur',to).read(n).hero),JSON.stringify(w.heroStorage().read(n).hero))
  // Once. A deleted hero does not come back, a played one is not overwritten, and a change in the old place is only reported.
  const places=w.heroStorage('bur',to),f=places.read('1');places.session('1',f).save({...f.hero,gold:50});places.remove('2');await to.flush();const g=w.heroStorage().read('1');w.heroStorage().session('1',g).save({...g.hero,gold:13})
  const again=await w.deferredShelf(d);assert.deepEqual(plain(await w.moveHeroes(again)).map(x=>x.result),['changed','before','before','before']);assert.equal(w.heroStorage('bur',again).read('1').hero.gold,50);assert.equal(w.heroStorage('bur',again).read('2').state,'empty')}
 // Cut off at any write, refused, or read back wrong: nothing half-moved, the old place whole, the next start does it all.
 for(const how of ['dies','refuses','lies']){const [data,w]=house(),was={...data},d=disk(),to=await w.deferredShelf(d);if(how==='dies'){d.dead=true;w.moveHeroes(to);await tick(20);d.dead=false}else{if(how==='refuses')d.refuse=99;else{const open=d.open;d.open=async()=>(await open()).map(([k,t])=>[k,k==='bur.copy.1'?t.slice(1):t])}
   await assert.rejects(w.moveHeroes(to));d.refuse=0}
  assert.deepEqual(data,was);assert(![...d.kept.keys()].some(k=>k!=='bur.settings'),how+' left '+[...d.kept.keys()]);const d2=disk(d.kept),later=await w.deferredShelf(d2);assert.equal((await w.moveHeroes(later)).filter(x=>x.result==='moved').length,4)}
 // ---- 6. The game itself over it: a fight, a trade, a new visit.
 {const d=disk(new Map([[KEY,v138]])),w=world(),visit=async(seed,now)=>{const on=await w.deferredShelf(d),store={};return {on,g:load({store,search:'?journey=1',random:seeded(seed),now,extra:{bureviiShelf:on}}),store}}
  const sum='[s.gold,s.k,s.bag.length,pendingDrops.length,s.potions.join()].join()',a=await visit(3,1.8e12);a.g("hide();crossing.paused=false;hit(hero,mobs.find(u=>!u.dead),1e9);hero.x=0;hero.y=120;s.gold=900;buyPotion('minor',2);shop();viewOffer('sell',0);acceptOffer()");const end=a.g(sum);await a.on.flush();assert.deepEqual(a.store,{});const b=await visit(4,1.8e12+1e5);assert.equal(b.g(sum),end)
  b.g('hide();s.gold=5;save()');await b.on.flush();a.g('s.gold=1e6;save()');await a.on.flush().catch(()=>{});await tick(5);assert.equal(a.g('save()'),false);assert.match(a.g('journeyStatus()'),/іншій вкладці/);assert.equal((await visit(5,1.8e12+2e5)).g('s.gold'),5)
  const c=await visit(6,1.8e12+3e5);d.refuse=1;c.g('s.gold=77;save()');await tick(10);assert.match(c.g('journeyStatus()'),/ще не записано/);assert.equal(c.g('s.gold=78;save()'),true);await c.on.flush();assert.match(c.g('saveIssue||"добре"'),/добре/)}
 console.log('database passed')
})().catch(e=>{console.error(e);process.exitCode=1})
