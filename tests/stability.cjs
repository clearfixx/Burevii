const assert=require('node:assert/strict')
const {load}=require('./runtime.js')
const store={}
const g=load({store,search:'?journey=1'})
g('s.gold=400;s.bag=[0,1].map(j=>({j,n:10,q:3,wear:30}));save();repairScreen()')
const price=g('repairCost(s.bag[0])'),id=g('repairQuote.id')
g('mend(0,'+price+','+id+');mend(0,'+price+','+id+')')
assert.equal(g('s.gold'),400-price)
assert.equal(g('s.bag[1].wear'),30)
const snapshot=g('JSON.stringify(s)')
const other=JSON.stringify({...JSON.parse(store['bur.hero.1']),gold:100})
store['bur.hero.1']=other
for(const action of ['repairScreen();mend(-1,'+price+')','viewOffer("sell",1);acceptOffer()','viewOffer("buy",1);acceptOffer()','viewOffer("store",1);acceptOffer()']){
 g(action)
 assert.equal(g('JSON.stringify(s)'),snapshot)
 assert.equal(store['bur.hero.1'],other)
}
g('s.eq[0]=s.bag.shift();viewOffer("forge",0);acceptOffer()')
assert.equal(g('s.eq[0].n'),10)
assert.equal(g('s.eq[0].plus'),undefined)
assert.equal(g('s.gold'),400-price)
console.log('Double repair and concurrent save rollback passed')
const hp=g('mobs[0].max')
g('difficultyScreen();chooseDifficulty(2)')
assert.equal(g('s.difficulty'),undefined)
assert.equal(g('mobs[0].max'),hp)
const trip=load({search:'?journey=3'})
trip('for(const u of mobs)u.dead=99999;crossing.paused=false')
for(const speed of [0,100])for(const fps of [20,60]){
 for(const [x,y] of [[-2670,-1160],[-2690,-526],[-1960,-755],[-737,-926],[-740,-895],[230,-172]]){
  trip('stop();hero.x=0;hero.y=218;s.eq[3]={j:3,q:0,n:'+speed+'};walkTo({x:'+x+',y:'+y+'})')
  trip('for(let i=0;goal&&i<'+fps*50+';i++)tick(1/'+fps+')')
  assert(Math.hypot(x-trip('hero.x'),y-trip('hero.y'))<16,[x,y,speed,fps].join(','))
 }
}
console.log('24 movement simulations passed')
