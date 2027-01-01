// CORE-05.3 and 05.4. Run with node tests/workshop.cjs. The developer API and the wall between the copy and the real hero.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{load,seeded}=require('./runtime.js')
const LAB='?journey=1&lab=1',KEY='bur.hero.1',COPY='bur.lab.hero.1'
const hero=(o={})=>({a:[20,20,0,0,10,0],eq:[{j:0,q:4,set:1,n:20,level:20,protected:true,wear:30},null,null,null,null,null],bag:[{j:1,q:2,n:9,level:20,wear:12,wearCarry:3}],storage:[{j:3,q:1,n:4}],lv:20,xp:5,points:7,gold:500,k:9,deaths:0,boss:0,v:2,skills:{axe:4},quests:{book:2},pendingDrops:[{j:2,q:1,n:8,level:20}],...o})
const store=(h=hero())=>({[KEY]:JSON.stringify(h),'bur.copy.1':JSON.stringify(h),'bur.settings':'{"volume":10}'})
const open=(data,search=LAB,seed=3,now=1e12)=>load({store:data,search,dev:true,now,random:seeded(seed)})
const call=(g,code)=>JSON.parse(g('JSON.stringify(workshop.'+code+')'))
const good=(g,code)=>{const r=call(g,code);assert.ok(r.ok,code+' '+JSON.stringify(r));return r}
const real=data=>JSON.stringify([data[KEY],data['bur.copy.1'],data['bur.hero.2'],data.bur1,data['bur.settings']])

// 1. The real hero is only read: everything a tester may do, reloads and travel included, leaves his bytes alone.
{
 const data=store(),before=real(data);let g=open(data)
 assert.deepEqual([g('s.gold'),g('s.lv'),g('pendingDrops.length')],[500,20,1])
 g('hide();crossing.paused=false')
 for(const c of ["setLevel(60)","addGold(1e6)","setAttributes([50,50,10,10,10,10])","resetAttributes()","setSkills({axe:40,parry:9})","resetSkills()","makeItem({unique:'storm'},{to:'hero'})","giveSet(2,{to:'hero'})","repairAll()","setGod(true)","setLoot({amount:5,minQuality:3})","setProfile('release')","clearInventory({storage:true,gear:true,keepProtected:false})","addGold(77)"])good(g,c)
 g("for(const m of mobs.filter(m=>!m.dead).slice(0,6))hit(hero,m,1e9);save()");assert.equal(real(data),before);const gold=g('s.gold');assert.ok(gold>1000577)
 g=open(data,LAB,4,1e12+5e3);assert.deepEqual([g('s.lv'),g('s.gold'),g('s.workshop.god'),g('lootSettings.profile'),g('lootSettings.amount')],[60,gold,true,'release',5]);assert.equal(real(data),before)
 g("hide();crossing.paused=false;var d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y;passGate(2);hit(mobs[0],hero,1e9)");assert.equal(real(data),before)
 assert.equal(good(g,'leave()').command,'leave');assert.equal(g.env.left,"/");assert.equal(real(data),before)
 // The ordinary journey sees neither the items nor the settings.
 const n=load({store:data,search:'?journey=1',random:seeded(1)});assert.deepEqual([n('s.lv'),n('s.gold'),n('s.lab'),n('lootSettings.profile'),n("typeof workshop")],[20,500,undefined,'development','undefined'])
}
// 2. The copy cannot be passed off as a real hero: not in a slot, not as a backup. Discarding it leaves no key.
{
 const data=store(),g=open(data);good(g,"giveSet(3)")
 const moved={[KEY]:data[COPY]},n=load({store:moved,search:'?journey=1'});assert.equal(n('journeyFailed'),true);assert.equal(moved[KEY],data[COPY])
 assert.throws(()=>n(`parseBackup(JSON.stringify({format:'burevii-hero-1',hero:JSON.parse(localStorage['${KEY}'])}))`))
 good(g,'leave({discard:true})');g('save()');assert.deepEqual(Object.keys(data).filter(k=>k.startsWith('bur.lab')),[])
 const again=open(data);assert.equal(again('s.bag.length'),1);good(again,'addGold(5)');good(again,'resetCopy()');again('save()');assert.equal(data[COPY],undefined);assert.equal(open(data)('s.gold'),500)
}
// 3. Empty slot, recovery copy, legacy hero, unreadable copy.
{
 const empty={},g=open(empty);good(g,'setLevel(10)');assert.equal(empty[KEY],undefined);assert.equal(JSON.parse(empty[COPY]).lv,10)
 const only={'bur.copy.1':JSON.stringify(hero())};assert.equal(open(only)('s.lv'),20);assert.equal(only[KEY],undefined)
 const old={bur1:JSON.stringify({...hero(),v:1,skills:undefined,quests:undefined})},text=old.bur1,l=open(old,'?journey=legacy&lab=1');assert.equal(l('s.lab'),1);assert.equal(old.bur1,text);assert.equal(old['bur.hero.legacy'],undefined)
 const broken={...store(),[COPY]:'{'},b=open(broken);assert.equal(call(b,'addGold(1)').code,'blocked');assert.equal(broken[COPY],'{');good(b,'resetCopy()');assert.equal(open(broken)('s.gold'),500)
}
// 4. Commands do what they say.
{
 const data=store(),g=open(data);g('hide();crossing.paused=false')
 let r=good(g,'setLevel(40)');assert.deepEqual([r.state.hero.level,r.state.hero.points,r.state.hero.xp],[40,117-50,0]);assert.ok(g('mobs[0].lv')===5&&g('hero.hp===calc().hp'))
 r=good(g,'setLevel(5)');assert.deepEqual([r.state.hero.attributes,r.state.hero.points,r.tooHigh],[[0,0,0,0,0,0],12,[0]])
 good(g,'setLevel(40)');r=good(g,'setAttributes([100,20,0,0,0,0])');assert.deepEqual([r.state.hero.points,r.state.hero.overspent],[0,3]);r=good(g,'resetAttributes()');assert.equal(r.state.hero.points,117)
 good(g,'addGold(-1e9)');assert.equal(g('s.gold'),0)
 r=good(g,"makeItem({slot:0,quality:3,prefix:1},{seed:'x',count:3})");assert.equal(r.items.length,3);assert.deepEqual(call(open(store()),"makeItem({slot:0,quality:3,prefix:1,level:40},{seed:'x',count:3})").items,r.items)
 r=good(g,"giveSet(1,{seed:1,to:'hero',level:40})");assert.equal(g('pieces(s.eq,1)'),6);assert.ok(r.items.every(o=>o.title));assert.equal(g('s.bag.some(o=>o.protected)'),true)
 good(g,"makeItem({},{count:60})");assert.equal(g('s.bag.length'),36);const drops=g('pendingDrops.length')
 g('for(const o of s.eq)o.wear=50');assert.ok(good(g,'repairAll()').count>=6);assert.equal(g('[...s.eq,...s.bag,...s.storage].some(o=>o.wear||o.wearCarry)'),false);assert.equal(g('s.gold'),0)
 good(g,'clearInventory()');assert.deepEqual([g('s.bag.length'),g('pendingDrops.length'),g('s.storage.length')],[1,0,1]);assert.ok(drops>0)
 good(g,'setLoot({amount:4,minQuality:2})');g("hit(hero,mobs[0],1e9)");assert.ok(g('pendingDrops.length===4&&pendingDrops.every(o=>o.q>=2)'))
 good(g,'setLoot({amount:0})');g("hit(hero,mobs.find(m=>!m.dead),1e9)");assert.equal(g('pendingDrops.length'),4)
}
// 5. Immortality: damage and wear are real, death never comes, and it can be switched off.
{
 const g=open(store());g('hide();crossing.paused=false');good(g,'setGod(true)')
 g("for(let i=0;i<50;i++)hit(mobs[0],hero,1e6)");assert.deepEqual([g('hero.hp'),!!g('hero.dead'),g('s.deaths')],[1,false,0]);assert.ok(g('s.eq[0].wear')>30)
 good(g,'setGod(false)');g("hit(mobs[0],hero,1e6)");assert.ok(g('hero.dead>0'));assert.equal(call(g,'addGold(1)').code,'dead')
}
// 6. Refusals are explained and change nothing; a full storage takes the command back.
{
 const data=store(),g=open(data);g('hide()');const was=g('JSON.stringify([s,pendingDrops])')
 for(const [code,field,c] of [['range','level','setLevel(61)'],['range','level','setLevel("9")'],['range','gold','addGold(1.5)'],['range','attributes','setAttributes([1])'],['range',2,'setAttributes([0,0,-1,0,0,0])'],['unknown','skill','setSkills({magic:3})'],['unknown','skill','setSkills({toString:3})'],['range','axe','setSkills({axe:0})'],
  ['item','prefix','makeItem({slot:0,quality:2,prefix:0})'],['item','unique',"makeItem({unique:'x'})"],['item','magic',"makeItem({magic:1})"],['unknown','to',"makeItem({},{to:'sky'})"],['range','count',"makeItem({},{count:0})"],['range','set','giveSet(4)'],['range','god','setGod(1)'],['unknown','profile',"setProfile('gold')"],['unknown','profile',"setProfile('constructor')"],['range','amount','setLoot({amount:21})'],['range','amount','setLoot({amount:NaN})'],['empty',undefined,'setLoot({})']]){
  const r=call(g,c);assert.deepEqual([r.ok,r.code,r.field],[false,code,field],c);assert.ok(/[а-яіїє]/.test(r.message));assert.equal(g('JSON.stringify([s,pendingDrops])'),was,c)
 }
 let full=false;const locked=new Proxy(store(),{set(o,k,v){if(full)throw Error('QuotaExceededError');o[k]=v;return true}}),f=open(locked);full=true
 for(const c of ['setLevel(50)','giveSet(1,{to:"hero"})','clearInventory({storage:true,keepProtected:false})','setGod(true)','setLoot({amount:9})'])assert.equal(call(f,c).code,'storage')
 full=false;assert.deepEqual([f('s.lv'),f('s.bag.length'),f('pendingDrops.length'),f('s.storage.length'),f('s.eq[0].set'),f('lootSettings.amount'),f('s.workshop.god')],[20,1,1,1,1,1,false])
}
// 7. The catalogue is complete and honest: every combination it offers can be made.
{
 const g=open(store()),c=call(g,'catalog()');assert.deepEqual([c.slots.length,c.qualities.length,c.sets.length,c.profiles.map(p=>p.id)],[6,6,4,['development','release','proposal']])
 for(const q of c.qualities)for(const slot of c.slots)for(const p of q.prefix?c.prefixes.filter(p=>p.slots.includes(slot.id)):[null])for(const x of q.suffix?c.suffixes.filter(p=>p.slots.includes(slot.id)&&(!p.qualities||p.qualities.includes(q.id))):[null])
  g(`generateItem(${JSON.stringify({slot:slot.id,quality:q.id,prefix:p&&p.id,suffix:x&&x.id})},1)`)
 for(const u of c.uniques)assert.equal(g(`title(generateItem({unique:'${u.id}'},1))`),u.name)
 g('var echo=0;var stop=workshop.onChange(r=>{echo+=r.state.hero.gold});workshop.addGold(1);stop();workshop.addGold(1)');assert.equal(g('echo'),501)
}
// Even when the file is there, an ordinary journey and the sandbox get no commands.
for(const search of ['?journey=1','?art=light&world=west&ux=hud&view=free','?journey=1&lab=0'])assert.equal(open(store(),search)('typeof workshop'),'undefined')
{
 const vm=require('node:vm'),read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8')
 const start=search=>{const got=[],tag=(file,dev)=>({remove(){},dataset:dev?{dev:''}:{},getAttribute:()=>file});vm.runInNewContext(['save-format.js','storage.js','launch.js'].map(read).join('\n'),{location:{search,hash:''},URLSearchParams,localStorage:{},window:{},
  document:{getElementById:()=>({content:{querySelectorAll:()=>[tag('game.js'),tag('workshop.js',true)]}}),createElement:()=>({}),body:{append(n){if(n.src)got.push(n.src.split('?')[0])}}}});return got}
 assert.deepEqual(start('?journey=1'),['game.js']);assert.deepEqual(start('?journey=1&lab=1'),['game.js','workshop.js'])
}
// 8. The page adds the tools only for a copy, and a release build has none.
{
 const root=path.join(__dirname,'..'),out=fs.mkdtempSync('/tmp/burevii-release-')
 execFileSync(process.execPath,[path.join(root,'tools/release/build.cjs'),out]);const html=fs.readFileSync(path.join(out,'index.html'),'utf8'),names=fs.readdirSync(out)
 assert.ok(!/data-dev|workshop/.test(html)&&!names.includes('workshop.js')&&names.includes('loot.js')&&names.includes('scene.js'));assert.ok(!names.some(f=>/\.js$/.test(f)&&/globalThis\.workshop\s*=/.test(fs.readFileSync(path.join(out,f),'utf8'))))
 assert.ok(/lootDefault='development'/.test(fs.readFileSync(path.join(out,'loot.js'),'utf8')))
 fs.rmSync(out,{recursive:true})
}
console.log('workshop passed')
