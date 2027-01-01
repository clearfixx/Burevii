// CORE-14D. The page dies in the middle of a deed, before any step of its writing. The deed is then either done or not begun:
// money and things, a victory and its loot, a quest and its reward are never found apart, and nothing can be taken twice.
const assert=require('node:assert/strict'),{load,seeded,heroIn}=require('./runtime.js'),KEY='bur.hero.1',COPY='bur.copy.1'
const gear=[0,1,2,3,4,5].map(j=>({j,q:3,n:24,level:24,wear:40,uid:'e'+j}))
const hero=(o={})=>({a:[20,20,0,0,17,0],eq:[...gear,{j:6,q:0,n:12,level:20,belt:'warrior'}],potions:Array(12).fill(null),potion:'regular',bag:[0,1,2].map(j=>({j,q:3,n:20,level:20,wear:30,uid:'b'+j})),storage:[],lv:24,xp:0,points:0,gold:5000,k:60,deaths:0,boss:0,v:2,skills:{},
 quests:{book:4,silver:{won:true,paid:true},bell:{silent:true,paid:true}},hunts:{silver:{wins:3,left:0,misses:0,found:[]},bell:{wins:3,left:0,misses:0,found:[]}},pendingDrops:Array.from({length:260},(_,i)=>({j:i%6,q:1,n:9,level:20,uid:'q'+i})),...o})
function recorded(data){const steps=[];return {data,steps,store:new Proxy(data,{set(o,k,v){steps.push([k,String(v)]);o[k]=String(v);return true},deleteProperty(o,k){if(k in o)steps.push([k,null]);return delete o[k]}})}}
const open=(store,seed=5,now=1.8e12)=>{const g=load({store,search:'?journey=1&march=4',random:seeded(seed),now});g('hide();crossing.paused=false;hero.x=0;hero.y=120');return g}
// Everything that has value, in one line.
const WORTH=`JSON.stringify({gold:s.gold,k:s.k,xp:[s.lv,s.xp],things:[...s.eq,...s.bag,...s.storage||[],...pendingDrops].filter(Boolean).map(o=>[o.uid,o.relic,o.j,o.q,o.n,o.plus,o.wear].join('/')).sort(),eq:s.eq.map(o=>o?.uid),bag:s.bag.map(o=>o.uid),chest:(s.storage||[]).map(o=>o.uid),queue:pendingDrops.length,flasks:s.potions,quests:s.quests,found:s.found,wins:[s.hunts?.silver?.wins,s.hunts?.bell?.wins],trophies:[s.hunts?.silver?.found,s.hunts?.bell?.found]})`
const silver="mobs.find(u=>u.name==='Сиволап')",walk=u=>`{const u=${u};hero.x=u.x+20;hero.y=u.y;cx=u.x;cam=u.y}`
// again: what a player would do once more after the accident. once: how many times the whole may ever count.
const DEEDS={
 'купівля зілля':["buyPotion('regular',3)"],
 'продаж':["shop();viewOffer('sell',0);acceptOffer()"],
 'ремонт':["repairScreen();mend(-1,repairQuote.gear.reduce((n,o)=>n+repairCost(o),0))"],
 'підсилення':["smith();viewOffer('forge',0);acceptOffer()"],
 'річ у скриню':["vault();viewOffer('store',1);acceptOffer()"],
 'здобич у рюкзак':["reviewDrops();packDrops()"],
 'викинута здобич':["reviewDrops();inspectDrop(120);act(-1,3)"],
 'трофей Сиволапа':[walk(silver)+`hit(hero,${silver},1e9)`,()=>hero({hunts:{silver:{wins:3,left:0,misses:99,found:[]},bell:{wins:3,left:0,misses:0,found:[]}}})],
 'звичайна перемога':["hit(hero,mobs.find(u=>!u.dead&&!u.pack&&!u.hunted),1e9)"],
 'книга коваля':["smithTalk();returnBook()",()=>hero({quests:{book:3}})],
 'смерть':["hit(mobs.find(u=>!u.dead),hero,1e9)"],
}
let cuts=0
for(const [name,[deed,make]] of Object.entries(DEEDS)){
 const r=recorded({[KEY]:JSON.stringify((make||hero)())});open(r.store)('s.gold+=1;save()');const g=open(r.store),start=g(WORTH),before={...r.data};r.steps.length=0
 // Every state this deed writes, in order; the last one is the whole deed.
 g(deed);const end=g(WORTH),steps=r.steps.slice();assert.notEqual(name==='смерть'?0:end,name==='смерть'?1:start,name+' did nothing')
 const seen=new Set
 for(let k=0;k<=steps.length;k++)for(const torn of steps[k]?.[1]?[false,true]:[false]){
  const data={...before};for(const [key,t] of steps.slice(0,k))t===null?delete data[key]:data[key]=t
  if(torn)data[steps[k][0]]=steps[k][1].slice(0,-9)
  const noted='bur.lock.1' in data,a=open(data,77,1.8e12+(noted?11000:0)),state=a(WORTH);cuts++;assert.equal(a('journeyFailed'),false);assert(state===start||state===end,`${name}: step ${k} of ${steps.length}${torn?', torn':''} leaves a half of the deed\n${state}\n${start}`);seen.add(state)
  // Once more from there: the reward of a whole deed cannot be had again.
  if(state===end&&start!==end){
   if(name==='книга коваля'){a(deed);assert.equal(a(WORTH),end)}
   if(name==='трофей Сиволапа'){assert.equal(a(silver+'.dead>0'),true,'he does not rise for a second trophy');assert.equal(a('hunting.getBoss(\'silver\').state'),'waiting');assert.equal(a('s.hunts.silver.wins'),4);assert.equal(a('[...s.bag,...pendingDrops].filter(o=>o.relic).length'),JSON.parse(end).things.filter(x=>/^[^/]*\/[a-z]/i.test(x)).length)}
   if(name==='звичайна перемога'&&!noted)assert.equal(a('s.k===61&&mobs.filter(u=>u.dead).length'),1)
  }
 }
 assert(start===end||seen.size===2,name+': both outcomes must be met, '+seen.size)
}
// ---- Out of room in the middle of a deed: it is taken back whole, the record stays, and later everything goes on.
for(const name of ['купівля зілля','продаж','ремонт','підсилення','річ у скриню']){
 const data={[KEY]:JSON.stringify(hero())};let full=false;const g=open(new Proxy(data,{set(o,k,v){if(full)throw Object.assign(Error('full'),{name:'QuotaExceededError'});o[k]=String(v);return true}})),start=g(WORTH),was={...data}
 full=true;g(DEEDS[name][0]);assert.equal(g(WORTH),start,name+' must be taken back');assert.equal(open({...data})(WORTH),start);assert.equal(heroIn(data).gold,heroIn(was).gold);full=false;g(DEEDS[name][0]);assert.notEqual(g(WORTH),start);assert.equal(open({...data})(WORTH),g(WORTH))
}
// ---- Two tabs: whatever the older one does, the record of the newer stays as it is.
{
 const data={[KEY]:JSON.stringify(hero())},a=open(data),b=open(data,6,1.8e12+5);b("s.gold=1;save()");const kept=JSON.stringify(data)
 for(const [name,[deed]] of Object.entries(DEEDS)){a(deed);a('hide();save(true)');assert.equal(JSON.stringify(data),kept,name)}assert.match(a('journeyStatus()'),/іншій вкладці/);assert.equal(b('s.gold=2;save()'),true)
}
console.log('accidents passed: '+cuts+' interrupted deeds')
