// CORE-05.7. Run with node tests/gold.cjs. Coins from enemies, prices that grow with the hero, and Лада's better goods.
const assert=require('node:assert/strict'),{load,seeded}=require('./runtime.js')
const KEY='bur.hero.1',hero=(o={})=>({a:[20,20,0,0,17,0],eq:Array(6).fill(null),bag:[],storage:[],lv:30,xp:0,points:0,gold:0,k:9,deaths:0,boss:0,v:2,skills:{},quests:{book:2},...o})
const open=(store={[KEY]:JSON.stringify(hero())},now=1e12,search='?journey=1')=>{const g=load({store,search,now,random:seeded(3)});g('hide();if(crossing)crossing.paused=false;hero.x=0;hero.y=120');return g}
const parse=(g,c)=>JSON.parse(g('JSON.stringify('+c+')')),purse=(g,lv,d,u,place=0)=>g(`(()=>{const w=world,l=s.lv,t=s.difficulty;s.lv=${lv};s.difficulty=${d};world=worlds[${place}]||world;const n=coinsFrom(${JSON.stringify(u)});world=w;s.lv=l;s.difficulty=t;return n})()`)
// 1. A victory pays once: more for a heavier enemy, a higher level and difficulty, a stronger squad; a raised goblin pays nothing; the coins are in the save.
{
 const store={[KEY]:JSON.stringify(hero())},g=open(store),wolf={name:'Вовк'},troll={name:'Троль'}
 assert.ok(purse(g,1,0,wolf)>=1&&purse(g,30,0,wolf)>purse(g,1,0,wolf)&&purse(g,30,0,troll)>purse(g,30,0,wolf)*2&&purse(g,30,2,wolf)>purse(g,30,0,wolf)*1.9)
 assert.ok(purse(g,30,0,{...troll,might:1.35})>purse(g,30,0,troll)*1.3)
 const m="mobs.find(m=>!m.dead)";g(`var prey=${m},pay=coinsFrom(prey);hit(hero,prey,1e9)`);assert.deepEqual([g('s.gold'),JSON.parse(store[KEY]).gold],[g('pay'),g('pay')]);assert.equal(open(store)('s.gold'),g('pay'))
 g(`var had=s.gold;${m}.raised=true;hit(hero,mobs.find(m=>m.raised),1e9)`);assert.equal(g('s.gold'),g('had'));assert.ok(g("fx.some(f=>/зол/.test(f.txt))"))
 g("s.quests={book:2};var wolfPay=coinsFrom({name:'Вартовий криги'});clearRubble();var d=gates().find(g=>g.to===2);hero.x=d.x;hero.y=d.y;passGate(2);hide()");assert.ok(Math.abs(g("coinsFrom({name:'Вартовий криги'})")/g('wolfPay')-1.6)<.05)
}
// 2. The forge: cheap for a beginner, dearer with every step, level and quality; more steps for a higher item; one point a step, as before.
{
 const g=open(),price=o=>g(`forgePrice(${JSON.stringify(o)})`),cap=o=>g(`forgeCap(${JSON.stringify(o)})`)
 assert.ok(price({q:0,n:5})<=15);assert.deepEqual([cap({}),cap({level:9}),cap({level:19}),cap({level:60})],[3,3,3,8])
 for(const lv of [1,20,40,60])for(const q of [0,3,5])for(let plus=0;plus<8;plus++){assert.ok(price({level:lv,q,plus:plus+1})>price({level:lv,q,plus})*1.5);assert.ok(price({level:lv+10,q,plus})>price({level:lv,q,plus}))}
 g("s.gold=1e7;s.eq[1]={j:1,q:4,set:1,n:30,level:30};smith()");for(let i=0;i<9;i++)g("viewOffer('forge',1);acceptOffer()")
 assert.deepEqual([g('s.eq[1].plus'),g('s.eq[1].n')],[5,35]);assert.match(g.elements.panel.innerHTML,/5\/5/);assert.equal(g("quote('forge',s.eq[1]).reason"),'Досягнуто межі')
 const paid=1e7-g('s.gold');assert.equal(paid,[0,1,2,3,4].reduce((n,plus)=>n+price({level:30,q:4,plus}),0));assert.equal(g('itemFaults(s.eq[1]).length'),0)
}
// 3. Better goods: a rare, an epic and a missing set piece of the hero's level; the beginner's shelf stays at 20.
{
 const store={[KEY]:JSON.stringify(hero({gold:1e6,eq:[{j:0,q:4,set:2,n:20,level:30,weapon:'sword'},{j:1,q:4,set:2,n:20,level:30},null,null,null,null]}))},g=open(store);g('shop()')
 const wares=()=>parse(g,"stock.map((o,i)=>({i,...o,price:quote('buy',o).price})).filter(o=>o.ware)");let w=wares()
 assert.deepEqual(w.map(o=>[o.q,o.level]),[[2,30],[3,30],[4,30]]);assert.equal(w[2].set,2);assert.ok(w[2].j>1);assert.ok(w[0].price<w[1].price&&w[1].price<w[2].price);assert.equal(g("quote('buy',stock[0]).price"),20)
 assert.ok(!/undefined|NaN/.test(g.elements.panel.innerHTML))
 g("var kept=stock.at(-1);browseService('buy')");assert.equal(g('stock.at(-1)===kept'),true)
 // Four purchases close the set, each for its own missing slot; what was bought is an ordinary item.
 for(let i=0;i<4;i++){const n=g('s.gold');w=wares();const o=w.find(o=>o.q===4&&o.set===2);g(`viewOffer('buy',${o.i});acceptOffer()`);assert.equal(n-g('s.gold'),o.price);assert.equal(g('s.bag.at(-1).ware'),undefined);assert.equal(g('itemFaults(s.bag.at(-1)).length'),0)}
 assert.equal(g("new Set([...s.eq,...s.bag].filter(o=>o?.set===2).map(o=>o.j)).size"),6);assert.notEqual(wares()[2]?.set,2)
 const again=open(store);assert.equal(again('s.bag.length'),4)
 // The hero outgrows it and the counter calls again.
 again("s.lv=45;browseService('buy')");assert.equal(again("stock.find(o=>o.set!=null).set"),2)
 // The goods hold still for four hours, then change.
 const at=now=>{const h=open({[KEY]:store[KEY]},now);h('shop()');return h("JSON.stringify(stock.filter(o=>o.ware).slice(0,2))")};const base=144e5*70000;assert.equal(at(base),at(base+143e5));assert.notEqual(at(base),at(base+145e5))
}
// 4. No free money: nothing bought or forged can be sold at a profit. A refused purchase takes nothing.
{
 const g=open({[KEY]:JSON.stringify(hero({gold:3}))});g('shop()')
 assert.equal(g("(()=>{for(let lv=1;lv<=60;lv++){s.lv=lv;refreshWares();for(const o of stock)if(resale(o)>=buyPrice(o))return lv+' '+o.q;for(const q of [0,1,2,3,4,5]){const o={j:1,q,n:Math.round(itemPower(lv)),level:lv};for(let p=0;p<forgeCap(o);p++){const x={...o,plus:p,n:o.n+p},y={...x,plus:p+1,n:x.n+1};if(resale(y)-resale(x)>=forgePrice(x))return 'forge '+lv+' '+p}}}return ''})()"),'')
 g("s.lv=30;browseService('buy');viewOffer('buy',stock.length-1);acceptOffer()");assert.deepEqual([g('s.gold'),g('s.bag.length')],[3,0])
 // The old single-screen mode has neither.
 const p=load({search:'?preview=1&lv=20'});p('shop()');assert.equal(p('stock.some(o=>o.ware)'),false)
}
// 5. All four sets gathered: the counter still opens.
{
 const all=[0,1,2,3].flatMap(set=>[0,1,2,3,4,5].map(j=>({j,q:4,set,n:40,level:60}))),g=open({[KEY]:JSON.stringify(hero({lv:60,storage:all}))});g('shop()');assert.equal(g('stock.filter(o=>o.ware).length'),2)
}
// 6. Forging does not open the troll mage's hall to a level 10 hero: never in rare gear, never above the first difficulty, and no more often than with the old three steps.
{
 const {fight}=require('../tools/combat/mage-squad.cjs'),{sheet,edges}=require('../tools/combat/forge-audit.cjs')
 for(let seed=0;seed<4;seed++)for(const way of ['фронт, найближчий','бічний хід, найближчий']){
  assert.equal(fight({lv:10,difficulty:0,quality:2,way,seed,plus:'cap'}).win,false);assert.equal(fight({lv:10,difficulty:1,quality:4,way,seed,plus:'cap'}).win,false)
  assert.deepEqual(fight({lv:10,difficulty:0,quality:4,way,seed,plus:'cap'}),fight({lv:10,difficulty:0,quality:4,way,seed,plus:3}))
 }
 // At the top level the steps beyond three add a tenth, not a new class of hero; no stat leaves its bounds anywhere.
 const three=sheet(60,4,3),all=sheet(60,4,'cap');assert.ok(all.atk/three.atk>1.05&&all.atk/three.atk<1.12&&all.hp/three.hp<1.05);assert.equal(edges().count,0)
 // The repair bill does not depend on forging.
 const g=open();assert.equal(g('repairCost({j:0,q:4,n:47,level:60,wear:50})'),g('repairCost({j:0,q:4,n:55,plus:8,level:60,wear:50})'))
}
console.log('gold passed')
