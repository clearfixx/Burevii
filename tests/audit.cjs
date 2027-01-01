// CORE-05.8. Run with node tests/audit.cjs. What the audit of the integrated state found: forging in saves, the release build, the long queue.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),{spawnSync}=require('node:child_process'),{load,seeded}=require('./runtime.js')
const root=path.join(__dirname,'..'),KEY='bur.hero.1',COPY='bur.copy.1'
const hero=(o={})=>({a:[20,20,0,0,10,0],eq:Array(6).fill(null),bag:[],storage:[],pendingDrops:[],lv:20,xp:0,points:7,gold:500,k:9,deaths:0,boss:0,v:2,skills:{},quests:{book:2},...o})
const epic=(plus,o={})=>({j:0,q:3,n:20,level:20,plus,...o}),pack=h=>JSON.stringify({format:'burevii-hero-1',hero:h})
const open=(store,o={})=>load({store,search:'?journey=1',random:seeded(3),...o})

// 1. Forging. Every container, every door by which a hero enters the game or leaves it, one rule.
{
 const g=open({}),into={eq:o=>hero({eq:[o,null,null,null,null,null]}),bag:o=>hero({bag:[epic(1),o]}),storage:o=>hero({storage:[o]}),pendingDrops:o=>hero({pendingDrops:[epic(0),o]})}
 const takes=(code,h)=>{g.env.input=h;return g(`(()=>{try{${code};return true}catch{return false}})()`)}
 for(const [name,put] of Object.entries(into)){
  for(const bad of [-1,1.5,5,99,1e300,'3','',true,false,[],[2],{}]){
   const h=put(epic(bad)),text=JSON.stringify(h),say=name+' '+JSON.stringify(bad)
   assert.equal(takes('parseBackup(input)',pack(h)),false,'backup '+say)
   for(const store of [{[KEY]:text},{[COPY]:text}]){const was={...store},x=open(store);assert.equal(x('journeyFailed'),true,'slot '+say);x('save()');assert.deepEqual(store,was,'refused bytes stay as they were')}
   const old={bur1:JSON.stringify({...h,v:1})},x=open(old,{search:'?journey=legacy'});assert.equal(x('journeyFailed'),true,'legacy '+say)
  }
  for(const good of [undefined,null,0,1,3,4]){const h=put(epic(good));assert.equal(takes('parseBackup(input)',pack(h)),true,name+' '+good);assert.equal(open({[KEY]:JSON.stringify(h)})('journeyFailed'),false)}
 }
 // The limit follows the item's own level; an old item without a level keeps its three steps.
 for(const [level,cap] of [[undefined,3],[0,3],[1,3],[10,3],[19,3],[20,4],[30,5],[59,7],[60,8]])for(const [plus,fine] of [[cap,true],[cap+1,false]]){
  assert.equal(takes('parseBackup(input)',pack(hero({bag:[epic(plus,{level})]}))),fine,level+' +'+plus);assert.equal(g(`forgeCap(${JSON.stringify({level})})`),cap)
 }
 // The smith, the generator and the save agree at every level, and whatever he forges can be saved and carried away.
 const f=open({});assert.equal(f(`(()=>{s.gold=1e12;for(let lv=1;lv<=60;lv++){s.lv=lv;s.eq[0]=generateItem({slot:0,quality:3,level:lv},lv);smith();for(let i=0;i<12;i++){viewOffer('forge',0);acceptOffer()}
  if(s.eq[0].plus!==forgeCap(s.eq[0])||itemFaults(s.eq[0]).length||!save())return lv;parseBackup(JSON.stringify({format:'burevii-hero-1',hero:JSON.parse(localStorage['${KEY}'])}))}return 0})()`),0)
 assert.equal(f('s.eq[0].plus++;save()'),false);assert.equal(open(f.store)('s.eq[0].plus'),8)
 // The title screen has no game rules at all and still knows the limit.
 const alone={};vm.runInNewContext(fs.readFileSync(root+'/dist/save-format.js','utf8')+';this.check=parseBackup',alone);assert.throws(()=>alone.check(pack(hero({bag:[epic(5)]}))));assert.ok(alone.check(pack(hero({bag:[epic(4)]}))))
 // Saved builds of the workshop go through the same door.
 const lab=load({store:{'bur.lab.builds':JSON.stringify([{id:'b1',name:'Б',created:1,level:20,attributes:[0,0,0,0,0,0],skills:{},gear:[epic(9),null,null,null,null,null]}])},search:'?journey=1&lab=1',dev:true,random:seeded(1)})
 assert.equal(lab('workshop.builds.list().code'),'shelf')
}
// 2. The release build, as built: the same address opens an ordinary journey and no test storage appears.
{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'burevii-')),tool=path.join(root,'tools/release/build.cjs')
 for(const extra of [[],['--profile','release']]){
  const home=path.join(tmp,'b'+extra.length),out=path.join(home,'dist');fs.mkdirSync(home);assert.equal(spawnSync(process.execPath,[tool,out,...extra]).status,0)
  fs.mkdirSync(home+'/tests');fs.copyFileSync(__dirname+'/runtime.js',home+'/tests/runtime.js');const built=require(home+'/tests/runtime.js')
  for(const store of [{},{[KEY]:JSON.stringify(hero())}]){
   const g=built.load({store,search:'?journey=1&lab=1',dev:true,random:seeded(2)});g('hide();crossing.paused=false;s.gold+=5;hit(hero,mobs.find(m=>!m.dead),1e9);save()')
   assert.deepEqual([g('crossing.lab'),g('s.lab'),g('typeof workshop'),g('lootSettings.profile')],[false,undefined,'undefined',extra[1]||'development'])
   assert.deepEqual(Object.keys(store).sort(),[COPY,KEY]);assert.equal(JSON.parse(store[KEY]).lab,undefined)
   assert.equal(built.load({store,search:'?journey=1',random:seeded(2)})('s.gold'),g('s.gold'))
  }
  // A test copy left over from a development build is neither opened nor touched.
  const left={[KEY]:JSON.stringify(hero()),'bur.lab.hero.1':JSON.stringify(hero({lab:1,gold:1e6}))},was=left['bur.lab.hero.1'],g=built.load({store:left,search:'?journey=1&lab=1',random:seeded(2)});g('save()');assert.equal(g('s.gold'),500);assert.equal(left['bur.lab.hero.1'],was)
  // The built loader asks only for files that exist, with or without the word.
  const read=f=>fs.readFileSync(path.join(out,f),'utf8'),html=read('index.html'),names=[...html.matchAll(/<script [^>]*src="([^"?]+)/g)].map(m=>m[1]);assert.ok(!html.includes('data-dev')&&names.every(f=>fs.existsSync(path.join(out,f))))
  const got=[],tag=file=>({remove(){},dataset:{},getAttribute:()=>file});vm.runInNewContext(['save-format.js','storage.js','launch.js'].map(read).join('\n'),{location:{search:'?journey=1&lab=1',hash:''},URLSearchParams,localStorage:{},window:{},document:{getElementById:()=>({content:{querySelectorAll:()=>names.map(tag)}}),createElement:()=>({}),body:{append(n){if(n.src)got.push(n.src)}}}});assert.equal(got.length,names.length)
 }
 // If the switch ever moves, the build refuses and leaves nothing behind.
 const fork=path.join(tmp,'fork');fs.mkdirSync(fork+'/tools/release',{recursive:true});fs.cpSync(root+'/dist',fork+'/dist',{recursive:true});fs.copyFileSync(tool,fork+'/tools/release/build.cjs')
 fs.writeFileSync(fork+'/dist/crossing.js',fs.readFileSync(fork+'/dist/crossing.js','utf8').replace("query.get('lab')==='1'","query.has('lab')"))
 const r=spawnSync(process.execPath,[fork+'/tools/release/build.cjs',tmp+'/bad']);assert.notEqual(r.status,0);assert.equal(fs.existsSync(tmp+'/bad'),false)
 // The development page keeps its test mode.
 assert.equal(load({store:{},search:'?journey=1&lab=1',dev:true,random:seeded(1)})('crossing.lab&&workshop.active'),true)
 fs.rmSync(tmp,{recursive:true})
}
// 3. The long queue. A storage of a fixed size, as in a browser.
const things=n=>Array.from({length:n},(_,i)=>({j:i%6,q:i%4,n:9+i%9,level:20,uid:i}))
function disk(room,data={}){
 const size=()=>Object.entries(data).reduce((n,[k,v])=>n+k.length+v.length,0)
 return new Proxy(data,{set(o,k,v){v=String(v);if(size()-(o[k]?.length??-k.length)+v.length>room)throw Object.assign(Error('full'),{name:'QuotaExceededError'});o[k]=v;return true}})
}
{
 // Thirty thousand things leave through the title screen's own button and come back one for one.
 const h=hero({pendingDrops:things(30000),bag:things(36)}),data={[KEY]:JSON.stringify(h)};let blob,reloads=0
 const note={},confirm={},input={},button={dataset:{export:'1'}},panel={},slot={},cancel={}
 const box={querySelector:k=>({'#restorePanel':panel,'#restoreSlot':slot,'#cancelHero':cancel,'[role=status]':note,'#confirmHero':confirm,'#restoreHero':input})[k],querySelectorAll:q=>q==='[data-copy]'?[]:[button]}
 const main={querySelector:k=>k==='.backups'?box:{},querySelectorAll:()=>[]}
 vm.runInNewContext(['save-format.js','storage.js','launch.js'].map(f=>fs.readFileSync(root+'/dist/'+f,'utf8')).join('\n'),{localStorage:data,document:{body:{append(){}},head:{append(){}},createElement:t=>t==='main'?main:{click(){},remove(){}},getElementById:()=>({})},location:{search:'',hash:'#heroes',reload(){reloads++}},window:{addEventListener(){}},URLSearchParams,Blob,URL:{createObjectURL(b){blob=b}},setTimeout(){}})
 ;(async()=>{
  button.onclick();assert.ok(blob?.size>1024*1024,note.textContent);const text=await blob.text();input.files=[{size:blob.size,text:async()=>text}];await input.onchange();assert.equal(confirm.hidden,false,note.textContent)
  slot.value='2';slot.onchange();confirm.onclick();assert.equal(reloads,1);const back=JSON.parse(data['bur.hero.2']);assert.deepEqual([back.pendingDrops,back.bag],[h.pendingDrops,h.bag])
  const g=load({store:{...data},search:'?journey=2',random:seeded(4)});assert.equal(g('journeyFailed'),false);g('hide();crossing.paused=false;hit(hero,mobs.find(m=>!m.dead),1e9)');assert.equal(g('pendingDrops.length'),30001)

  // The hero no longer fits beside his recovery copy: the copy gives way, the progress does not stop.
  const start=JSON.stringify(hero({pendingDrops:things(3000)})),store=disk(start.length*2+3000,{[KEY]:start,[COPY]:start}),x=load({store,search:'?journey=1',random:seeded(4)})
  x('hide();crossing.paused=false');const more=n=>x(`for(let i=0;i<${n};i++){const o=generateItem({quality:1},i);o.uid='n'+pendingDrops.length;pendingDrops.push(o)}save()`)
  assert.equal(more(100),true);assert.equal(JSON.parse(store[KEY]).pendingDrops.length,3100);assert.match(x('journeyStatus()'),/автокопію/)
  assert.equal(more(100),true);const again=load({store,search:'?journey=1',random:seeded(5)});assert.deepEqual([again('pendingDrops.length'),again('new Set(pendingDrops.map(o=>o.uid)).size')],[3200,3200])
  // Nothing helps any more: the last good save stays, the player is told, and room brings the saving back.
  assert.equal(x('for(let i=0;i<9000;i++)pendingDrops.push({j:1,q:1,n:9,level:20});save()'),false);assert.match(x('journeyStatus()'),/вільне місце/);assert.equal(JSON.parse(store[KEY]).pendingDrops.length,3200)
  x('pendingDrops.length=3150');assert.equal(x('save()'),true);assert.equal(JSON.parse(store[KEY]).pendingDrops.length,3150)
  // When even the freed room is not enough the copy returns; a refusal of another kind never touches it.
  const small=JSON.stringify(hero()),tight=disk(small.length*2+400,{[KEY]:small,[COPY]:small}),y=load({store:tight,search:'?journey=1',random:seeded(4)});const copy=tight[COPY]
  assert.equal(y(`for(let i=0;i<9000;i++)pendingDrops.push({j:1,q:1,n:9,level:20});save()`),false);assert.equal(tight[COPY],copy);assert.ok(JSON.parse(tight[KEY]).pendingDrops.length<50)
  const plain={[KEY]:small,[COPY]:small};let locked=false;const denied=new Proxy(plain,{set(o,k,v){if(locked)throw Object.assign(Error('no'),{name:'SecurityError'});o[k]=v;return true}}),z=load({store:denied,search:'?journey=1',random:seeded(4)});const kept=plain[COPY];locked=true;assert.equal(z('s.gold++;save()'),false);assert.equal(plain[COPY],kept)
  // The generous loot of the review stays on.
  assert.equal(z('lootSettings.profile'),'development')
  console.log('audit fixes passed')
 })().catch(e=>{console.error(e);process.exitCode=1})
}
