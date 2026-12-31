// CORE-08.3. Trips from the camp to six places and back, played by a simple bot on the real map with the real tick().
// Fights are simulated once; what the fallen leave behind is then thrown for every loot profile by the game's own lootFrom().
// node tools/audit/expeditions.cjs [--seeds 10] [--part 0/1]     → docs/data/expedition-economy.json
const {game,arg,write,spread,round,LEVELS,BUILDS,BASE}=require('./common.cjs')
const PLACES={'Лісопильня':[-1370,49],'Старі вуглярні':[-2270,-60],'Глухий бір':[-2640,-1740],'Біла Варта':[-1550,-2140],'Долина полеглих':[-1530,-3990],'Східний увал':[116,-2460],'Хребет Вітрів':[-740,-1560],'Пролом':[-1540,-3250]}
const PROFILES=['development','proposal','release'],STOP=45,READ=3,DRAWS=10
const BOT=`
 save=()=>true;var fallen=[],earned={xp:0};gain=n=>{earned.xp+=n};collectDrop=u=>{fallen.push({name:u.name,might:u.might,leader:u.leader,i:u.i,lv:u.lv,loot:u.loot,region:u.region})}
 // CORE-11: he drinks the strongest flask he may when less than thirst of his health is left. drinks=false: he never does.
 var modern=typeof potionKinds!=='undefined',thirst=.45,drinks=true,healed={potion:0,flasks:0,leech:0,regen:0,taken:0}
 if(modern){const step0=stepPotions,strike0=barbarianStrike,hit0=hit
  stepPotions=(...a)=>{const was=hero.hp;step0(...a);healed.potion+=hero.hp-was}
  barbarianStrike=(...a)=>{const was=hero.hp;strike0(...a);healed.leech+=hero.hp-was}
  hit=(a,b,n,...x)=>{const was=b.hp;hit0(a,b,n,...x);if(b===hero)healed.taken+=was-Math.max(0,b.hp)}}
 var drink=()=>{if(!modern||!drinks||hero.dead||hero.hp>calc().hp*thirst||s.potionWait>0)return;const type=Object.keys(potionKinds).filter(t=>potionKinds[t].level<=s.lv&&potionCount(t)).at(-1);if(!type)return;const was=hero.hp;if(usePotion(type).ok){healed.flasks++;healed.potion+=hero.hp-was}}
 var chasing=()=>mobs.filter(u=>!u.dead&&D(u.x-hero.x,u.y-hero.y)<240&&(u.intent==='chase'||u.state==='chase'||u.state==='fight'))
 // Would he survive this one with everybody who stands close enough to join? The game's own numbers.
 var bearable=u=>{const v=calc(),crew=u.pack?mobs.filter(o=>o.pack&&!o.dead):mobs.filter(o=>!o.dead&&D(o.x-u.x,o.y-u.y)<120);let t=0,harm=0
  for(const o of crew){t+=o.hp/(strikeDamage(v,o,false)*v.rate*(1+v.crit/200));harm+=takenDamage(v,o,false)*(1-evasion(v,o)/100)*(1-v.block/200)/foeInterval(o)}
  return t*harm*(crew.length>1?.6:1)-t*v.regen*.25<hero.hp*.8}
 var begin=(h,difficulty)=>{
  Object.assign(s,JSON.parse(JSON.stringify(h)),{k:9,points:0,difficulty,gold:0,xp:0,deaths:0,down:{},found:[],bag:[],storage:[]})
  if(modern){outfitBelt(s);s.potionWait=0;stopPotion();s.fortune=[0,0,0];toil=0}
  rewind();for(const u of mobs)fitFoe(u,true)
  fallen=[];earned.xp=0;hero.dead=0;hero.x=rand()*200-100;hero.y=195+rand()*40;hero.cd=hero.wind=hero.pool=hero.swing=hero.spawn=0;hero.hp=calc().hp}
 var step=out=>{
  if(modal)hide()
  if(!fury.queued&&fury.value>=30){const near=mobs.filter(m=>!m.dead&&D(m.x-hero.x,m.y-hero.y)<78&&contact(m,78)).length;if(near)chooseStrike(near>1&&fury.value>=45?'whirl':near===1?'cleave':'')}
  drink();const h0=hero.hp,k0=healed.potion+healed.leech-healed.taken;tick(1/30);if(!hero.dead)healed.regen+=hero.hp-h0-(healed.potion+healed.leech-healed.taken-k0);out.time+=1/30;out.least=Math.min(out.least,hero.hp/calc().hp)}
 // clear: fights whoever stands within reach of the road. pass: only those who attack.
 var travel=(to,mode,limit)=>{
  const out={time:0,least:1,taps:0,rest:0,most:0,dead:false,deadAt:null,back:0,backKills:0},legs=[to,[0,190]];let leg=0,foe=null,resting=false,mark=[hero.x,hero.y,0],aside=0
  while(out.time<limit){
   if(hero.dead){out.dead=true;out.deadAt=[Math.round(hero.x),Math.round(hero.y)];break}
   const [x,y]=legs[leg]
   if(D(hero.x-x,hero.y-y)<50&&!chasing().length){if(leg)break;leg=1;goal=foe=null;out.back=out.time;out.outKills=fallen.length;continue}
   const after=chasing(),part=hero.hp/calc().hp;out.most=Math.max(out.most,after.length)
   if(out.time<aside){}
   else if(after.length){resting=false;joy=null;const near=after.sort((a,b)=>D(a.x-hero.x,a.y-hero.y)-D(b.x-hero.x,b.y-hero.y))[0];if(foe!==near||!goal&&!contact(near,64)){foe=near;goal=contact(near,64)?null:near}}
   else{
    if(part<.5)resting=true;if(part>.9)resting=false
    if(resting){goal=null;out.rest+=1/30}
    else{
     if(foe&&(foe.dead||foe.avoid>out.time))foe=goal=null
     if(!foe&&mode==='clear'&&Math.round(out.time*30)%10===0){foe=mobs.filter(u=>!u.dead&&!(u.avoid>out.time)&&D(u.x-hero.x,u.y-hero.y)<260&&bearable(u)).sort((a,b)=>D(a.x-hero.x,a.y-hero.y)-D(b.x-hero.x,b.y-hero.y))[0]||null;if(foe)walkTo(foe)}
     if(!goal){if(foe&&D(foe.x-hero.x,foe.y-hero.y)>66){if(foe.tried===Math.floor(out.time)){foe.avoid=out.time+60;foe=null}else{foe.tried=Math.floor(out.time);walkTo(foe)}}
      else if(!foe){walkTo({x,y});out.taps++}}
    }
   }
   step(out)
   if(resting||after.length||D(hero.x-mark[0],hero.y-mark[1])>30)mark=[hero.x,hero.y,out.time]
   if(aside&&out.time>=aside){aside=0;joy=null;goal=null;mark=[hero.x,hero.y,out.time]}
   else if(!aside&&out.time-mark[2]>2.5){if(foe)foe.avoid=out.time+60;foe=goal=null;aside=out.time+.8;const w=rand()*7;joy={dx:37*Math.cos(w),dy:37*Math.sin(w)}}
  }
  joy=goal=null;out.home=!out.dead&&out.time<limit;out.kills=fallen.length;out.backKills=fallen.length-(out.outKills??fallen.length);out.xp=earned.xp;out.coins=s.gold
  out.wear=s.eq.reduce((n,o)=>n+(o?(o.wear||0)+(o.wearCarry||0)/10:0),0)/6;out.repair=s.eq.reduce((n,o)=>n+(o?repairCost(o):0),0);out.needsRepair=s.eq.some(o=>o?.wear>=50);hero.dead=0
  return out}
 var spoils=(profile)=>{const was=lootSettings.profile;lootSettings.profile=profile;const r={items:0,fine:0,value:0,bag:0,q:[0,0,0,0,0,0]}
  for(const u of fallen)for(const o of lootFrom(u)){const p=resale(o);if(r.items<36)r.bag+=p;r.items++;r.value+=p;r.q[o.q]++;if(o.q>1)r.fine++}
  lootSettings.profile=was;return r}`
function world(search,patch){const g=game({...(search?{search}:{}),...(patch?{patch}:{})});g(BOT);return g}
function trip(g,{lv,gear,difficulty,place,to=PLACES[place],mode='clear',build='врівноважений',seed}){
 g.reseed(seed);g(`begin(heroOf(${lv},${gear},${JSON.stringify(BUILDS[build])}),${difficulty})`)
 const r=g.json(`travel(${JSON.stringify(to)},'${mode}',2400)`)
 r.loot={}
 for(const p of PROFILES){const all=Array.from({length:DRAWS},()=>g.json(`spoils('${p}')`)),mean=k=>all.reduce((n,x)=>n+x[k],0)/DRAWS
  r.loot[p]={items:mean('items'),value:mean('value'),bag:mean('bag'),fine:mean('fine'),q:[0,1,2,3,4,5].map(i=>all.reduce((n,x)=>n+x.q[i],0)/DRAWS)}}
 return r}
function summary(runs){
 const of=f=>spread(runs.map(f)),hour=(r,p)=>3600/(r.time+STOP+READ*r.loot[p].fine)
 return {n:runs.length,returned:runs.filter(r=>r.home).length,died:runs.filter(r=>r.dead).length,time:of(r=>r.time),kills:of(r=>r.kills),backKills:of(r=>r.backKills),xp:of(r=>r.xp),coins:of(r=>r.coins),wear:of(r=>r.wear),repair:of(r=>r.repair),
  needsRepair:round(runs.filter(r=>r.needsRepair).length/runs.length),least:of(r=>r.least),most:of(r=>r.most),rest:of(r=>r.rest),taps:of(r=>r.taps),xpHour:of(r=>r.xp*hour(r,'development')),
  profiles:Object.fromEntries(PROFILES.map(p=>[p,{items:of(r=>r.loot[p].items),value:of(r=>r.loot[p].value),net:of(r=>r.coins+r.loot[p].value-r.repair),netHour:of(r=>(r.coins+r.loot[p].value-r.repair)*hour(r,p)),lost:of(r=>r.loot[p].value-r.loot[p].bag),q:[0,1,2,3,4,5].map(i=>round(runs.reduce((n,r)=>n+r.loot[p].q[i],0)/runs.length,3))}]))}
}
if(require.main===module){
 const seeds=+arg('seeds',10),[part,parts]=arg('part','0/1').split('/').map(Number),g=world(),cases=[],rows=[]
 for(const place of Object.keys(PLACES))for(const lv of LEVELS){
  for(const difficulty of [0,1,2])cases.push({place,lv,gear:1,difficulty,mode:'clear'})
  for(const gear of [0,2])for(const difficulty of [0,2])cases.push({place,lv,gear,difficulty,mode:'clear'})
  for(const difficulty of [0,2])cases.push({place,lv,gear:1,difficulty,mode:'pass'})
 }
 cases.forEach((c,i)=>{if(i%parts!==part)return
  const runs=Array.from({length:seeds},(_,k)=>trip(g,{...c,seed:k+1}));rows.push({...c,...summary(runs)})
  if(!(rows.length%20))process.stderr.write(rows.length+' ')})
 // One-off income of every place: chests of 65 or 25·id and the four stories.
 const once=g.json(`boxes.filter(b=>b.id).map(b=>({id:b.id,x:b.x,y:b.y,gold:boxGold(b)}))`)
 const data={base:BASE,seeds,stop:STOP,read:READ,draws:DRAWS,rows,once,stories:{'Останній передзвін':90,'Слід Сиволапа':85,'Чужа печатка':80,'Жар під снігом':75}}
 write('expedition-economy.json',data)
}
module.exports={world,trip,summary,PLACES,PROFILES}
