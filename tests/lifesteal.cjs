// CORE-11C. Life steal: where it may live, what it heals, what it never heals, and what becomes of the old things.
const {load,seeded}=require('./runtime.js'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),old=require('./fixtures/old-saves.json')
const KEY='bur.hero.1',open=(store={},seed=3)=>{const g=load({store,search:'?journey=1',random:seeded(seed),now:1.8e12});g.json=c=>JSON.parse(g('JSON.stringify('+c+')'));g('hide();crossing.paused=false');return g}
const near=(a,b,e=1e-9,m='')=>assert(Math.abs(a-b)<=e,m+' '+a+' ≠ '+b)
const g=open();g('s.lv=30;s.k=50;s.a=[30,30,0,0,27,0]')
// ---- 1. Every source of things, twenty thousand of them: only the allowed carry it, all within bounds, every number is met.
{
 const r=g.json(`(()=>{const seen={},bad=[],look=(o,from)=>{if(!o)return;const has=mods(o).some(m=>m[1]==='leech')
   if(itemFaults(o).length)bad.push([from,o,itemFaults(o)]);if(!has){if(o.leech!=null)bad.push([from,o]);return}
   if(!([0,4].includes(o.j)&&[4,5].includes(o.q))||o.leech<leechRange[o.q][0]||o.leech>leechRange[o.q][1])bad.push([from,o]);(seen[o.q+'/'+o.j]??=new Set).add(o.leech)}
  for(const p of ['development','release','proposal']){lootSettings.profile=p;for(const min of [0,4,5]){lootSettings.minQuality=min;for(let i=0;i<40;i++)for(const u of mobs)lootFrom(u,lootSeed([p,min,i,u.name].join())).forEach(o=>look(o,p))}}
  lootSettings.profile='development';lootSettings.minQuality=0;for(let t=0;t<400;t++)showcase(t).forEach(o=>look(o,'shop'));for(const o of stock)look(o,'stock');look(firstWeapon(),'first');look(stormEye(),'storm')
  for(let i=0;i<600;i++)for(let j=0;j<6;j++)look(generateItem({slot:j,quality:4},lootSeed(i+'x'+j)),'made')
  return {bad:bad.slice(0,3),seen:Object.fromEntries(Object.entries(seen).map(([k,v])=>[k,[...v].sort((a,b)=>a-b)]))}})()`)
 assert.deepEqual(r.bad,[]);assert.deepEqual(r.seen,{'4/0':[5,6,7,8,9,10],'4/4':[5,6,7,8,9,10],'5/0':[8,9,10,11,12,13,14,15]})
 for(const x of [{slot:0,quality:3,suffix:4},{slot:2,quality:4,suffix:4},{slot:1,quality:4,suffix:4}])assert.throws(()=>g(`generateItem(${JSON.stringify(x)},1)`),e=>e.code==='suffix');for(const x of [{slot:0,quality:4,suffix:4,leech:11},{unique:'tooth',leech:7},{unique:'crown',leech:8},{slot:0,quality:4,suffix:0,leech:5}])assert.throws(()=>g(`generateItem(${JSON.stringify(x)},1)`),e=>e.code==='leech',JSON.stringify(x))
 assert.equal(g("generateItem({unique:'tooth',leech:15},1).leech"),15)
}
// Forging, wear and level: the percentage follows only the wear.
{
 g("var thing=leech=>({j:0,q:4,set:0,n:20,level:30,post:4,leech}),put=(...l)=>{s.eq=[null,null,null,null,null,null,s.eq[6]];for(const o of l)s.eq[o.j]=o}")
 g('put(thing(10))');assert.equal(g('calc().leech'),10);g('s.eq[0].plus=3;s.eq[0].n+=3');assert.equal(g('calc().leech'),10);g('s.eq[0].level=1');assert.equal(g('calc().leech'),10);g('s.eq[0].wear=100');near(g('calc().leech'),2.5)
 g("put({...thing(10)},{j:4,q:4,set:0,n:20,level:30,post:4,leech:9})");assert.equal(g('calc().leech'),19);g("put({j:0,q:5,n:9,level:30,leech:15},{j:4,q:4,set:0,n:20,level:30,post:4,leech:10})");assert.equal(g('calc().leech'),g('rules.leechCap'));assert.equal(g('calc().raw.leech'),25)
 const st=g.json('getLifestealStats()');assert.deepEqual([st.percent,st.sum,st.cap,st.sources.map(x=>[x.kind,x.slot,x.percent])],[g('rules.leechCap'),25,g('rules.leechCap'),[['item',0,15],['item',4,10]]])
 // The set bonus of six pieces is a source of its own.
 g("s.eq=[...[0,1,2,3,4,5].map(j=>({j,q:4,set:1,n:20,level:30,pre:null,post:null})),s.eq[6]]");assert.deepEqual(g.json('getLifestealStats().sources'),[{kind:'set',set:1,name:'Гнів Андилара',percent:5,whole:5}])
}
// ---- 2. healing = health really taken × percent / 100.
{
 g("put(thing(10));for(const u of mobs)u.dead=1e6;var foe=mobs[0],events=[];survival.on('lifestealHeal',e=>events.push(e));collectDrop=()=>{};gain=()=>{}")
 g("var blow=(hp,id=null)=>{Object.assign(foe,{dead:0,hp,max:1e6,dodge:0,armor:0,x:hero.x+40,y:hero.y});hero.hp=1;hero.dead=0;events.length=0;fury.queued=id;fury.value=100;const was=hero.hp;barbarianStrike(foe,calc());return {healed:hero.hp-was,took:hp-foe.hp,events:JSON.parse(JSON.stringify(events))}}")
 for(let i=0;i<40;i++){const r=g.json('blow(1e6)');near(r.healed,r.took*.1,1e-9);assert.equal(r.events.length,1);const e=r.events[0];near(e.amount,r.healed);assert.equal(e.damage,r.took);assert.deepEqual([e.enemy.name,typeof e.enemy.x,typeof e.hero.y,e.source.move,e.source.weapon],['Іклан','number','number','strike','axe'])}
 const crits=g.json("(()=>{const a=calc,l=[];for(const c of [0,1000]){calc=(...x)=>Object.assign(a(...x),{crit:c});l.push(blow(1e6))}calc=a;return l})()");assert(crits[1].took>crits[0].took*1.4);near(crits[1].healed,crits[1].took*.1)
 const last=g.json('blow(3)');assert.equal(last.took,3);near(last.healed,.3,1e-9,'no healing from what was left over')
 g('hero.hp=1;events.length=0;foe.dead=5;foe.hp=0;var h0=hero.hp;barbarianStrike(foe,calc())');assert.deepEqual([g('hero.hp-h0'),g('events.length')],[0,0],'the fallen feed nobody')
 g('foe.dead=0;foe.hp=1e6;foe.dodge=1000;hero.hp=1;barbarianStrike(foe,calc())');assert.equal(g('hero.hp'),1,'a miss heals nothing')
 assert.equal(g('stealLife(foe,0,calc(),"strike")'),0);assert.equal(g('stealLife(foe,-5,calc(),"strike")'),0);g('hero.dead=1');assert.equal(g('stealLife(foe,50,calc(),"strike")'),0);g('hero.dead=0')
 g('hero.hp=calc().hp');assert.equal(g('stealLife(foe,500,calc(),"strike")'),0);g('hero.hp=calc().hp-2');near(g('stealLife(foe,5000,calc(),"strike")'),2);assert.equal(g('hero.hp'),g('calc().hp'))
 // The whirl heals from everybody it reaches, each blow once and under its own number.
 g("var ring=mobs.slice(0,4);ring.forEach((u,i)=>Object.assign(u,{dead:0,hp:1e6,max:1e6,dodge:0,x:hero.x+45*Math.cos(i*1.57),y:hero.y+45*Math.sin(i*1.57)}));hero.hp=1;events.length=0;fury.value=100;fury.queued='whirl';barbarianStrike(ring[0],calc())")
 const all=g.json('events');assert.equal(all.length,4);assert.equal(new Set(all.map(e=>e.source.blow)).size,4);near(g('hero.hp')-1,all.reduce((n,e)=>n+e.damage*.1,0),1e-6);assert(all.every(e=>e.source.move==='whirl'))
}
// ---- 3. In a fight the body itself does not mend, gear still helps; in peace everything does.
{
 const h=open();h("for(const u of mobs)u.dead=1e6;hero.x=0;hero.y=100;var wait=t=>{for(let i=0;i<Math.round(t*60);i++)tick(1/60)}");const gains=code=>h(`${code};hero.hp=20;var a0=hero.hp;wait(1);hero.hp-a0`)
 near(gains('hero.strife=0'),h('calc().regen'),1e-3);near(gains('hero.strife=9'),0,1e-9);h("s.eq[1]={j:1,q:3,n:10,level:1,pre:3,post:1}")
 const total=h('calc().regen'),own=h('calc().raw.natural');assert(total>own*1.2);near(gains('hero.strife=9'),(total-own)*h('rules.battle.gained'),1e-3);near(gains('hero.strife=0'),total,1e-3)
 h("hero.strife=0;Object.assign(mobs[0],{dead:0,hp:1e9,max:1e9,atk:0,x:hero.x+40,y:hero.y});tick(1/60)");assert.equal(h('hero.strife'),h('rules.battle.calm'));h('mobs[0].dead=1e6;wait(3)');assert(h('hero.strife')>0);h('wait(1.1)');assert.equal(h('hero.strife'),0)
}
// ---- 4. Old things. Only the property changes, the same way every time, and once.
{
 const was=[];for(const j of [0,2,4])for(const q of [2,3,4])for(const plus of [0,2])was.push({j,q,n:14+plus,level:20,stat:0,min:q-2,pre:j===2?3:4,post:4,...(plus?{plus}:{}),...(q===4?{set:2}:{}),wear:7});was.push({j:0,q:5,n:18,level:25,stat:0,min:3},{j:1,q:3,n:9,level:9,pre:0,post:1},{j:4,q:5,n:18,level:25,storm:true})
 const hero={a:[0,0,0,0,0,0],eq:[was[4],null,was[10],null,was[14],null],bag:was.slice(0,8),storage:was.slice(9),pendingDrops:[was[2],{...was[12],protected:true}],lv:30,xp:0,points:87,gold:0,k:9,v:2}
 const text=JSON.stringify(hero),run=()=>{const store={[KEY]:text},h=open(store);assert.equal(h('journeyFailed'),false);return [store,h,h.json('({eq:s.eq.slice(0,6),bag:s.bag,storage:s.storage,pendingDrops})')]}
 const [store,h,now]=run();assert.deepEqual(run()[2],now,'the same on every device')
 for(const list of ['eq','bag','storage','pendingDrops'])now[list].forEach((o,i)=>{const a=hero[list][i];if(!a)return assert.equal(o,null);const {post,leech,...rest}=o,{post:p,...before}=a;assert.deepEqual(rest,before)
  const allowed=p===4&&a.q===4&&a.j!==2||a.q===5&&a.j===0;if(allowed){assert.equal(post,p);const [low,high]=a.q===5?[8,15]:[5,10];assert(leech>=low&&leech<=high)}else{assert.equal(leech,undefined);assert.equal(post,p===4?a.j===2?1:3:p)}
  assert.deepEqual(h.json(`itemFaults(${JSON.stringify(o)})`),[])})
 const kept=store[KEY];const again=open(store);assert.deepEqual(again.json('({eq:s.eq.slice(0,6),bag:s.bag,storage:s.storage,pendingDrops})'),now);assert.equal(again('renewItems(s)'),0);assert.equal(again('s.bag.length'),8)
 // Forging later does not throw the number anew, and the number does not depend on forging.
 assert.equal(h('leechRoll({j:0,q:4,n:16,plus:2,level:20,pre:4,set:2})'),h('leechRoll({j:0,q:4,n:14,level:20,pre:4,set:2})'))
 for(const {save} of old)for(const o of [...save.eq,...save.bag,...save.storage||[]].filter(Boolean)){const r=h.json(`(()=>{const o=${JSON.stringify(o)};renewItem(o);return itemFaults(o)})()`);assert(!r.includes('leech')&&!(o.post===4&&r.includes('suffix')),JSON.stringify([o,r]))}
 // A save where life steal has been written by hand onto a forbidden thing is refused.
 for(const o of [{j:1,q:4,set:0,n:9,leech:5},{j:0,q:3,n:9,leech:5},{j:0,q:5,n:9,leech:16},{j:0,q:5,n:9,leech:-1}])assert.equal(open({[KEY]:JSON.stringify({...hero,bag:[o]})})('journeyFailed'),true,JSON.stringify(o))
}
console.log('Life steal passed')
