// CORE-11. How a hero survives: his numbers, single fights and a road without a return, by the real tick() of the game.
// The same file runs on the game before CORE-11 (no potions, the old life steal) and after it.
// node tools/audit/survival.cjs [--what stats,fights,road] [--fights 12] [--part 0/1]     → docs/data/core11/survival-*.json
const {game,arg,write,spread,round,LEVELS,BUILDS}=require('./common.cjs')
const KITS=['слабке','середнє','хороше','комплектне','унікальне'],FOES={
 'Вепр':['boar'],'Вартовий':['knight'],'Ведмідь ×1,2':['bear',1.2],'Група: три вепри':['boar,boar,boar'],'Група: вартовий і два вепри':['knight,boar,boar'],
 'Зграя Сивогрива':['pack'],'Вартовий криги':['guardian'],'Сиволап':['silver',null,'grove'],'Дзвонар':['bell',null,'chapel']}
// Five outfits of one level. Only the last two may carry life steal by the rules of CORE-11; leech says on how many things.
const OUTFIT=`
 var modern=typeof potionKinds!=='undefined'
 var outfit=(lv,kit,{leech=modern?0:1,wear=0,percent=null,build=${JSON.stringify(BUILDS['врівноважений'])}}={})=>{
  const h=heroOf(lv,kit===0?0:kit===1?1:2,build);if(!kit&&lv<4)h.eq=h.eq.map(o=>o)
  if(lv<5&&kit>1)h.eq=heroOf(lv,1,build).eq
  if(lv>=5||kit===2)for(const o of h.eq)if(o&&kit>=2){
   const plus=o.plus||0;o.q=[0,0,3,4,5][kit];o.n=Math.round(itemPower(o.level)*rules.item.quality[o.q])
   if(kit>2){o.plus=forgeCap(o);o.n+=o.plus}else delete o.plus
   if(kit!==3)delete o.set;if(kit===4){delete o.pre;delete o.post;delete o.weapon}}
  // Life steal goes on the weapon first, then on the trinket. Everywhere else its place is taken by an allowed property.
  h.eq.forEach(o=>{if(!o)return;const at=[0,4].indexOf(o.j),on=at>=0&&at<leech&&(modern?o.q===4:o.q>1&&o.q<5)
   if(o.post===4&&!on)o.post=o.j===2?1:3;if(on)o.post=4
   if(modern&&(on||o.q===5&&o.j===0))o.leech=percent??(o.q===5?12:8)
   if(wear)o.wear=wear})
  return h}`
const STAGE=`
 var leechNow=null;if(modern){const plain=heroStats;heroStats=(...a)=>{const v=plain(...a);if(leechNow!=null)v.leech=leechNow;return v}}
 var everyone=mobs,spot=[0,0],kinds={boar:'Вепр',spirit:'Крижаний дух',knight:'Вартовий руїн',bear:'Бурий ведмідь'}
 for(let y=-1500;y>-4300&&!spot[0];y-=40)for(let x=-2700;x<300&&!spot[0];x+=40){let free=true;for(let a=-280;a<=280&&free;a+=20)for(let b=-280;b<=280&&free;b+=20)if(D(a,b)<=280&&blocked(x+a,y+b))free=false;if(free)spot=[x,y]}
 collectDrop=()=>{};save=()=>true;gain=()=>{};regionOf=u=>u.native&&regions.find(r=>r.id===u.native);world.pack.x=spot[0];world.pack.y=spot[1]
 var bring=([what,might,native],away)=>{
  const base=n=>everyone.find(u=>u.name===n)
  const make=what==='pack'?everyone.filter(u=>u.pack).map(u=>({...u})):what==='guardian'?[{...base('Вартовий криги'),x:spot[0],y:spot[1]}]:
   what==='bell'?[{...west.bell.keeper,bell:undefined}]:what==='silver'?[{...everyone.find(u=>u.silver),silver:undefined}]:what.split(',').map(k=>({...everyone.find(u=>u.western&&u.name===kinds[k])}))
  mobs=make.map((u,i)=>{const r=make.length>1?52:0,t=i*2*Math.PI/make.length,x=spot[0]+r*Math.cos(t),y=spot[1]+r*Math.sin(t)
   return {...u,might:might||undefined,native,dead:0,cd:0,wind:0,swing:0,spawn:0,fury:0,trail:null,state:'idle',land:[-9e3,-9e3,9e3,9e3],...(u.pack?{}:{x,y,home:[x,y]}),...(u.western?{intent:'rest',wait:1,waypoint:null}:{})}})
  for(const u of mobs){fitFoe(u,true);u.delay=1e6}
  scatterBodies();goal=joy=null;hero.x=spot[0]-away;hero.y=spot[1]}
 // foes: a list met one after another; pause: seconds of rest between them; drink: health below which he reaches for a flask.
 var stand=(h,difficulty,foes,{limit=180,pause=0,rounds=1,drink=.45,flasks=0,belt=null,tank=1}={})=>{
  Object.assign(s,JSON.parse(JSON.stringify(h)),{k:9,points:0,difficulty,gold:0,xp:0,deaths:0,down:{},bag:[],storage:[]});rewind()
  if(modern){const kind=belt||beltFor(s.lv);s.eq[6]=flasks?makeBelt(kind,beltKinds[kind].from):null;s.potions=[];s.potionWait=0;stopPotion()
   if(flasks){const type=bestPotion(s.lv);s.potions=Array(Math.min(flasks,beltKinds[kind].cells)).fill(type);s.potion=type}}
  hero.dead=0;hero.cd=hero.wind=hero.pool=hero.swing=hero.spawn=0;fury.value=0;fury.queued=null;vx=vy=0;hero.hp=calc().hp
  const r={time:0,fight:0,taken:0,struck:0,blows:0,leech:0,regen:0,potion:0,flasks:0,dealt:0,kills:0,rounds:0,least:1},old=[hit,miss,barbarianStrike],own=modern?stepPotions:null
  let hurt=0,drunk=0
  hit=(a,b,n,...x)=>{const was=b.hp;old[0](a,b,n,...x);const lost=was-Math.max(0,b.hp);if(b===hero){r.struck++;r.taken+=lost;hurt+=lost}else{r.dealt+=lost;r.blows++;if(b.dead)r.kills++}}
  barbarianStrike=(...x)=>{const was=hero.hp;old[2](...x);r.leech+=hero.hp-was}
  if(modern)stepPotions=(...x)=>{const was=hero.hp;own(...x);drunk+=hero.hp-was}
  const step=()=>{const was=hero.hp,stolen=r.leech;hurt=drunk=0;tick(1/30);r.time+=1/30;if(!hero.dead){r.regen+=hero.hp-was+hurt-(r.leech-stolen)-drunk;r.potion+=drunk;r.least=Math.min(r.least,hero.hp/calc().hp)}}
  for(let k=0;k<rounds&&!hero.dead&&r.time<limit;k++){
   bring(foes[k%foes.length],k?140:230);if(tank>1)for(const u of mobs)u.hp=u.max*=tank;let since=0
   while(!hero.dead&&r.time<limit&&mobs.some(m=>!m.dead)){
    const alive=mobs.filter(m=>!m.dead).sort((p,q)=>D(p.x-hero.x,p.y-hero.y)-D(q.x-hero.x,q.y-hero.y)),to=alive[0],touch=contact(to,70)
    if(!goal&&!contact(to,64))goal=to
    if(!fury.queued){const near=alive.filter(m=>contact(m,78)).length;chooseStrike(near>1&&fury.value>=45?'whirl':near===1?'cleave':'')}
    if(modern&&flasks&&hero.hp<calc().hp*drink){const was=hero.hp;if(usePotion().ok){r.flasks++;r.potion+=hero.hp-was}}
    step();if(touch)r.fight+=1/30}
   if(!hero.dead&&mobs.every(m=>m.dead))r.rounds++
   mobs=[];goal=joy=null;for(let t=0;t<pause&&!hero.dead&&r.time<limit;t+=1/30)step()}
  ;[hit,miss,barbarianStrike]=old;if(modern)stepPotions=own
  r.dead=!!hero.dead;r.left=hero.dead?0:hero.hp/calc().hp;r.hp=calc().hp;r.share=r.taken/r.hp;r.win=!r.dead&&r.rounds===rounds
  r.wear=Math.max(0,...s.eq.map(o=>o?.wear||0));r.repair=s.eq.reduce((n,o)=>n+(o?repairCost(o):0),0);hero.dead=0;mobs=everyone;return r}`
function arena(patch){const g=game({patch});g(OUTFIT);g(STAGE);return g}
function series(g,{lv,kit,difficulty=0,foes,dress={},rules={},fights=12,seed=1}){
 g(`var tester=outfit(${lv},${kit},${JSON.stringify(dress)})`)
 const runs=[];for(let i=0;i<fights;i++){g.reseed(seed*1000+i);runs.push(g.json(`stand(tester,${difficulty},${JSON.stringify(foes)},${JSON.stringify(rules)})`))}
 const sum=k=>runs.reduce((n,r)=>n+(+r[k]||0),0),time=sum('fight')||1,healed=sum('leech')+sum('regen')+sum('potion')
 return {n:fights,win:round(runs.filter(r=>r.win).length/fights),deaths:sum('dead'),time:spread(runs.map(r=>r.time),1),rounds:spread(runs.map(r=>r.rounds),0),kill:spread(runs.filter(r=>r.win).map(r=>r.fight),1),lost:spread(runs.map(r=>r.share)),kills:spread(runs.map(r=>r.kills),0),least:spread(runs.map(r=>r.least)),
  hp:runs[0].hp,dps:round(sum('dealt')/time,1),harm:round(sum('taken')/time,2),leech:round(sum('leech')/time,2),regen:round(sum('regen')/time,2),potion:round(sum('potion')/time,2),flasks:round(sum('flasks')/fights,2),
  cover:round(sum('taken')?healed/sum('taken'):null),wear:round(sum('wear')/fights,1),repair:round(sum('repair')/fights)}
}
const HERO=(lv,kit,dress={})=>`(()=>{const h=outfit(${lv},${kit},${JSON.stringify(dress)});Object.assign(s,h,{k:9,difficulty:0});const v=calc(),foe=k=>({...foeStats(k,${lv},0),name:'Вартовий руїн'})
 const f=foe('knight'),dps=strikeDamage(v,f,false)*v.rate*(1+(v.power/100-1)*v.crit/100);return {...v,natural:v.raw.natural??null,dps,leechMax:modern?null:v.raw.leechCap,
 harm:Object.fromEntries(['boar','knight','bear','guardian'].map(k=>{const f=foe(k);return [k,takenDamage(v,f,false)*(1-v.block/200)*(1-evasion(v,f)/100)]}))}})()`
module.exports={arena,series,KITS,FOES,HERO,LEVELS}
if(require.main===module){
 const what=arg('what','stats,fights,road').split(','),fights=+arg('fights',12),[part,parts]=arg('part','0/1').split('/').map(Number),name=arg('name','before'),g=arena(),out={fights};let i=0
 const mine=()=>i++%parts===part
 if(what.includes('stats'))out.stats=LEVELS.flatMap(lv=>KITS.map((_,kit)=>({lv,kit,...g.json(HERO(lv,kit))})))
 if(what.includes('fights')){out.rows=[];for(const lv of LEVELS)for(let kit=0;kit<5;kit++)for(const difficulty of [0,1,2])for(const foe of Object.keys(FOES))if(mine())out.rows.push({lv,kit,difficulty,foe,...series(g,{lv,kit,difficulty,foes:[FOES[foe]],fights})})}
 if(what.includes('road')){out.road=[];for(const lv of LEVELS)for(let kit=0;kit<5;kit++)for(const difficulty of [0,2])for(const pause of [4,12])if(mine())
  out.road.push({lv,kit,difficulty,pause,...series(g,{lv,kit,difficulty,foes:[FOES['Вепр'],FOES['Вартовий'],FOES['Вепр'],FOES['Ведмідь ×1,2']],fights,rules:{rounds:200,limit:1200,pause}})})}
 write('core11/survival-'+name+'.json',out)
}
