const assert=require('node:assert/strict')
const {load}=require('./runtime.js')
const game=load({search:'?journey=1'})
game('s.bag=[{j:1,q:3,n:20,pre:0,post:1}];showItemCard(0,false)')
const html=game('$("panel").innerHTML')
for(const mark of ['pack','qualitySeal','stat-hp','stat-armor','stat-regen']){
 assert.ok(html.includes('class="enamel '+mark+'"'),mark)
}
assert.doesNotMatch(html,/Продати/)
assert.match(game("coins(60)"),/crownCoin/)
assert.doesNotMatch(html,/◈|◆/)
assert.ok(game('Object.keys(statNames).every(k=>bonusArt(k))'))
assert.ok(game('collections.every((_,id)=>bonuses(id).every(([k])=>bonusArt(k)))'))
console.log('Inventory icons and set coverage passed')
