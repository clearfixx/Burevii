// CORE-08.2. Fights of heroes of six levels in three kinds of gear on three difficulties, by the real tick() of the game.
// node tools/audit/combat.cjs [--fights 20] [--part 0/1]     → docs/data/combat-balance.json
const {game,arg,write,spread,middle,round,DIFFICULTY,LEVELS,GEAR,BUILDS,BASE}=require('./common.cjs')
// kind of enemy, might, the land that bounds their level (none: always equal to the hero). Taken from the lists of west.js.
const FOES={
 'Іклан':['fang'],'Вепр':['boar'],'Дух':['spirit'],'Вартовий':['knight'],'Ведмідь':['bear'],
 'Вепр ×1,2':['boar',1.2],'Дух ×1,2':['spirit',1.2],'Вартовий ×1,2':['knight',1.2],'Ведмідь ×1,2':['bear',1.2],
 'Два вартові ×1,2':['knight,knight',1.2],'Пролом: 4 вартові й дух ×1,2':['knight,knight,knight,knight,spirit',1.2,'valley'],
 'Зграя Сивогрива':['pack'],'Вартовий криги':['guardian'],'Дзвонар':['bell',null,'chapel'],'Сиволап':['silver',null,'grove']
}
// Runs inside the game: one enemy or a group on open ground, everything else is taken off the map.
const STAGE=`
 var everyone=mobs,spot=[0,0],kinds={boar:'Вепр',spirit:'Крижаний дух',knight:'Вартовий руїн',bear:'Бурий ведмідь'}
 for(let y=-1500;y>-4300&&!spot[0];y-=40)for(let x=-2700;x<300&&!spot[0];x+=40){let free=true;for(let a=-280;a<=280&&free;a+=20)for(let b=-280;b<=280&&free;b+=20)if(D(a,b)<=280&&blocked(x+a,y+b))free=false;if(free)spot=[x,y]}
 collectDrop=()=>{};save=()=>true;gain=()=>{};if(typeof regionOf==='function')regionOf=u=>u.native&&regions.find(r=>r.id===u.native);world.pack.x=spot[0];world.pack.y=spot[1]
 var fight=(h,difficulty,foe,limit,style)=>{
  Object.assign(s,JSON.parse(JSON.stringify(h)),{k:9,points:0,difficulty,gold:0,xp:0,deaths:0,down:{}})
  rewind();const [what,might,native]=foe,base=n=>everyone.find(u=>u.name===n)
  const make=what==='pack'?everyone.filter(u=>u.pack).map(u=>({...u})):what==='fang'||what==='guardian'?[{...base(what==='fang'?'Іклан':'Вартовий криги'),x:spot[0],y:spot[1]}]:
   what==='bell'?[{...west.bell.keeper}]:what==='silver'?[{...everyone.find(u=>u.silver)}]:what.split(',').map(k=>({...everyone.find(u=>u.western&&u.name===kinds[k])}))
  mobs=make.map((u,i)=>{const r=make.length>1?52:0,t=i*2*Math.PI/make.length,x=spot[0]+r*Math.cos(t),y=spot[1]+r*Math.sin(t)
   return {...u,...(might?{might}:what==='bell'||what==='silver'?{}:{might:undefined}),native,dead:0,cd:0,wind:0,swing:0,spawn:0,fury:0,trail:null,state:'idle',land:[-9e3,-9e3,9e3,9e3],...(u.pack?{}:{x,y,home:[x,y]}),...(u.western?{intent:'rest',wait:1,waypoint:null}:{})}})
  for(const u of mobs){fitFoe(u,true);u.delay=1e6}
  scatterBodies();fx=[];hero.x=spot[0]-230;hero.y=spot[1];hero.dead=0;hero.cd=hero.wind=hero.pool=hero.swing=hero.spawn=0;fury.value=0;fury.queued=null;vx=vy=0;goal=joy=null;hero.hp=calc().hp
  const r={time:0,taken:0,raw:0,struck:0,blocked:0,evaded:0,crits:0,blows:0,leech:0,regen:0,dealt:0,wear:0,repair:0,kills:0},old=[hit,miss,barbarianStrike]
  let hurt=0
  hit=(a,b,n,crit,block)=>{if(b===hero){const was=hero.hp;old[0](a,b,n,crit,block);const lost=was-Math.max(0,hero.hp);r.struck++;r.taken+=lost;hurt+=lost;r.raw+=a.atk*rage(a.fury);if(block)r.blocked++}
   else{const was=b.hp;old[0](a,b,n,crit,block);r.dealt+=was-b.hp;r.blows++;if(crit)r.crits++;if(b.dead)r.kills++}}
  miss=(a,b)=>{if(b===hero){r.evaded++;r.raw+=a.atk*rage(a.fury)}old[1](a,b)}
  barbarianStrike=(...x)=>{const was=hero.hp;old[2](...x);r.leech+=hero.hp-was}
  let first=null,left=1
  while(!hero.dead&&r.time<limit&&mobs.some(m=>!m.dead)){
   const alive=mobs.filter(m=>!m.dead).sort((p,q)=>D(p.x-hero.x,p.y-hero.y)-D(q.x-hero.x,q.y-hero.y)),to=alive[0]
   if(!goal&&!contact(to,64))goal=to
   if(style==='dance'){const ready=to.wind>0&&to.wind<.25&&to.duration-to.wind>.2 // a human reaction, as late as it is safe
   if(ready||r.away>0){goal=null;const l=D(hero.x-to.x,hero.y-to.y)||1;joy={dx:(hero.x-to.x)/l*37,dy:(hero.y-to.y)/l*37};r.away=ready&&!(r.away>0)?.35:r.away-1/30}else{joy=null;goal=contact(to,64)?null:to}}
   else if(!fury.queued){const near=alive.filter(m=>contact(m,78)).length;chooseStrike(near>1&&fury.value>=45?'whirl':near===1?'cleave':'')}
   const was=hero.hp,stolen=r.leech,touch=r.blows+r.struck+r.evaded;hurt=0
   tick(1/30);r.time+=1/30;if(first==null&&r.blows+r.struck+r.evaded>touch)first=r.time
   if(!hero.dead)r.regen+=hero.hp-was+hurt-(r.leech-stolen)
  }
  ;[hit,miss,barbarianStrike]=old
  r.win=!hero.dead&&mobs.every(m=>m.dead);r.dead=!!hero.dead;r.left=hero.dead?0:hero.hp/calc().hp;r.fight=r.time-(first??r.time);r.share=r.taken/calc().hp
  r.wear=s.eq.reduce((n,o)=>n+(o?(o.wear||0)+(o.wearCarry||0)/10:0),0)/6;r.repair=s.eq.reduce((n,o)=>n+(o?repairCost(o):0),0)
  hero.dead=0;mobs=everyone
  return r}`
function arena(){const g=game();g(STAGE);return g}
function series(g,{lv,gear,difficulty=0,foe,build='врівноважений',fights=20,limit=180,style='stand',seed=1}){
 g('var auditHero=heroOf('+lv+','+gear+','+JSON.stringify(BUILDS[build])+')')
 const runs=[]
 for(let i=0;i<fights;i++){g.reseed(seed*1000+i);runs.push(g.json(`fight(auditHero,${difficulty},${JSON.stringify(FOES[foe])},${limit},'${style}')`))}
 const sum=k=>runs.reduce((n,r)=>n+(r[k]||0),0),wins=runs.filter(r=>r.win),time=sum('fight')||1
 return {n:fights,win:round(wins.length/fights),dead:round(sum('dead')/fights),kill:spread(wins.map(r=>r.fight)),lostHealth:spread(runs.map(r=>r.share)),left:spread(wins.map(r=>r.left)),
  dps:round(sum('dealt')/time),hurtPerSecond:round(sum('taken')/time),healPerSecond:round((sum('regen')+sum('leech'))/time),regen:round(sum('regen')/time,3),leech:round(sum('leech')/time,3),
  // How much of the blows aimed at him the hero lets through, armour, block and evasion together.
  passed:round(sum('raw')?sum('taken')/sum('raw'):null,3),evade:round(sum('evaded')/((sum('evaded')+sum('struck'))||1),3),block:round(sum('blocked')/(sum('struck')||1),3),wear:round(sum('wear')/fights,3),repair:round(sum('repair')/fights)}
}
if(require.main===module){
 const fights=+arg('fights',20),[part,parts]=arg('part','0/1').split('/').map(Number),g=arena(),rows=[];let i=0
 const mine=()=>i++%parts===part,run=c=>{if(mine())rows.push({...c,...series(g,{...c,fights})})}
 for(const lv of LEVELS)for(const gear of [0,1,2])for(const difficulty of [0,1,2])for(const foe of Object.keys(FOES))run({table:'герої',lv,gear,difficulty,build:'врівноважений',foe})
 for(const lv of [10,20,30])for(const gear of [1,2])for(const build of Object.keys(BUILDS))for(const difficulty of [0,2])for(const foe of ['Вартовий ×1,2','Ведмідь ×1,2','Пролом: 4 вартові й дух ×1,2','Дзвонар','Сиволап'])run({table:'білди',lv,gear,difficulty,build,foe})
 for(const lv of LEVELS)for(const gear of [0,1])for(const foe of ['Вепр','Вартовий ×1,2','Ведмідь ×1,2','Сиволап'])for(const style of ['stand','dance'])run({table:'танець',lv,gear,difficulty:0,build:'врівноважений',foe,style})
 const heroes=[];for(const lv of LEVELS)for(const gear of [0,1,2])for(const build of Object.keys(BUILDS))heroes.push({lv,gear,build,...g.json(`(()=>{const h=heroOf(${lv},${gear},${JSON.stringify(BUILDS[build])});Object.assign(s,h,{k:9});return {...calc(),legal:h.eq.every(o=>!o||allows(o)&&!itemFaults(o).length)}})()`)})
 const data={base:BASE,fights,seeds:'1000…'+(1000+fights-1),rows,heroes}
 write('combat-balance.json',data)
}
module.exports={arena,series,FOES}
