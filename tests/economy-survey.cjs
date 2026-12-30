// Run with node tests/economy-survey.cjs. The survey is repeatable, balances its books and leaves the game rules alone.
const assert=require('node:assert/strict')
process.argv.push('--minutes','4')
const {journey,cases}=require('../tools/economy/simulate.cjs')
const one=(o={})=>journey({lv:21,difficulty:0,quality:2,place:'pass',queue:true,seed:3,...o})
const a=one();assert.deepEqual(one(),a);assert.notDeepEqual(one({seed:4}),a)
assert.ok(a.kills>5&&a.items===a.kills&&a.income>0&&a.repair>0&&a.condition>.2&&a.condition<=1)
// Candidate settings move only what they should.
const cheap=one({price:.4}),slow=one({wear:1/3})
assert.ok(cheap.repair<a.repair*.6&&cheap.income>0);assert.ok(slow.wearGained/slow.hits<a.wearGained/a.hits*.45)
// Without the queue the bag is the limit.
const long={limit:1000,lv:60};assert.ok(one({...long}).trips===0)
assert.equal(new Set(cases.map(c=>[c.lv,c.difficulty].join())).size,15)
// CORE-04.4: real gold is what was sold less what was paid, every drop is counted once by quality, menus cost time, a short queue sends the hero home.
assert.equal(a.gold,a.sold-a.paid);assert.equal(a.loot.reduce((n,x)=>n+x),a.items);assert.ok(a.xp>0&&a.menu===0)
assert.equal(a.sold+a.unsold,a.income);assert.equal(a.paid+a.due,a.repair)
const human=one({lv:60,visit:45,read:3,limit:20});assert.ok(human.trips>0&&human.menu>=human.trips*45&&human.gold===human.sold-human.paid)
const short=one({lv:60,limit:1000,cap:1});assert.ok(short.capTrips>0&&short.queueMax<=12&&short.items===short.kills)
// CORE-05.6: a scarce profile drops less from the same fights, coins are counted apart, and nothing of it reaches the game.
const scarce=one({profile:'release'}),paid=one({profile:'proposal',coins:1})
assert.ok(scarce.items<a.items*.75&&scarce.items>0&&scarce.coins===0);assert.ok(paid.coins>0&&paid.gold===paid.sold+paid.coins-paid.paid)
assert.equal(Object.values(a.ranks).reduce((n,x)=>n+x,0),a.kills);assert.deepEqual(one(),a)
console.log('economy survey is repeatable')
