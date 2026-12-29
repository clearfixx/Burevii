// Run with node tests/economy-survey.cjs. The survey is repeatable, balances its books and leaves the game rules alone.
const assert=require('node:assert/strict')
process.argv.push('--minutes','4')
const {journey,cases}=require('../tools/economy/simulate.cjs'),{load}=require('./runtime.js')
const one=(o={})=>journey({lv:21,difficulty:0,quality:2,place:'pass',queue:true,seed:3,...o})
const a=one();assert.deepEqual(one(),a);assert.notDeepEqual(one({seed:4}),a)
assert.ok(a.kills>5&&a.items===a.kills&&a.income>0&&a.repair>0&&a.condition>.2&&a.condition<=1)
// Candidate settings move only what they should.
const cheap=one({price:.4}),slow=one({wear:1/3})
assert.ok(cheap.repair<a.repair*.6&&cheap.income>0);assert.ok(slow.wearGained/slow.hits<a.wearGained/a.hits*.45)
// Without the queue the bag is the limit.
const long={limit:1000,lv:60};assert.ok(one({...long}).trips===0)
assert.equal(new Set(cases.map(c=>[c.lv,c.difficulty].join())).size,15)
const g=load({store:{},search:'?journey=2'})
assert.equal(g("repairCost({j:0,q:2,n:9,level:10,wear:50})"),34);assert.equal(g("quote('sell',{j:0,q:0,n:9}).price"),27)
console.log('economy survey is repeatable')
