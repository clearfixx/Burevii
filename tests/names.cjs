// CORE-15B. Saves speak in names. The tables may be moved and grown: every thing of every hero stays what it was.
const assert=require('node:assert/strict'),{load,seeded,heroIn}=require('./runtime.js'),KEY='bur.hero.1',BEFORE='bur.before.1'
const v138=require('./fixtures/save-v138.json'),v3=require('./fixtures/store-v3.json'),old=require('./fixtures/old-saves.json')
const open=(store,patch=x=>x,seed=4)=>load({store,search:'?journey=1',random:seeded(seed),now:1.8e12+5000,patch})
// Another order, and new rows in front, in the middle and at the end.
const MOVED=t=>{const at='nameTables()\nlet refunded';assert.equal(t.split(at).length,2);return t.replace(at,`prefix.reverse();prefix.splice(2,0,affixRow('stormy','Бурян','atk',4,[0,4]));suffix.push(suffix.shift());suffix.unshift(affixRow('dawn','світанку','crit',20,[0,1,2,3,4,5]))
 collections.splice(1,3,collections[3],{id:'ember',look:1,name:'Жар',names:Array(7).fill('Жарина'),perks:[['hpPct',1,'+1%'],['atkPct',1,'+1%'],['haste',1,'+1']]},collections[1],collections[2])\n`+at)}
// Everything a player can see or sell of a thing, and what it does when worn.
const LOOK="JSON.stringify([...s.eq,...s.bag,...s.storage||[],...pendingDrops].map(o=>o&&[title(o),o.q,o.n,leechOf(o),itemFaults(o),o.level,o&&resale(o),o.q===4&&o.set?collectionArt(o,30,o.j):'',calc([...s.eq.slice(0,o.j),o,...s.eq.slice(o.j+1)]).hp,calc([...s.eq.slice(0,o.j),o,...s.eq.slice(o.j+1)]).atk]))"
// ---- 1. The names themselves. Whoever renames a row in a hurry is stopped here: add, or write the old name into `renamed`.
{
 const g=open({}),j=c=>JSON.parse(g(`JSON.stringify(${c})`)),before=j('order3');for(const [kind,list] of [['set','collections'],['pre','prefix'],['post','suffix']]){
  const ids=j(list+'.map(x=>x.id)');assert.deepEqual(load({store:{},search:''})(`JSON.stringify(catalogue.${kind})`),JSON.stringify(ids),'the title screen knows the same names');assert.equal(new Set(ids).size,ids.length);assert(ids.every(x=>/^[a-z]{2,24}$/.test(x)))
  for(const id of before[kind])assert(ids.includes(j(`renamed.${kind}`)[id]??id),kind+' '+id+' has been saved and may not vanish')}
 assert.deepEqual(before,{set:['watch','andilar','icefang','blackwing'],pre:['steel','frost','nimble','tempered','swift'],post:['falcon','surge','silence','fury','blood','shadow']},'this order is history and never changes')
 // These are numbers in saves for ever, because the whole game counts by them: new ones only at the end.
 assert.deepEqual([j('slots.length'),j('attr.length'),j('tiers.length'),j('worlds.map(w=>w.id)')],[7,6,6,[0,1,2]]);assert.equal(g('collections[0].id'),'watch','the set without pictures stands first')
}
// ---- 2. Old heroes in a game with moved tables: the same things, letter for letter. And back again.
const stores=[...old.map(o=>({[o.key==='bur1'?KEY:o.key]:JSON.stringify({...o.save,v:2,skills:o.save.skills||{}})})),{[KEY]:JSON.stringify(v138)},v3]
for(const first of stores){
 const a={...first},b={...first},x=open(a),y=open(b,MOVED);assert.deepEqual([x('journeyFailed'),y('journeyFailed')],[false,false]);const look=x(LOOK);assert.equal(y(LOOK),look,'moved tables');assert(!/undefined|NaN/.test(look))
 assert.deepEqual([JSON.parse(a[KEY]).v,JSON.parse(b[KEY]).v],[4,4]);assert.equal(JSON.stringify(JSON.parse(a[KEY]).eq),JSON.stringify(JSON.parse(b[KEY]).eq),'the records do not know about rows')
 assert.equal(open({...a},MOVED,9)(LOOK),look,'saved here, opened there');assert.equal(open({...b},t=>t,9)(LOOK),look,'saved there, opened here')
}
// The queue of a format 3 record moves over whole, and the record kept aside keeps its parts.
{const store={...v3},was=heroIn(store),g=open(store);g('s.gold++;save()');g('s.gold++;save();pendingDrops.length=0;save();s.gold++;save()');const kept=JSON.parse(g("JSON.stringify(heroStorage().readBefore('1'))"));assert.equal(JSON.stringify(kept.pendingDrops),JSON.stringify(was.pendingDrops));assert.equal(store[BEFORE],v3[KEY])
 const q=open({...v3});assert.equal(q('pendingDrops.length'),was.pendingDrops.length);assert(was.pendingDrops.length>200)}
// ---- 3. Files. Old games read them as long as they know everything in them.
{
 const store={...v3},g=open(store),file=JSON.parse(g("heroFile(heroStorage().read('1').hero)"));assert.equal(file.hero.v,2);assert(file.hero.pendingDrops.some(o=>o.set===3)&&file.hero.pendingDrops.every(o=>typeof o.pre!=='string'))
 const z=open({},MOVED);z.env.text=JSON.stringify(file);z("heroStorage().create('2',parseBackup(text))");const there={};there[KEY]=z.store['bur.hero.2'];for(const [k,t] of Object.entries(z.store))if(k.startsWith('bur.part.2.'))there[k.replace('.2.','.1.')]=t;assert.equal(open(there)(LOOK),open({...v3})(LOOK))
 // With a thing that older games have never heard of, the file says so, and they refuse it as a newer one.
 const n=open({[KEY]:JSON.stringify(v138)},MOVED);n("s.bag[0]=generateItem({slot:0,quality:4,set:collections.findIndex(c=>c.id==='ember'),level:20,prefix:rowOf('pre','stormy')});save()");const text=n("heroFile(heroStorage().read('1').hero)");assert.equal(JSON.parse(text).hero.v,4);assert.equal(JSON.parse(text).hero.bag[0].set,'ember');n.env.text=text;assert.equal(n('parseBackup(text).bag[0].set===collections.findIndex(c=>c.id==="ember")'),true)
 g.env.text=text;assert.equal(g('(()=>{try{parseBackup(text)}catch(e){return e.newer}})()'),true)
 const kept={...n.store},o=open(n.store);assert.deepEqual([o('journeyFailed'),o('journeyState'),o('save()')],[true,'newer',false]);assert.deepEqual(n.store,kept,'a hero with an unknown thing is not touched')
}
// ---- 4. A row that was given up, and numbers where names must be.
{
 const gone=t=>t.replace('const renamed={set:{},',"const renamed={set:{blackwing:'icefang'},").replace(/,\n \{id:'blackwing'[\s\S]*?\}\n\]/,'\n]'),store={...v3};open(store);const g=open(store,gone);assert.deepEqual([g('collections.length'),g('journeyFailed')],[3,false]);assert.equal(g("pendingDrops.filter(o=>o.set===2).length"),open({...v3})("pendingDrops.filter(o=>o.set>1).length"))
 const a=open({});a.env.text=JSON.stringify({format:'burevii-hero-1',hero:{...v138,v:4}});assert.throws(()=>a('parseBackup(text)'),'numbers in a record of names');for(const bad of [{set:9,q:4},{pre:-1},{post:77},{pre:'__x'},{pre:''}]){a.env.text=JSON.stringify({format:'burevii-hero-1',hero:{...v138,bag:[{j:0,q:3,n:9,level:5,...bad}]}});assert.throws(()=>a('parseBackup(text)'),JSON.stringify(bad))}
}
// ---- 5. The fallen stay the fallen when a new enemy comes into the middle of the list.
{
 const store={[KEY]:JSON.stringify({...v138,down:{}})},g=open(store);g("hide();crossing.paused=false;for(const i of [0,30,77]){mobs[i].delay=900;hit(hero,mobs[i],1e9)}hide();save()");const names=g("mobs.filter(u=>u.dead&&!u.bell&&!u.silver).map(downKey).sort().join()");assert(names.split(',').length>=3)
 const grown=t=>t.replace('if(journeyKey){restoreHunts();',"mobs.splice(20,0,{...mobs[19],x:-1500,y:-300,home:[-1500,-300]});if(journeyKey){restoreHunts();"),h=open(store,grown);assert.equal(h("mobs.filter(u=>u.dead&&!u.bell&&!u.silver).map(downKey).sort().join()"),names)
 // A record from before the names still counts by numbers.
 const was={[KEY]:JSON.stringify({...v138,down:{'0:30':1.8e12+4e5}})};assert.equal(open(was)('mobs[30].dead>0'),true);assert.equal(g('new Set(mobs.map(downKey)).size===mobs.length'),true)
}
console.log('names passed')
