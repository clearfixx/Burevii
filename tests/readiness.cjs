// CORE-10.3. A short pass of tools/audit/readiness.cjs: the extended map as a campaign with real saves. The full one takes some minutes.
const assert=require('node:assert/strict'),r=require('../tools/audit/readiness.cjs'),{load}=require('./runtime.js')
// The campaign itself stays as it was: no address opens the extended map with a journey.
for(const search of ['?journey=1','?journey=1&march=4','?journey=1&march=4&view=free'])assert.equal(load({search})('mobs.length'),34,search)
r.oldSaves();assert.deepEqual(r.stories(12).bad,[]);r.writes();assert.deepEqual(r.caches(),{count:19,twice:0,empty:0});r.walks(4,150)
r.tabs();r.recovery();r.places();assert.equal(r.death().places,11)
{const q=r.queue();assert(q.fits>20000&&q.rows.every(x=>x.saveMs<250),JSON.stringify(q.rows))}
assert.deepEqual(r.faults,[])
// A victory and what it left are written together: the very first write after the blow already holds both.
{
 const data={[r.KEY]:JSON.stringify(r.hero())},log=[],store=new Proxy(data,{set(o,k,v){o[k]=v;if(k===r.KEY)log.push(JSON.parse(v));return true}}),g=r.open(store);log.length=0
 g('hit(hero,west.bell.keeper,1e7)');assert(log[0].quests.bell.silent&&log[0].pendingDrops.length===1&&log[0].k===41&&log[0].gold>0)
}
console.log('Campaign readiness passed')
