// Every item has a number. The bot does whatever a player can do with items, tears the page down at random and refuses writes.
// Nothing may vanish or double. node tools/saves/ledger.cjs [runs]
const {load,seeded}=require('../../tests/runtime.js')
const KEY='bur.hero.1'
function box(){ // localStorage that can refuse to write
 const data={};let full=false
 return {data,store:new Proxy(data,{set(o,k,v){if(full)throw Error('QuotaExceededError');o[k]=String(v);return true}}),fill:v=>full=v}
}
const setup=`hide();crossing.paused=false;const reward=enemyReward;enemyReward=e=>{const o=reward(e);if(o)o.uid=s.uid=(s.uid||0)+1;return o}
 const extras=fortuneFrom;fortuneFrom=(...a)=>{const l=extras(...a);for(const o of l)o.uid=s.uid=(s.uid||0)+1;return l}
 var ids=()=>[...s.eq,...s.bag,...s.storage,...pendingDrops].filter(Boolean).map(o=>o.uid??'x')
 var state=()=>JSON.stringify({gold:s.gold,xp:s.xp,lv:s.lv,k:s.k,eq:s.eq,bag:s.bag,storage:s.storage,drops:pendingDrops,book:s.quests?.book||0,found:s.found,potions:s.potions,potion:s.potion,fortune:s.fortune})
 var kept=()=>{const h=JSON.parse(localStorage['bur.hero.1']);return JSON.stringify({gold:h.gold,xp:h.xp,lv:h.lv,k:h.k,eq:h.eq,bag:h.bag,storage:h.storage,drops:h.pendingDrops,book:h.quests?.book||0,found:h.found,potions:h.potions,potion:h.potion,fortune:h.fortune})}`
const pick='Math.floor(rand()*'
const OPS={
 kill:"{const a=mobs.filter(m=>!m.dead&&m!==mobs[6]);if(a.length&&!hero.dead){hide();hit(hero,a["+pick+"a.length)],1e9)}}",
 killMany:"if(!hero.dead){hide();for(const m of mobs.filter(m=>!m.dead).slice(0,8))hit(hero,m,1e9)}",
 wait:"hide();for(let i=0;i<30;i++)tick(1/30)",
 later:"hide();for(const m of mobs)if(m.dead)m.dead=.01;tick(.02)",
 pack:"if(pendingDrops.length&&!hero.dead){reviewDrops();packDrops()}",
 dropWear:"if(pendingDrops.length&&!hero.dead){reviewDrops();inspectDrop("+pick+"pendingDrops.length));act(-1,0)}",
 dropTake:"if(pendingDrops.length&&!hero.dead){reviewDrops();inspectDrop("+pick+"pendingDrops.length));act(-1,1)}",
 dropThrow:"if(pendingDrops.length&&!hero.dead){reviewDrops();inspectDrop("+pick+"pendingDrops.length));act(-1,3)}",
 wear:"if(s.bag.length&&!hero.dead){openInventory(false);act("+pick+"s.bag.length),0)}",
 throwOut:"if(s.bag.length&&!hero.dead){openInventory(false);act("+pick+"s.bag.length),3)}",
 undress:"if(!hero.dead){openInventory(true);take("+pick+"7))}",
 protect:"if(s.bag.length&&!hero.dead){openInventory(false);const i="+pick+"s.bag.length);item(i);toggleProtection(i,false)}",
 sell:"if(s.bag.length&&!hero.dead&&!outside){hero.x=0;hero.y=120;shop();viewOffer('sell',"+pick+"s.bag.length));acceptOffer()}",
 store:"if(s.bag.length&&!hero.dead){vault();viewOffer('store',"+pick+"s.bag.length));acceptOffer()}",
 takeOut:"if(s.storage.length&&!hero.dead){vault();viewOffer('takeOut',"+pick+"s.storage.length));acceptOffer()}",
 forge:"if(!hero.dead){smith();viewOffer('forge',"+pick+"6));acceptOffer()}",
 mendAll:"if(!hero.dead&&!outside){hero.x=0;hero.y=120;repairScreen();mend(-1,repairQuote.gear.reduce((n,o)=>n+repairCost(o),0))}",
 mendOne:"if(!hero.dead&&!outside){hero.x=0;hero.y=120;repairScreen();if(repairQuote.gear.length){const i="+pick+"repairQuote.gear.length);mend(i,repairCost(repairQuote.gear[i]))}}",
 hurt:"if(!hero.dead){hide();hit(mobs[0],hero,Math.min(hero.hp-1,20))}",
 die:"if(!hero.dead){hide();hit(mobs[0],hero,1e9);for(let i=0;i<120;i++)tick(1/30)}",
 gate:"if(!hero.dead){hide();const g=gates().find(g=>outside?g.to===0:g.to===2);if(g){hero.x=g.x;hero.y=g.y;passGate(g.to)}}",
 drink:"if(!hero.dead){hide();hero.hp=Math.min(hero.hp,30);usePotion(s.potions.find(p=>p&&s.lv>=potionKinds[p].level)||'minor')}",
 discard:"discardPotion("+pick+"17))",
 choose:"selectPotion(['minor','regular','major','superior']["+pick+"4)])",
 buy:"if(!hero.dead&&!outside){hero.x=0;hero.y=120;buyPotion(['minor','regular','major']["+pick+"3)],1+"+pick+"5))}",
 fill:"if(!hero.dead&&!outside){hero.x=0;hero.y=120;fillBelt('minor')}",
 chest:"if(!hero.dead){hide();interact(boxes[1+"+pick+"(boxes.length-1))])}",
}
const LOSES={sell:1,throwOut:1,dropThrow:1},GAINS={kill:5,killMany:45},DRINKS={drink:1,discard:1},POURS={kill:1,killMany:9,buy:5,fill:16}
function run(seed,steps,{fail=0,crash=.5}={}){
 const b=box(),r=seeded(seed*7919+1),late={},out={reloads:0,made:0,ops:0,late,maxBehind:0}
 b.data[KEY]=JSON.stringify({a:[20,20,0,0,10,0],eq:[0,1,2,3,4,5].map(j=>({j,q:j<3?4:2,...(j<3?{set:1}:{}),n:20,level:20,uid:'e'+j})),bag:[],storage:[],lv:20,xp:0,points:7,gold:500,k:9,deaths:0,boss:0,v:2,skills:{},quests:{book:2}})
 let now=1e12,g,hist
 const open=()=>{g=load({store:b.store,search:'?journey=1',random:seeded(Math.floor(r()*1e9)+1),now});g(setup)}
 open();hist=[g('state()')]
 for(let i=0;i<steps;i++){
  if(r()<.04){ // the page goes away, politely or not
   b.fill(false);if(r()>crash)g('save()')
   const saved=g('kept()'),at=hist.lastIndexOf(saved);if(at<0)throw Error('saved state never existed after '+hist.lastOp)
   out.maxBehind=Math.max(out.maxBehind,hist.length-1-at);now+=Math.floor(r()*4e5);open();out.reloads++
   if(g('state()')!==saved)throw Error('reload changed the hero: '+hist.lastOp)
   hist=[saved];continue
  }
  const names=Object.keys(OPS),op=names[Math.floor(r()*names.length)],before=g('ids()');b.fill(r()<fail)
  const flasks=g('flasksIn()'),goldBefore=g('s.gold'),stateBefore=g('state()')
  g(OPS[op]);out.ops++
  const after=g('ids()'),numbered=after.filter(x=>x!=='x')
  if(new Set(numbered).size!==numbered.length)throw Error('duplicate after '+op)
  const lost=before.filter(x=>!after.includes(x)),got=after.filter(x=>!before.includes(x))
  if(lost.length>(LOSES[op]||0))throw Error('lost '+lost+' after '+op);if(got.length>(GAINS[op]||0))throw Error('gained after '+op)
  if(op==='sell'&&lost.length!==+(g('s.gold')>goldBefore))throw Error('sale does not match the purse')
  const poured=g('flasksIn()')-flasks;if((op==='buy'||op==='fill')&&(poured>0)!==(g('s.gold')<goldBefore))throw Error('flasks and gold do not match after '+op);if(poured<-(DRINKS[op]||0)||poured>(POURS[op]||0))throw Error('flasks '+poured+' after '+op);if(g('s.potions.length!==beltCells(s.eq[6])'))throw Error('cells after '+op)
  if(g('s.bag.length>36||s.storage.length>36'))throw Error('overfull after '+op)
  out.made+=got.length;hist.push(g('state()'));hist.lastOp=op
  if(!fail&&g('state()')!==stateBefore&&g('state()')!==g('kept()'))late[op]=(late[op]||0)+1
 }
 return out
}
module.exports={run,OPS,box,setup,KEY}
if(require.main===module)for(const o of [{},{fail:.25}])for(let k=1;k<=+(process.argv[2]||6);k++){try{console.log(JSON.stringify(o),k,JSON.stringify(run(k,400,o)))}catch(e){console.log(k,JSON.stringify(o),'!!',e.message.slice(0,300))}}
