// Final check of CORE-04 and CORE-05. Run with node tests/old-saves.cjs. Saves written by past versions of the game, not by this one.
// tests/fixtures/old-saves.json was made by running dist/ of those commits: kills, forging, the chest, protection and wear.
const assert=require('node:assert/strict'),{load,seeded}=require('./runtime.js'),old=require('./fixtures/old-saves.json')
const items=h=>[...h.eq,...h.bag,...h.storage||[],...h.pendingDrops||[]].filter(Boolean)
for(const {from,key,save} of old){
 const text=JSON.stringify(save),slot=key==='bur1'?'legacy':'1',store={[key]:text},open=(seed,extra='')=>load({store,search:'?journey='+slot+extra,dev:!!extra,random:seeded(seed)})
 const g=open(1);assert.equal(g('journeyFailed'),false,from);g('hide();crossing.paused=false')
 const now=JSON.parse(g('JSON.stringify({...s,pendingDrops})'))
 assert.deepEqual([now.eq.length,now.eq.pop().belt,now.potions],[7,'worn',Array(4).fill('minor')]);const was=items(save).map(o=>JSON.parse(g(`(()=>{const o=${JSON.stringify(o)};renewItem(o);return JSON.stringify(o)})()`)));assert.deepEqual(items(now),was,from);was.forEach((o,i)=>{const {post,leech,...a}=o,{post:_,...b}=items(save)[i];assert.deepEqual(a,b,'only life steal may change')});assert.deepEqual([now.lv,now.gold,now.k],[save.lv,save.gold,save.k])
 assert.equal(now.points+now.a.reduce((n,x)=>n+x,0),save.points+save.a.reduce((n,x)=>n+x,0))
 assert.ok(items(save).length>=15&&save.eq.some(o=>o?.plus===3)||from==='65e6c66',from)
 // Every screen opens; an item forged three times keeps its strength and may go further when its level allows.
 for(const screen of ['openInventory(true)','stats()','shop()','smith()','vault()'])g(screen),assert.ok(!/undefined|NaN/.test(g.elements.panel.innerHTML),from+' '+screen)
 const j=save.eq.findIndex(o=>o?.plus===3)
 if(j>=0){g(`s.gold=1e6;smith();viewOffer('forge',${j});acceptOffer()`);const more=(save.eq[j].level||1)>=20?1:0;assert.deepEqual([g(`s.eq[${j}].plus`),g(`s.eq[${j}].n`)],[3+more,save.eq[j].n+more],from)}
 // Repairs, a sale, coins, a new page.
 g("hide();hero.x=0;hero.y=120;repairScreen();mend(-1,repairQuote.gear.reduce((n,o)=>n+repairCost(o),0));shop();var i=s.bag.findIndex(o=>!o.protected);viewOffer('sell',i);acceptOffer();hide();for(const m of mobs)if(m.dead)m.dead=.01;tick(.02);hit(hero,mobs.find(m=>!m.dead),1e9)")
 assert.equal(g('s.eq.some(o=>o?.wear)'),false);const left=g('JSON.stringify({...s,pendingDrops})'),again=open(2);assert.equal(again('journeyFailed'),false)
 assert.deepEqual(items(JSON.parse(again('JSON.stringify({...s,pendingDrops})'))),items(JSON.parse(left)));assert.equal(again('s.gold'),g('s.gold'))
 if(key==='bur1')assert.equal(store.bur1,text,'the original is only read')
 // The test copy opens from the same hero and does not touch him.
 const real=JSON.stringify(store),lab=open(3,'&lab=1');assert.equal(lab("workshop.builds.save('Давній').ok&&workshop.builds.list().ok"),true);for(const k of Object.keys(JSON.parse(real)))assert.equal(store[k],JSON.parse(real)[k],k)
}
console.log('old saves passed')
