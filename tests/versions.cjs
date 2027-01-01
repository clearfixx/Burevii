// CORE-14C. Numbers of the format: every older hero comes over step by step with his old record kept, a newer one is never touched.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{load,seeded,heroIn}=require('./runtime.js')
const dist=__dirname+'/../dist/',read=f=>fs.readFileSync(dist+f,'utf8'),KEY='bur.hero.1',COPY='bur.copy.1',BEFORE='bur.before.1'
const hero=(o={})=>({a:[20,20,0,0,10,0],eq:Array(6).fill(null),bag:[],storage:[],lv:20,xp:0,points:7,gold:500,k:9,deaths:0,boss:0,v:2,skills:{},quests:{book:2},...o})
const open=(store,o={})=>load({store,search:'?journey=1',random:seeded(3),now:1.8e12,...o}),things=h=>[...h.eq,...h.bag,...h.storage||[],...h.pendingDrops||[]].filter(Boolean)
// ---- 1. The chain has no gaps, and every step sees only the format right before it.
{
 const g=open({});for(let v=2;v<g('heroFormat');v++)assert.equal(g(`typeof heroSteps[${v}]`),'function','no step from '+v);assert.equal(g('modernHero({v:2}).v'),g('heroFormat'))
 const later=load({store:{[KEY]:JSON.stringify(hero())},search:'?journey=1',random:seeded(3),patch:t=>t.replace('const heroFormat=4,heroSteps={',"const walked=[],heroFormat=6,heroSteps={4(h){walked.push(h.v);h.v=5},5(h){walked.push(h.v);h.v=6;h.note='new'},")})
 assert.deepEqual([later('walked.join()').slice(0,3),later('s.v'),later('s.note'),later('journeyFailed')],['4,5',6,'new',false])
}
// ---- 2. Heroes written by past versions of the game: their record is put aside byte for byte, nothing is lost, and this happens once.
const old=require('./fixtures/old-saves.json').filter(o=>o.save.v===2).map(o=>o.save),v138=require('./fixtures/save-v138.json')
for(const save of [...old,v138,hero({pendingDrops:Array.from({length:450},(_,i)=>({j:i%6,q:1,n:9,level:20,uid:i}))})]){
 const text=JSON.stringify(save),store={[KEY]:text,[COPY]:text},g=open(store);assert.equal(g('journeyFailed'),false);assert.equal(store[BEFORE],text);assert.equal(JSON.parse(store[KEY]).v,4)
 const now=heroIn(store);assert.equal(things(now).length,things(save).length+(save.eq.length<7));for(const k of ['lv','gold','k','xp','points','deaths'])assert.equal(now[k],save[k],k)
 g("hide();crossing.paused=false;s.gold+=5;save();s.gold+=5;save()");open(store)('s.gold+=1;save()');assert.equal(store[BEFORE],text,'the first record of all stays');assert.equal(heroIn(store).gold,save.gold+11)
}
{const save=heroIn({[KEY]:JSON.stringify(v138)});assert(save.hunts?.silver&&save.stats&&save.eq[6]&&save.potions.length===12,'the fixture is a rich one')}
// The very first format is its own backup.
{const first=JSON.stringify({...hero(),v:undefined,skills:undefined}),store={bur1:first},g=load({store,search:'?journey=legacy',random:seeded(1)});assert.equal(g('s.v'),4);assert.equal(store.bur1,first);assert.equal(store['bur.before.legacy'],undefined)}
// ---- 3. A newer record: refused everywhere, and not a byte changes. Not even when an older copy could be opened.
const newer=JSON.stringify(hero({v:5,lv:77,classes:['?']}))
for(const store of [{[KEY]:newer},{[KEY]:newer,[COPY]:JSON.stringify(hero())},{[KEY]:'{',[COPY]:newer}]){
 const was={...store},g=open(store);assert.deepEqual([g('journeyFailed'),g('journeyState'),g('save()')],[true,'newer',false]);assert.match(g('journeyStatus()'),/новішою версією/);g('hide();crossing.paused=false;hit(hero,mobs.find(m=>!m.dead),1e9);s.gold+=9;hide()');assert.deepEqual(store,was)
}
// ---- 4. Files. What this game writes, the games before it can read; what they wrote comes in; a record taken from a slot by hand does not.
{
 const g=open({[KEY]:JSON.stringify(v138)}),file=g("heroFile(heroStorage().read('1').hero)"),h=JSON.parse(file).hero;assert.deepEqual([h.v,h.gen,h.parts,h.seal],[2,undefined,undefined,undefined])
 for(const text of [file,...[...old,v138].map(hero=>JSON.stringify({format:'burevii-hero-1',hero}))]){const store={},x=load({store});x.env.text=text;x("heroStorage().create('4',parseBackup(text))");assert.equal(things(heroIn(store,'4')).length,things(JSON.parse(text).hero).length);assert.equal(JSON.parse(store['bur.hero.4']).v,4)}
 g.env.text=JSON.stringify({format:'burevii-hero-1',hero:JSON.parse(newer)});assert.equal(g("(()=>{try{parseBackup(text)}catch(e){return e.newer}})()"),true)
 const long={[KEY]:JSON.stringify(hero({pendingDrops:Array(300).fill({j:1,q:1,n:9})}))};open(long);g.env.text=JSON.stringify({format:'burevii-hero-1',hero:JSON.parse(long[KEY])});assert.throws(()=>g('parseBackup(text)'),'a queue left behind must not pass in silence')
}
// ---- 5. The title screen.
function title(data,hash='#heroes',search='',files){
 const got=[],main={querySelector:k=>k==='.backups'&&files?files:k==='.backups'?null:{},querySelectorAll:()=>[]},body={append(n){if(n.src)got.push(n.src)},innerHTML:''}
 vm.runInNewContext(['save-format.js','storage.js','launch.js'].map(read).join('\n'),{location:{search,hash,reload(){}},window:{addEventListener(){}},URLSearchParams,localStorage:data,Blob,document:{body,head:{append(){}},createElement:t=>t==='main'?main:{},getElementById:()=>({content:{querySelectorAll:()=>[{remove(){},getAttribute:()=>'game.js'}]}})}})
 return {html:main.innerHTML,body:body.innerHTML,got}
}
{
 const data={[KEY]:newer,'bur.hero.2':JSON.stringify(hero())};assert.match(title(data).html,/Потрібна новіша гра/);assert.doesNotMatch(title(data).html,/href="\?journey=1"/);assert.match(title(data,'').html,/journey=2/)
 const t=title(data,'','?journey=1');assert.deepEqual(t.got,[]);assert.match(t.body,/новішою версією гри/)
 const store={[KEY]:JSON.stringify(v138)};open(store);assert.match(title(store).html,/data-copy="before.1"/);assert.match(title(store).html,/До оновлення збережень/)
 // From the list to a free place: the hero as he was before the update.
 const note={},confirm={},panel={},slot={},back={dataset:{copy:'before.1'}},box={querySelector:k=>({'#restorePanel':panel,'#restoreSlot':slot,'#cancelHero':{},'[role=status]':note,'#confirmHero':confirm,'#restoreHero':{}})[k],querySelectorAll:q=>q==='[data-copy]'?[back]:[]}
 open(store)('s.gold=1;save()');title(store,'#heroes','',box);back.onclick();assert.equal(confirm.hidden,false,note.textContent);slot.value='5';confirm.onclick();assert.equal(heroIn(store,'5').gold,v138.gold)
}
console.log('versions passed')
