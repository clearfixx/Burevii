// CORE-11F. Belts, flasks, life steal and patience in every save slot: old and new heroes, copies, export and import, tabs, damage, deletion.
const {load,seeded,heroIn}=require('./runtime.js'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),old=require('./fixtures/old-saves.json')
// The slots come from the game itself: three before PR #135, six with it.
const range=fs.readFileSync(path.join(__dirname,'../dist/crossing.js'),'utf8').match(/\^\(\?:\[1-?2?-?(\d)\]\|legacy\)/)||['','3'],SLOTS=[...Array(+range[1]).keys()].map(i=>String(i+1)).concat('legacy')
const six=(o={})=>({a:[20,20,0,0,17,0],eq:[{j:0,q:3,n:17,level:20,pre:4,post:4,plus:2,protected:true},null,{j:2,q:2,n:15,level:20,pre:3,post:4},null,null,null],bag:[{j:4,q:4,set:1,n:18,level:20,pre:4,post:4}],storage:[{j:1,q:5,n:19,level:20}],lv:20,xp:5,points:3,gold:123,k:40,deaths:2,boss:1,v:2,skills:{axe:4},found:[1,3],quests:{book:4},...o})
const open=(store,slot,{now=1.8e12,seed=2}={})=>{const g=load({store,search:'?journey='+slot,random:seeded(seed),now});g.json=c=>JSON.parse(g('JSON.stringify('+c+')'));if(!g('journeyFailed'))g('hide();crossing.paused=false');return g}
const key=slot=>'bur.hero.'+slot,copy=slot=>'bur.copy.'+slot,read=(store,slot)=>heroIn(store,slot)
const books=h=>[h.lv,h.xp,h.points,h.gold,h.k,h.deaths,h.a,h.skills,h.found,h.quests?.book]
assert(SLOTS.length>=4)
for(const slot of SLOTS){
 // An old hero of six things in this slot; for the inheritance slot both ways: its own save and the very first format.
 for(const store of slot==='legacy'?[{[key(slot)]:JSON.stringify(six())},{bur1:JSON.stringify(six())}]:[{[key(slot)]:JSON.stringify(six())}]){
  const first=JSON.stringify(store.bur1),g=open(store,slot),h=read(store,slot);assert.deepEqual(books(h),books(six()));assert.deepEqual([h.eq.length,h.eq[6].belt,h.potions.length,h.potions.filter(Boolean).length],[7,'worn',4,4])
  assert.deepEqual([h.eq[0].post,h.eq[2].post,h.bag[0].post,h.bag[0].leech>=5&&h.bag[0].leech<=10,h.eq[0].plus,h.eq[0].protected],[3,1,4,true,2,true]);assert.equal(store[copy(slot)],store[key(slot)]);assert.equal(JSON.stringify(store.bur1),first)
  // Drink, buy, win, change places, die, reload: after each step the save is exactly the hero, and nothing is given twice.
  let now=1.8e12,t=g;const same=()=>{const a=t.json('[s.gold,s.potions,s.fortune??null,s.eq,s.bag,pendingDrops]');now+=6e4;t=open(store,slot,{now,seed:now%97});assert.deepEqual(t.json('[s.gold,s.potions,s.fortune??null,s.eq,s.bag,pendingDrops]'),a)}
  t('hero.hp=9;usePotion()');same();assert.equal(t('flasksIn()'),3);t('hero.x=0;hero.y=120;buyPotion("minor")');same();assert.deepEqual([t('flasksIn()'),t('s.gold')],[4,115])
  t('for(const u of mobs.filter(u=>!u.dead&&!u.pack).slice(0,6)){toil=70;hit(hero,u,1e7)}');same();assert(t('pendingDrops.length')>=6);t("{const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+40;passGate(2);hide()}hero.hp=5;s.potionWait=0;usePotion();comeOut();save()");same();assert.equal(t('flasksIn()'),t('s.potions.filter(Boolean).length'))
  const flasks=t('flasksIn()');t('hit(mobs[0],hero,1e7);for(let i=0;i<120;i++)tick(1/30);save()');same();assert.equal(t('flasksIn()'),flasks,'death takes no flasks');assert.equal(t('s.eq.length'),7)
  // The recovery copy opens when the save is gone; the damaged save is not overwritten and brings no second gift.
  const whole=store[key(slot)];delete store[key(slot)];const bur1=store.bur1;delete store.bur1;const r=open(store,slot,{now});assert.equal(r('journeyFailed'),false);assert.deepEqual(r.json('s.potions'),JSON.parse(whole).potions);if(bur1)store.bur1=bur1
  store[key(slot)]=whole.slice(0,-7);const text=store[key(slot)],b=open(store,slot);assert.equal(b('journeyFailed'),false,'the older generation opens');assert.deepEqual(JSON.parse(store['bur.broken.'+slot])[0],text,'the damaged bytes are put aside');assert.deepEqual(b.json('s.potions'),JSON.parse(whole).potions);delete store['bur.broken.'+slot];store[key(slot)]=text;store[copy(slot)]='{';const c=open(store,slot);assert.equal(c('journeyFailed'),true);assert.equal(c('save()'),false);assert.equal(store[key(slot)],text,'nothing whole: nothing is written');store[copy(slot)]=store[key(slot)]=whole
  // Deleted as PR #135 does it: every trace is under these keys, so the next hero here is new and has one gift.
  load({store,search:''})('heroStorage()').remove(slot);assert.deepEqual(Object.keys(store),[]);if(slot!=='legacy'){const n=open(store,slot);assert.deepEqual([n('s.lv'),n('flasksIn()'),n('s.gold'),n('s.bag.length'),n('s.fortune??null')],[1,4,0,0,null])}
 }
}
// Slots do not touch each other.
{
 const store={};for(const slot of SLOTS.slice(0,-1))open(store,slot)(`s.gold=${slot}0;s.potions[${slot}%4]=null;save()`);for(const slot of SLOTS.slice(0,-1)){const h=read(store,slot);assert.deepEqual([h.gold,h.potions.indexOf(null)],[+(slot+'0'),slot%4])}
}
// Export and import between slots, of a new hero and of heroes written by past versions.
{
 const store={},g=open(store,'1');g("s.lv=30;s.k=9;s.eq[6]=makeBelt('warlord',30);fitCells();addPotions('superior',9);s.fortune=[1,20000,49999];s.potionWait=3;save()");const pack=h=>JSON.stringify({format:'burevii-hero-1',hero:h})
 g('heroStorage().create("3",parseBackup('+JSON.stringify(pack(read(store,'1')))+'))');const h=open(store,'3');assert.deepEqual(h.json('[s.eq[6],s.potions,s.fortune,s.potionWait]'),g.json('[s.eq[6],s.potions,s.fortune,s.potionWait]'))
 for(const {save} of old.filter(o=>o.save.v===2)){const s2={};load({store:s2})('heroStorage().create("2",parseBackup('+JSON.stringify(pack(save))+'))');const a=open(s2,'2');assert.equal(a('flasksIn()'),4);a('hero.hp=1;usePotion()');assert.equal(open(s2,'2')('flasksIn()'),3)}
}
// Two tabs: the flask drunk in the old one and the gold spent there are not written over the newer tab.
{
 const store={[key('1')]:JSON.stringify(six())},a=open(store,'1'),b=open(store,'1',{now:1.8e12+6e4}),kept=store[key('1')];a('hero.hp=5;usePotion();hero.x=0;hero.y=120');assert.equal(a('fillBelt("minor").reason'),'storage');assert.equal(a('s.gold'),123);assert.equal(store[key('1')],kept);b('hero.hp=5;usePotion()');assert.equal(read(store,'1').potions.filter(Boolean).length,3)
}
console.log('Survival saves passed · slots '+SLOTS.join(' '))
