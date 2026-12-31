const assert=require('node:assert/strict'),{load}=require('./runtime')
const visit=m=>load({search:'?world=west&art=light&march='+m+'&view=caravan&ux=hud&lv=12'})
assert(!visit(3)('west.caravan'))
for(const order of ['012','102','120','021','201','210']){
 const g=visit(4)
 const gold=g('s.gold')
 assert(g('!blocked(hero.x,hero.y)&&west.caravan.sites.every(p=>findTarget(p.x,p.y)===p&&findPath(hero,p,45).whole)'))
 g('interact(west.caravan.sites[2])')
 assert(!g('fieldEntries().some(e=>e[0]==="Чужа печатка")'))
 for(const i of order+'22'){
   const paid=g('west.caravan.paid')
   g('var p=west.caravan.sites['+i+'];hero.x=p.x;hero.y=p.y+42;interact(p)')
   assert(g('modal&&fieldEntries().some(e=>e[0]==="Чужа печатка")'))
   assert.equal(g('west.caravan.paid'),paid||i==='2'&&g('west.caravan.sites.every(u=>u.seen)'))
   g('hide()')
 }
 assert.equal(g('s.gold'),gold+80)
 assert.equal(g('caravanEntry()[4]'),null)
 assert(g('!west.bell.paid&&!west.coal.seen&&!west.tracking.won'))
}
