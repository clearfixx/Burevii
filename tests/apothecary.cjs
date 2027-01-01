// CORE-11E. Рута sells flasks: the price, the reasons, and that gold and flasks change only together.
const {load,seeded}=require('./runtime.js'),assert=require('node:assert/strict')
const KEY='bur.hero.1',hero=(o={})=>({a:[20,20,0,0,17,0],eq:[...Array(6).fill(null),{j:6,q:0,n:8,level:10,belt:'hunter'}],potions:[],potion:'minor',bag:[],storage:[],lv:20,xp:0,points:0,gold:1000,k:40,deaths:0,boss:0,v:2,skills:{},found:[],quests:{},...o})
const open=(h,store={})=>{if(h)store[KEY]=JSON.stringify(h);const g=load({store,search:'?journey=1',random:seeded(3),now:1.8e12});g.json=c=>JSON.parse(g('JSON.stringify('+c+')'));g('hide();crossing.paused=false;hero.x=0;hero.y=120;fitCells();save();var events=[];survival.on("potionAcquired",e=>events.push(e))');g.store=store;return g}
const saved=g=>{const h=JSON.parse(g.store[KEY]);return [h.gold,h.potions.filter(Boolean).length]}
{
 const g=open(hero());assert.deepEqual(g.json("Object.keys(potionKinds).map(t=>getPotionPrice(t))"),[8,40,100,200]);assert.equal(g("getPotionPrice('regular',3)"),120);assert.equal(g("getPotionPrice('x')"),null)
 assert.deepEqual(g.json("quotePotions('regular',2)"),{ok:true,potion:'regular',quantity:2,each:40,total:80,gold:1000,free:8,affordable:8});assert.deepEqual([g('s.gold'),g('flasksIn()')],[1000,0],'a quote changes nothing')
 const r=g.json("buyPotion('regular',2)");assert.deepEqual([r.ok,r.bought,r.gold],[true,2,920]);assert.deepEqual(saved(g),[920,2]);assert.deepEqual(g.json('events.map(e=>[e.potion,e.count,e.source])'),[['regular',2,'healer']]);assert.equal(g('s.potion'),'regular','with none of the chosen kind left the new one is chosen')
 assert.equal(g("fillBelt('major').bought"),6);assert.deepEqual([g('s.gold'),g('flasksIn()'),g("potionCount('major')")],[320,8,6]);assert.deepEqual([g("fillBelt('major').reason"),g("buyPotion('minor').reason"),g('s.gold')],['beltFull','beltFull',320])
 for(const n of [0,-1,1.5,'"2"','null','NaN','Infinity'])assert.equal(g(`buyPotion('minor',${n}).ok`),false,n);assert.equal(g('s.gold'),320)
}
{
 const g=open(hero({gold:127}));assert.deepEqual([g("fillBelt('regular').reason"),g("fillBelt('regular').affordable"),g('s.gold'),g('flasksIn()')],['gold',3,127,0]);assert.equal(g("buyPotion('regular',3).ok"),true);assert.deepEqual([g('s.gold'),g('flasksIn()')],[7,3])
 assert.equal(g("buyPotion('superior').reason"),'level');assert.equal(g("buyPotion('x').reason"),'unknown');g('hero.y=-300');assert.equal(g("buyPotion('minor').reason"),'far');g('hero.y=120;hit(mobs[0],hero,1e6)');assert.equal(g("buyPotion('minor').reason"),'dead');assert.equal(g('s.gold'),7)
 const h=open(hero({eq:Array(7).fill(null)}));assert.equal(h("buyPotion('minor').reason"),'noBelt')
}
// The storage refuses: the purse and the belt are as before, and nobody hears of a purchase.
{
 const g=open(hero());g('save=()=>false');assert.equal(g("buyPotion('minor',3).reason"),'storage');assert.deepEqual([g('s.gold'),g('flasksIn()'),g('events.length'),g('s.potion')],[1000,0,0,'minor']);g("selectPotion('minor')");assert.equal(g('survivalHeld'),null)
}
// A beggar on the first level is never stuck: the healing is free and the first enemy pays for a flask.
{
 const g=open({...hero({lv:1,gold:0,a:[0,0,0,0,0,0],eq:[...Array(6).fill(null),{j:6,q:0,n:4,level:1,belt:'worn'}]})});assert.equal(g("buyPotion('minor').reason"),'gold');g("hero.hp=1;interact(people.find(u=>u.role==='heal'))");assert(g.elements.panel.innerHTML.includes('Зцілитися безкоштовно'));assert(g("Math.min(...mobs.filter(u=>u.region==='camp').map(coinsFrom))")>=g("getPotionPrice('minor')"))
}
console.log('Apothecary passed')
