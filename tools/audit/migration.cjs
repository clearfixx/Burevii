// CORE-08.5. The four stories WORLD-02A–D as they are now, and what would happen to them in a real campaign with saves.
// The campaign on the extended map does not exist yet: here one condition of west.js is lifted in the test copy only.
// node tools/audit/migration.cjs     → docs/data/world-migration.json
const {game,load,seeded,write,BASE}=require('./common.cjs')
const LOCK="if(west?.ford&&!crossing.journey&&["
const open=text=>{if(text.split(LOCK).length!==2)throw Error('west.js has changed: the campaign lock is not where it was');return text.replace(LOCK,'if(west?.ford&&[')}
const HERO={a:[6,6,0,0,6,0],eq:Array(6).fill(null),bag:[],storage:[],lv:12,xp:0,points:15,gold:0,k:40,deaths:0,boss:0,v:2,skills:{},found:[1,4],quests:{book:4},difficulty:0,place:0}
const campaign=(store,now)=>{const g=load({store,search:'?journey=1&march=4',random:seeded(5),patch:open,now});g('hide();crossing.paused=false');g.json=c=>JSON.parse(g('JSON.stringify('+c+')'));return g}
const session=()=>{const g=game({search:'?art=light&world=west&march=4&view=free&ux=hud&lv=12'});return g}
// All deeds of the four stories. Each one is a single visit of the hero.
const DEEDS=`
 save=typeof journeyKey==='string'?save:()=>true
 var visit=(p,dx,dy)=>{hide();hero.x=p.x+(dx||0);hero.y=p.y+(dy??44);interact(p);hide()},page=k=>boxes.find(b=>b.folio===k)
 var slay=u=>{if(u.dead)return false;hero.x=u.x+40;hero.y=u.y;hit(hero,u,1e7);return true}
 var deeds={mill:()=>visit(page('mill')),watch:()=>visit(page('watch')),chapel:()=>visit(page('chapel')),bell:()=>slay(west.bell.keeper),
  ribbon:()=>{hero.x=page('mill').x;hero.y=page('mill').y+40;tieRibbon();hide()},
  ...Object.fromEntries([0,1,2].map(i=>['kiln'+i,()=>{const p=west.coal.ovens[i];visit(p);hero.x=p.x;hero.y=p.y+44;inspectKiln(p,true);hide()}])),
  cache:()=>visit(west.tracking.cache),bear:()=>slay(mobs.find(u=>u.silver)),
  cart:()=>visit(west.caravan.sites[0]),guard:()=>visit(west.caravan.sites[1]),trader:()=>visit(west.caravan.sites[2])}
 var stories=()=>({bell:west.bell.paid,coal:west.coal.step===3,bear:west.tracking.paid,caravan:west.caravan.paid})
 var tale=0,flow=()=>{} // gold of kills is counted apart
 {const old=coinsFrom;coinsFrom=u=>{tale+=old(u);return old(u)};const loot=collectDrop;collectDrop=()=>{}}`
const ALL=['mill','watch','chapel','bell','ribbon','kiln0','kiln1','kiln2','cache','bear','cart','guard','trader'],KILNS=['kiln1','kiln0','kiln2']
const REWARD=90+75+85+80
function randomOrders(count){
 const g0=[],bad=[];let gates=0
 for(let n=1;n<=count;n++){
  const g=session(),dice=seeded(n*7919+13);for(let i=0;i<5;i++)dice();g(DEEDS)
  const start=g('s.gold'),chests=g.json('[page("mill"),page("watch"),page("chapel"),west.tracking.cache].reduce((n,b)=>n+boxGold(b),0)')
  let done=false,steps=0
  // Random visits with deaths, caves and waiting between them, until everything is finished.
  while(!done&&steps<600){const d=ALL[Math.floor(dice()*ALL.length)],r=dice();g(`deeds.${d}()`);steps++
   if(r<.08)g('hero.hp=1;hit(mobs[0],hero,1e6);for(let i=0;i<120;i++)tick(1/30)')
   else if(r<.12)g('for(let i=0;i<90;i++)tick(1/3)')
   else if(r<.15)g('hide();s.quests={book:2};clearRubble();{const d=gates().find(g=>g.to===2);if(d){hero.x=d.x;hero.y=d.y+40;passGate(2);hide();tick(.1);comeOut()}}')
   done=Object.values(g.json('stories()')).every(Boolean)}
  for(const d of [...ALL,...KILNS,...ALL])g(`deeds.${d}()`) // everything once more: nothing may be paid twice
  const got=g('s.gold')-start-g('tale')
  if(!done||got!==REWARD+chests)bad.push({n,done,steps,got,want:REWARD+chests})
  g0.push(steps)
 }
 return {count,seeds:'1…'+count,bad,steps:{min:Math.min(...g0),max:Math.max(...g0)}}
}
function reach(){
 const g=session()
 return g.json(`[...boxes.filter(b=>b.id).map(b=>['скриня '+b.id,b]),...west.coal.ovens.map(o=>[o.name,o]),...west.caravan.sites.map(o=>[o.name,o]),['Дзвонар',{x:west.bell.keeper.x,y:west.bell.keeper.y}],['Сиволап',{x:-2680,y:-2310}]].map(([name,p])=>({name,...(()=>{let from=0,there=0,back=0;for(let i=0;i<40;i++){const f={x:(i%8)*40-140+i*.37,y:186+Math.floor(i/8)*11+i*.21};if(blocked(f.x,f.y))continue;from++;const r=findPath(f,p,45);if(r.whole)there++;const e=r.way.at(-1);if(findPath(e,{x:0,y:216},45).whole)back++}return {from,there,back}})()}))`)
}
function saves(){
 const out={},store={'bur.hero.1':JSON.stringify(HERO)};let now=1.8e12
 let g=campaign(store,now);g(DEEDS)
 out.opens={mobs:g('mobs.length'),boxes:g('boxes.length'),level:g('s.lv'),found:g.json('s.found'),valid:g('(()=>{try{validateHero(decodeHeroData(localStorage["bur.hero.1"]));return true}catch{return false}})()')}
 const finish=g=>{for(const d of ['mill','watch','chapel','bell','ribbon',...KILNS,'cache','bear','cache','cart','guard','trader'])g(`deeds.${d}()`)}
 const pays=[]
 for(let i=0;i<4;i++){const before=g('s.gold')-g('tale');finish(g);pays.push(g('s.gold')-g('tale')-before);g('save()');now+=3600e3;g=campaign(store,now);g(DEEDS)}
 out.repeated={payments:pays,note:'золото за чотири історії та їхні скрині, чотири завантаження сторінки поспіль'}
 out.forgotten=g.json('stories()')
 // The named enemy falls, the page is reloaded at once, the hero comes back.
 const lock={}
 for(const [name,who,deed,flag] of [['Сиволап','mobs.find(u=>u.silver)','bear','west.tracking.won'],['Дзвонар','west.bell.keeper','bell','west.bell.silent']]){
  const st={'bur.hero.1':JSON.stringify({...HERO,found:[]})};let h=campaign(st,now);h(DEEDS);h(`deeds.${deed}();save()`)
  h=campaign(st,now+5e3);h(DEEDS);h('for(let i=0;i<1200;i++)tick(1/3)')
  const soon={dead:h(`!!${who}.dead`),counted:h(flag)}
  h=campaign(st,now+3600e3);h(DEEDS);const later={dead:h(`!!${who}.dead`),counted:h(flag)}
  lock[name]={reloadAfter5s:soon,reloadAfterHour:later}
 }
 out.namedEnemies=lock
 // Every enemy of the map down at once: does the record still fit?
 const st={'bur.hero.1':JSON.stringify(HERO)};let h=campaign(st,now);h(DEEDS);h('for(const u of mobs)slay(u);save()')
 out.allDown={marks:Object.keys(JSON.parse(st['bur.hero.1']).down).length,bytes:st['bur.hero.1'].length,opens:!campaign(st,now+1e3)('journeyFailed'),dead:campaign(st,now+1e3)('mobs.filter(u=>u.dead).length')}
 // The same slot opened again on today's small map.
 const back=load({store:st,search:'?journey=1',random:seeded(5),now:now+1e3});out.backToSmallMap={opens:!back('journeyFailed'),level:back('s.lv'),mobs:back('mobs.length'),dead:back('mobs.filter(u=>u.dead).length')}
 return out
}
function ids(){
 const g=session(),here=g.json('boxes.map(b=>b.id)'),others=g.json('worlds.slice(1).flatMap(w=>(w.boxes||[]).filter(b=>b.id).map(b=>({world:w.name,id:b.id})))')
 const small=load({search:'?journey=1',random:seeded(4)}),same=small("JSON.stringify([mobs.map(m=>[m.name,m.kind,m.western]),boxes.map(b=>[b.id,b.x,b.y])])")===g("(()=>{const n="+small('mobs.length')+",k="+small('boxes.length')+";return JSON.stringify([mobs.slice(0,n).map(m=>[m.name,m.kind,m.western]),boxes.slice(0,k).map(b=>[b.id,b.x,b.y])])})()")
 return {chests:here.length,clashes:others.filter(o=>here.includes(o.id)),nextFree:Math.max(...here,...others.map(o=>o.id))+1,orderKept:same,today:{mobs:small('mobs.length'),boxes:small('boxes.length')}}
}
module.exports={randomOrders,reach,saves,ids,session,campaign,DEEDS,ALL,REWARD}
if(require.main===module){const data={base:BASE,orders:randomOrders(200),reach:reach(),saves:saves(),ids:ids()};write('world-migration.json',data);const {reach:r,...x}=data;console.log(JSON.stringify(x,null,1).slice(0,5000),r.filter(p=>p.there<p.from||p.back<p.from))}
