// CORE-11B. The seventh slot, the flasks in it, healing, and the one-time gift to every hero.
const {load,seeded}=require('./runtime.js'),assert=require('node:assert/strict'),old=require('./fixtures/old-saves.json')
const KEY='bur.hero.1',COPY='bur.copy.1',six=(o={})=>({a:[20,20,0,0,17,0],eq:Array(6).fill(null),bag:[],storage:[],lv:20,xp:0,points:0,gold:50,k:40,deaths:0,boss:0,v:2,skills:{},found:[],quests:{},...o})
const open=(store={},{slot='1',now=1.8e12,seed=3}={})=>{const g=load({store,search:'?journey='+slot,random:seeded(seed),now});g.json=c=>JSON.parse(g('JSON.stringify('+c+')'));if(!g('journeyFailed'))g("hide();crossing.paused=false;var quiet=()=>{for(const u of mobs)u.dead=1e6;hero.x=0;hero.y=100},wait=t=>{for(let i=0;i<Math.round(t*60);i++)tick(1/60)};quiet()");return g}
const saved=store=>JSON.parse(store[KEY]),near=(a,b,e=1e-6,m='')=>assert(Math.abs(a-b)<=e,m+' '+a+' ≠ '+b)
const four=Array(4).fill('minor'),worn={j:6,q:0,n:4,level:1,belt:'worn'}
// ---- 1. A new hero, an old one, a legacy one: a belt and four flasks, once. Everything else stays as it was.
{
 const store={},g=open(store);assert.deepEqual([g.json('s.eq[6]'),g.json('s.potions'),g('s.potion')],[worn,four,'minor']);assert.deepEqual(saved(store).potions,four)
 g('s.potions=[null,null,null,null];save()');assert.deepEqual(open(store).json('s.potions'),[null,null,null,null],'an emptied belt stays empty')
 g('take(6)');assert.equal(g('s.eq[6]'),null);for(let i=0;i<3;i++){const h=open(store);assert.deepEqual([h('s.eq.length'),h('s.eq[6]'),h.json('s.potions'),h('s.bag.filter(o=>o.belt).length')],[7,null,[],1],'no second gift')}
}
for(const {from,key,save} of [...old,{from:'plain',key:KEY,save:six({bag:[{j:1,q:2,n:7}]})}]){
 const store={[key]:JSON.stringify(save)},slot=key==='bur1'?'legacy':'1',g=open(store,{slot});assert.deepEqual(g.json('s.eq[6]'),worn,from);assert.deepEqual(g.json('s.eq.slice(0,6)').map(o=>o&&[o.j,o.q,o.n]),save.eq.map(o=>o&&[o.j,o.q,o.n]))
 g('s.potions[0]=null;save()');for(let i=0;i<3;i++)assert.equal(open(store,{slot}).json('s.potions').filter(Boolean).length,3,from)
}
// ---- 2. Two fifths at once, the rest within three seconds, five seconds between flasks; never over the top.
{
 const g=open();g("var seen=[];for(const t of survival.events)survival.on(t,e=>seen.push(e));var still=heroStats;heroStats=(...a)=>{const v=still(...a);v.regen=0;return v}")
 g('hero.hp=20');assert.deepEqual(g.json('usePotion()'),{ok:true,potion:'minor',cell:0,healed:14});near(g('hero.hp'),34);assert.equal(g('potionCount("minor")'),3)
 g('wait(1.5)');near(g('hero.hp'),44.5,.3);assert.equal(g('usePotion().reason'),'cooldown');near(g('getPotionCooldown().left'),3.5,.03);g('wait(1.6)');near(g('hero.hp'),55,1e-6)
 g('wait(5)');near(g('hero.hp'),55,1e-6);assert.equal(g('getPotionCooldown().ready'),true)
 const sum=g('seen.filter(e=>e.type==="potionHeal").reduce((n,e)=>n+e.amount,0)');near(sum,35,1e-6);assert.deepEqual([...new Set(g.json('seen.map(e=>e.type)'))],['potionUsed','potionHeal'])
 g('hero.hp=calc().hp-10');near(g('usePotion().healed'),10,1e-9,'not a point over the top');assert.equal(g('hero.hp'),g('calc().hp'));g('wait(4)');assert.equal(g('hero.hp'),g('calc().hp'));g('wait(2)');assert.equal(g('usePotion().reason'),'healthy');assert.equal(g('potionCount("minor")'),2,'a healthy hero spends nothing')
 // The blow in progress and the queued technique are not touched.
 g('hero.hp=30;hero.wind=.2;hero.cd=.3;fury.value=60;fury.queued="cleave"');assert.equal(g('usePotion().ok'),true);assert.deepEqual(g.json('[hero.wind,hero.cd,fury.queued,fury.value]'),[.2,.3,'cleave',60])
}
// ---- 3. Reasons, in the order a player meets them.
{
 const g=open();g('hero.hp=10');const why=t=>g(`canUsePotion(${t?`'${t}'`:''}).reason`)
 assert.equal(why('none'),'unknown');assert.equal(why('toString'),'unknown');assert.equal(why('major'),'empty');g('s.potions[0]="major"');assert.equal(why('major'),'level');assert.equal(g('usePotion("major").ok'),false);assert.equal(g('s.potions[0]'),'major')
 g('hit(mobs[1],hero,1e6)');assert.equal(why('minor'),'dead');assert.equal(g('usePotion().ok'),false);g('wait(4)');assert.equal(g('!hero.dead'),true)
 g('s.potions=[null,null,null,null];hero.hp=5');assert.equal(why('minor'),'empty');g('take(6)');assert.equal(why('minor'),'noBelt')
 assert.throws(()=>g('survival.on("none",()=>{})'));g('survival.on("beltChanged",()=>{throw Error("bad effect")});act(s.bag.findIndex(o=>o.belt),0)');assert.equal(g('s.eq[6].belt'),'worn','a broken listener spoils nothing')
}
// Death stops the healing and the flask is not poured into the risen hero.
{
 const g=open();g('hero.hp=20;usePotion();hit(mobs[1],hero,1e6);wait(1)');assert.equal(g('hero.hp'),0);assert.equal(g('getBeltState().healing'),null)
}
// ---- 4. A reload neither returns the flask nor skips the cooldown.
{
 const store={},g=open(store);g('hero.hp=20;usePotion()');let h=open(store);assert.equal(h('potionCount("minor")'),3);assert.equal(h('s.potionWait'),5);h('wait(2);save()');h=open(store);near(h('s.potionWait'),3,.05)
 h('hero.hp=20');assert.equal(h('usePotion().reason'),'cooldown')
}
// ---- 5. Other belts. Every flask is there after every change; a change that would lose one is refused.
{
 const store={[KEY]:JSON.stringify(six({lv:30,bag:[...['hunter','warrior','warlord'].map((belt,i)=>({j:6,q:i,n:[8,12,16][i],level:[10,20,30][i],belt}))]}))},g=open(store),wear=belt=>g(`act(s.bag.findIndex(o=>o.belt==='${belt}'),0)`),count=()=>g('flasksIn()')
 wear('warlord');assert.deepEqual([g('s.potions.length'),count(),g('s.bag.length')],[16,4,3]);assert.equal(g('addPotions("regular",20)'),12);assert.equal(g('addPotions("minor")'),0);assert.equal(count(),16)
 wear('hunter');assert.equal(g('s.eq[6].belt'),'warlord');assert.equal(g('msg'),g('survivalReasons.beltSmall'));g('take(6)');assert.equal(g('s.eq[6].belt'),'warlord');assert.equal(g('msg'),g('survivalReasons.beltNotEmpty'));assert.equal(count(),16)
 assert.deepEqual(g.json('discardPotion(15)'),{ok:true,potion:'regular',cell:15});assert.deepEqual([g('discardPotion(15).reason'),g('discardPotion(16).reason'),g('discardPotion(-1).reason'),g('discardPotion("1").reason')],['empty','cell','cell','cell'])
 for(let i=0;i<7;i++)g(`discardPotion(${i})`);assert.equal(count(),8);wear('hunter');assert.deepEqual([g('s.eq[6].belt'),g('s.potions.length'),count()],['hunter',8,8],'closed up, not cut off')
 const h=open(store);assert.deepEqual(h.json('s.potions'),g.json('s.potions'));assert.equal(h('[...s.eq,...s.bag].filter(o=>o?.belt).length'),4)
 // A belt out of the queue of drops and one above his level.
 g("pendingDrops.push(makeBelt('warlord',31));loot=pendingDrops[0];act(-1,0)");assert.equal(g('s.eq[6].belt'),'hunter');assert.equal(g('pendingDrops.length'),1)
}
// Selling, protecting, storing, repairing and throwing out work as for any thing; forging does not.
{
 const g=open({[KEY]:JSON.stringify(six({bag:[{j:6,q:2,n:8,level:12,belt:'hunter'}]}))})
 assert(g('resale(s.bag[0])')>0);assert.equal(g('forgeCap(s.eq[6])'),0);assert.equal(g('quote("forge",s.eq[6]).reason'),'Досягнуто межі');assert.equal(g('title(s.bag[0])'),'Мисливський пояс')
 g('toggleProtection(0,false)');g('modal=true;s.bag[0].protected=true');assert.equal(g('quote("sell",s.bag[0]).reason'),'Під захистом');g('act(0,3)');assert.equal(g('s.bag.length'),1)
 g('for(let i=0;i<200;i++)wearGear(20)');assert.equal(g('s.eq[6].wear'),undefined,'belts do not wear out');assert.equal(g('repairCost({...s.eq[6],wear:50})'),0);assert.equal(g('damagedGear().length'),0)
 g("s.eq[0]={j:0,q:2,n:9,level:9};s.eq[6].wear=40");g('for(let i=0;i<9;i++)wearGear(20)');assert(g('s.eq[0].wear')>0,'the rest still does');assert.equal(g('damagedGear().length'),1);assert.equal(g('renewItem(s.eq[6])'),true);assert.equal(g("'wear' in s.eq[6]"),false);assert.equal(g('renewItem(s.eq[6])'),false)
 // The switch for later: with it on, belts wear and are paid for like everything else, and still lose no flask.
 const later=load({store:{[KEY]:JSON.stringify(six({}))},search:'?journey=1',patch:x=>x.replace('beltWear:false','beltWear:true')});later('for(let i=0;i<200;i++)wearGear(20)');assert.equal(later('s.eq[6].wear'),100);assert.equal(later('beltCells(s.eq[6])'),4,'a worn-out belt still holds the flasks');assert(later('repairCost(s.eq[6])')>0);assert.equal(later('damagedGear().length'),1)
 for(const f of ['openInventory(true)','openInventory(false)','smith()','repairScreen()','vault()','chosenSlot=6;openInventory(true)','inventoryView.worn=true;item(6,true)','item(0,false)','showSets(0)','openCharacter()']){g(f);assert(!/undefined|NaN/.test(g.elements.panel.innerHTML),f)}
}
// ---- 6. No strange state gets in: a save with too many flasks, an unknown belt or a wild cooldown is refused, never cut.
{
 const good={...six(),eq:[...Array(6).fill(null),worn],potions:four,potion:'minor',potionWait:0},fine=h=>{const g=open({[KEY]:JSON.stringify(h)});return !g('journeyFailed')}
 assert(fine(good));assert(fine({...good,potions:[null,'superior',null]}));assert(fine({...good,eq:Array(7).fill(null),potions:[]}))
 for(const bad of [{potions:Array(5).fill('minor')},{potions:['cola']},{potions:['toString']},{potions:'minor'},{potions:[7]},{potion:'cola'},{potionWait:6},{potionWait:-1},{potionWait:'1'},{eq:Array(7).fill(null)},{eq:Array(8).fill(null),potions:[]},
  {eq:[...Array(6).fill(null),{...worn,belt:'none'}]},{eq:[...Array(6).fill(null),{...worn,q:4}]},{eq:[...Array(6).fill(null),{...worn,plus:1}]},{eq:[...Array(6).fill(null),{j:6,q:0,n:4}]},{bag:[{j:1,q:1,n:5,belt:'worn'}]},{eq:[worn,...Array(6).fill(null)]},{eq:Array(6).fill(null)}]){
  const text=JSON.stringify({...good,...bad}),store={[KEY]:text,[COPY]:text},g=open(store);assert.equal(g('journeyFailed'),true,JSON.stringify(bad));assert.equal(g('save()'),false);assert.equal(store[KEY],text)}
 // Export and import: an old file is upgraded when it is first played, a new one keeps its flasks.
 const g=open(),pack=h=>JSON.stringify({format:'burevii-hero-1',hero:h}),back=h=>JSON.parse(g('JSON.stringify(parseBackup('+JSON.stringify(pack(h))+'))'))
 assert.equal(back(six()).eq.length,6);assert.deepEqual(back({...good,potions:['minor',null,null,'regular']}).potions,['minor',null,null,'regular'])
}
// ---- 7. Nothing is lost when the storage refuses.
{
 const data={},store=new Proxy(data,{set(o,k,v){if(store.full)throw Object.assign(Error(),{name:'QuotaExceededError'});o[k]=v;return true}});Object.defineProperty(store,'full',{value:false,writable:true,enumerable:false});
 const g=open(data);g('var honest=save;save=()=>false');assert.equal(g('discardPotion(0).reason'),'storage');assert.deepEqual(g.json('s.potions'),four)
}
// ---- 8. The dungeon keeps the belt, the flasks and the cooldown.
{
 const g=open({[KEY]:JSON.stringify(six({quests:{book:2}}))});g("hero.hp=20;usePotion();{const d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y+40;passGate(2);hide()}");assert.equal(g('world.id'),2);assert.equal(g('potionCount("minor")'),3);assert(g('s.potionWait')>4);g('comeOut()');assert.equal(g('flasksIn()'),3)
}
// ---- 9. The state for an interface is a copy.
{
 const g=open();g('getBeltState().cells.length=0;getBeltState().counts.minor=99;getPotionTypes()[0].heal=1e9');assert.deepEqual([g('s.potions.length'),g('potionKinds.minor.heal'),g('getBeltState().capacity'),g('getBeltState().free'),g('getActivePotion().count')],[4,35,4,0,4])
 assert.equal(g('selectPotion("regular").ok'),true);assert.equal(g('getActivePotion().can.reason'),'empty');assert.equal(g('selectPotion("x").reason'),'unknown')
}
console.log('Belts and flasks passed')
