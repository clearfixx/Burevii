const {load}=require('./runtime'),assert=require('node:assert/strict')
const visit=n=>load({search:'?art=light&world=west&march='+n+'&view=blind&ux=hud&lv=12'})
assert(!visit(3)('west.tracking'))
for(const early of [false,true]){
 const g=visit(4)
 assert(g('!blocked(hero.x,hero.y)&&findPath(hero,west.tracking.cache,45).whole'))
 assert(g('west.tracking.trail.every(([x,y],i,t)=>!blocked(x,y)&&(!i||openWay(...t[i-1],x,y)))'))
 assert(g('mobs.filter(u=>u.silver).length===1&&!fieldEntries().some(e=>e[0]==="Слід Сиволапа")'))
 function read(){g('hero.x=-2640;hero.y=-1740;interact(west.tracking.cache);hide()')}
 if(!early){read();assert(g('trackingEntry()[4]===west.tracking.cache'))}
 g('const bearTarget=mobs.find(u=>u.silver);hit(hero,bearTarget,1e5);bearTarget.dead=.01;tick(.02)')
 assert(g('bearTarget.dead>0&&west.tracking.won&&!west.tracking.paid'))
 const expected=g('s.gold')+85+(early?g('boxGold(west.tracking.cache)'):0)
 read();read()
 assert.equal(g('s.gold'),expected)
 assert(g('!trackingEntry()[4]&&!west.bell.paid&&!west.coal.seen'))
}
