const assert=require('node:assert/strict'),{load}=require('./runtime')
const visit=m=>load({search:'?art=light&world=west&march='+m+'&ux=hud&view=mill&lv=12'})
assert(!visit(3)('west.bell'))
for(const early of [false,true]){
 const g=visit(4)
 const defeat=()=>g('hit(hero,west.bell.keeper,100000)')
 assert.equal(g('fieldEntries()[0][4].folio'),'mill')
 assert(g('boxes.filter(b=>b.folio).every(b=>findPath(hero,b,45).whole)'))
 if(early)defeat()
 for(const key of early?['chapel','watch','mill']:['mill','watch','chapel']){
   const open=()=>g('interact(boxes.find(b=>b.folio==="'+key+'"));hide()')
   open()
   const gold=g('s.gold')
   open()
   assert.equal(g('s.gold'),gold)
 }
 if(!early){
   assert(g('bellEntry()[4]===west.bell.keeper'))
   defeat()
 }
 g("west.bell.keeper.dead=.01;tick(.02)")
 assert(g("west.bell.keeper.dead>0"))
 assert(g('west.bell.silent&&bellEntry()[4].folio==="mill"'))
 const gold=g('s.gold')
 g('hero.x=0;hero.y=220;tieRibbon()')
 assert.equal(g('s.gold'),gold)
 g('hero.x=-1370;hero.y=49;tieRibbon();hide();tieRibbon()')
 assert.equal(g('s.gold'),gold+90)
 assert.equal(g('bellEntry()[4]'),null)
}
