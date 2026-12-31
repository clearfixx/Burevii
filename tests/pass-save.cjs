const {load}=require('./runtime'),assert=require('node:assert/strict')
const store={},search='?journey=1&march=4'
let g=load({store,search,smallMap:true})
assert.equal(g('mobs.length'),34)
g('s.quests={book:1};save()')
function reload(){
 g=load({store,search:'?journey=1'})
 assert.equal(g('mobs.length'),137)
 assert.equal(g('s.quests.book'),1)
}
reload()
g('s.down={[downKey(west.bell.keeper)]:Date.now()+30000};save()')
reload()
assert(!g('west.bell.keeper.dead'))
for(const key of ['silver','bell']){
 g('hit(hero,mobs.find(u=>u.'+key+'),1e6)')
 reload()
 assert(g('mobs.find(u=>u.'+key+').dead'))
}
assert(g('west.tracking.won&&west.bell.silent'))
g('for(const b of boxes.filter(b=>b.folio))readFolio(b);hero.x=-2640;hero.y=-1740;readHunterCache()')
reload()
assert(g('bellReady()&&west.tracking.paid'))
for(const i of [1,0,2]){
 g('var p=west.coal.ovens['+i+'];hero.x=p.x;hero.y=p.y+44;inspectKiln(p,true)')
 reload()
}
assert.equal(g('west.coal.step'),3)
for(const i of [0,1,2]){
 g('var p=west.caravan.sites['+i+'];hero.x=p.x;hero.y=p.y+42;examineCaravan(p)')
 reload()
}
g('hero.x=-1370;hero.y=49;tieRibbon()')
reload()
assert(g('west.caravan.paid&&west.bell.paid'))
const gold=g('s.gold')
g('hero.x=-1370;hero.y=49;tieRibbon();hero.x=-2640;hero.y=-1740;readHunterCache();for(const p of west.coal.ovens){hero.x=p.x;hero.y=p.y+44;inspectKiln(p,true)};hero.x=-219;hero.y=-2568;examineCaravan(west.caravan.sites[2])')
assert.equal(g('s.gold'),gold)
reload()
assert.equal(g('s.gold'),gold)
