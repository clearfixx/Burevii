// CORE-05.5. Build laboratory: saved builds, their numbers side by side, and fights on a second copy of the game code.
// Developer file (data-dev), works only inside the workshop. docs/BUILD_LABORATORY.md
;(()=>{
 if(!globalThis.workshop)return
 const {command,fail,whole,own}=workshop.parts,KEY='bur.lab.builds',LIMIT=50
 const copy=x=>JSON.parse(JSON.stringify(x))
 // Builds are always weighed with sound gear, otherwise the last fight would decide the comparison.
 const sound=gear=>copy(gear).map(o=>{if(o){delete o.wear;delete o.wearCarry}return o})

 // ---- Saved builds. They live beside the copy of the hero, never beside the real one.
 const heroOf=b=>({v:2,lab:1,a:b.attributes,eq:b.gear,bag:[],lv:b.level,xp:0,points:0,gold:0,k:9,skills:{...b.skills},...(b.starter?{starter:b.starter}:{})})
 // strict is for builds made by hand. A hero may still wear items of the first versions, which the generator no longer makes.
 function check(b,strict=true){
  try{
   validateHero(heroOf(b),false,true)
   if(strict)for(const o of b.gear)if(o&&itemFaults(o).length)throw Error()
  }catch{fail('range','build')}
  return b
 }
 function shelf(){
  const text=localStorage[KEY]
  if(text==null)return []
  try{
   const list=decodeHeroData(text)
   if(!Array.isArray(list))throw Error()
   return list.map(b=>check(b,false))
  }catch{fail('shelf')}
 }
 const label=name=>typeof name==='string'&&name.trim()&&name.trim().length<=40&&!/[<>"`&]/.test(name)?name.trim():fail('range','name')
 const snapshot=()=>({level:s.lv,attributes:s.a.slice(),skills:{...s.skills},gear:sound(s.eq.slice(0,6)),...(s.starter?{starter:s.starter}:{})})
 // 'current', the id of a saved build, or a build object of the same shape.
 function find(ref){
  if(ref==='current')return {id:'current',name:'Зараз',...snapshot()}
  if(ref&&typeof ref==='object'){
   const b=check(copy({skills:{},...ref}));b.gear=sound(b.gear);return {id:null,name:'Без назви',...b}
  }
  return shelf().find(b=>b.id===ref)||fail('unknown','build')
 }
 // Answers have the same form as the commands of the workshop.
 function answer(name,run){
  const said=e=>{
   if(!e.code)throw e
   return {ok:false,command:name,code:e.code,field:e.field,message:e.message}
  }
  return (...args)=>{
   try{
    const r=run(...args)
    return r instanceof Promise?r.then(x=>({ok:true,command:name,...x}),said):{ok:true,command:name,...r}
   }catch(e){return said(e)}
  }
 }
 function keep(list){
  try{localStorage[KEY]=JSON.stringify(list)}
  catch{fail('storage')}
 }

 // ---- Numbers of a build, by the game's own calc().
 function measure(b){
  const real=s
  s={...s,lv:b.level,a:b.attributes,eq:b.gear,skills:b.skills,starter:b.starter}
  try{return {...calc()}}finally{s=real}
 }

 // ---- The arena: the same scripts the page runs, evaluated once more behind closed doors.
 // Every browser name is shadowed, so the copy has no page, no storage and no sound, and cannot touch the live game.
 const language=new Set(['Object','Array','JSON','Set','Map','WeakMap','WeakSet','Number','String','Boolean','Symbol','Promise','Proxy','Reflect','RegExp','Error','TypeError','RangeError','BigInt',
  'Int32Array','Float64Array','Uint8Array','parseInt','parseFloat','isNaN','isFinite','Infinity','NaN','undefined','eval','Intl','URLSearchParams','structuredClone'])
 let factory=null
 function names(){
  const all=new Set(['window','self','document','localStorage','location','onresize','fetch','setTimeout','setInterval','AudioContext','navigator','Math','Date','globalThis'])
  for(let o=globalThis;o;o=Object.getPrototypeOf(o))for(const k of Object.getOwnPropertyNames(o))all.add(k)
  return [...all].filter(k=>!language.has(k)&&/^[A-Za-z_$][\w$]*$/.test(k)&&!/^(?:arguments|constructor|__\w+__)$/.test(k))
 }
 async function build(){
  const own=/(?:three\.min|scene|launch|workshop|laboratory)\.js/
  const files=[...document.scripts].map(t=>t.getAttribute('src')).filter(src=>src&&!own.test(src))
  const texts=await Promise.all(files.map(async f=>{
   const r=await fetch(f)
   if(!r.ok)fail('arena',f)
   return r.text()
  }))
  const list=names(),run=new Function(...list,'return (function(){'+texts.join('\n;\n')+'\n;return code=>eval(code)})()')
  return seed=>{
   const nothing=()=>{},ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>({addColorStop:nothing,width:40}))}),nodes={}
   const node=()=>({style:{setProperty:nothing},classList:{toggle:nothing},getContext:()=>ctx,width:220,height:220,innerHTML:'',textContent:''})
   const math=Object.create(Math);math.random=lootSeed(seed)
   const env={Math:math,Date:{now:()=>1e12},document:{getElementById:id=>nodes[id]??=node(),createElement:node},localStorage:{},performance:{now:()=>0},
    location:{search:'?art=light&world=west&ux=hud&view=free',pathname:'/',reload:nothing,assign:nothing},innerWidth:393,innerHeight:852,devicePixelRatio:1,
    requestAnimationFrame:nothing,console:{log:nothing,warn:nothing,error:nothing},createScene(){throw Error('2D')}}
   env.globalThis=env
   return run(...list.map(k=>env[k]))
  }
 }
 // Runs inside the arena, on its own tick(), hit(), wearGear() and repairCost().
 const stage=`(b,o)=>{
  hide();crossing.paused=false;gain=()=>{};collectDrop=()=>{};save=()=>true
  if(o.place==='caves'){s.lv=20;s.quests={book:2};clearRubble();const g=gates().find(g=>g.to===2);hero.x=g.x;hero.y=g.y+40;passGate(2);hide()}
  // The first open ground away from the camp.
  let spot=null
  for(let y=-300;y>-1100&&!spot;y-=20)for(let x=-200;x<=700&&!spot;x+=20)
   if([[0,0],[70,0],[-70,0],[0,70],[0,-70],[50,50],[-50,-50],[50,-50],[-50,50]].every(([i,j])=>!blocked(x+i,y+j)&&(!world.halls||clearSight(x,y,x+i,y+j))))spot=[x,y]
  s={...s,lv:o.foeLevel,difficulty:o.difficulty,k:9}
  mobs=o.foes.map((name,i)=>{const t=i/o.foes.length*2*Math.PI,x=spot[0]+58*Math.cos(t),y=spot[1]+58*Math.sin(t);const key=foeKeys[name],kind={goblin:'goblin',thief:'goblin',troll:'troll',mage:'mage',bear:'bear',silver:'bear',bell:'spirit',boar:'boar',spirit:'spirit',knight:'knight'}[key];return {name,...(kind?{kind}:{}),i:key==='guardian'?1:0,cd:0,dir:1,band:'arena',x,y,...(o.might>1?{might:o.might}:{})}})
  for(const m of mobs){fitFoe(m,true);m.delay=1e6;if(o.dummy)m.hp=m.max=1e12}
  s={...s,lv:b.level,a:b.attributes,eq:b.gear,skills:b.skills,starter:b.starter}
  hero.x=spot[0];hero.y=spot[1];hero.hp=calc().hp;hero.spawn=hero.cd=hero.wind=hero.pool=0
  const r={time:0,win:false,dead:false,kills:0,firstKill:null,dealt:0,taken:0,blows:0,crits:0,missed:0,struck:0,blocked:0,evaded:0,leech:0,regen:0},mend=()=>s.eq.reduce((n,x)=>n+(x?repairCost(x):0),0)
  const wear=()=>s.eq.reduce((n,x)=>n+(x?(x.wear||0)+(x.wearCarry||0)/10:0),0)
  // Against a dummy the gear stays whole, or a long measurement would show worn-out steel. The bill still adds up.
  const spare=s.eq.map(()=>0),wear0=wearGear
  if(o.dummy)wearGear=n=>{wear0(n);s.eq.forEach((x,i)=>{if(x){spare[i]+=x.wear||0;x.wear=0}})}
  const strike0=hit,miss0=miss,own0=barbarianStrike
  let hurt=0
  hit=(x,y,n,crit,block)=>{
   if(y===hero){
    if(o.dummy&&n>=hero.hp)hero.hp=n+1
    const was=hero.hp;strike0(x,y,n,crit,block);const lost=hero.dead?was:was-hero.hp
    r.struck++;r.taken+=lost;hurt+=lost;if(block)r.blocked++
   }else{const was=y.hp;strike0(x,y,n,crit,block);r.dealt+=was-y.hp;r.blows++;if(crit)r.crits++;if(y.dead){r.kills++;r.firstKill??=r.time}}
  }
  miss=(x,y)=>{y===hero?r.evaded++:r.missed++;miss0(x,y)}
  barbarianStrike=(...x)=>{const was=hero.hp;own0(...x);r.leech+=hero.hp-was}
  while(!hero.dead&&r.time<o.seconds&&mobs.some(m=>!m.dead)){
   const alive=mobs.filter(m=>!m.dead).sort((p,q)=>D(p.x-hero.x,p.y-hero.y)-D(q.x-hero.x,q.y-hero.y)),to=alive[0],l=D(to.x-hero.x,to.y-hero.y)
   joy=!contact(to,66)?{dx:(to.x-hero.x)/l*37,dy:(to.y-hero.y)/l*37}:null
   if(o.strikes&&!fury.queued){const near=alive.filter(m=>contact(m,78)).length;chooseStrike(near>1&&fury.value>=techniques.whirl.cost?'whirl':near===1?'cleave':'')}
   const was=hero.hp,stolen=r.leech;hurt=0
   tick(1/30);r.time+=1/30
   if(!hero.dead)r.regen+=hero.hp-was+hurt-(r.leech-stolen)
  }
  r.dead=!!hero.dead;r.win=!r.dead&&mobs.every(m=>m.dead);r.left=r.dead?0:hero.hp/calc().hp
  s.eq.forEach((x,i)=>{if(x&&spare[i])x.wear=spare[i]})
  r.repair=mend();r.wear=wear()/Math.max(1,s.eq.filter(Boolean).length)
  return JSON.stringify(r)
 }`
 const breathe=()=>globalThis.setTimeout?new Promise(r=>setTimeout(r)):Promise.resolve()
 function terms(o={}){
  for(const k of Object.keys(o))if(!['foes','foeLevel','difficulty','place','might','fights','seconds','seed','strikes','dummy','onProgress','signal'].includes(k))fail('unknown',k)
  const place=o.place??'pass';if(!Object.hasOwn(arenas,place))fail('unknown','place')
  const foes=typeof o.foes==='string'?(scenarios.find(x=>x.id===o.foes)||fail('unknown','foes')).foes:o.foes??['Вовк']
  if(!Array.isArray(foes)||!foes.length||foes.length>8)fail('range','foes')
  for(const name of foes)own(foeKeys,name,'foes')
  const might=o.might??1;if(!(might>=1&&might<=5))fail('range','might')
  return {foes:foes.slice(),place,might,foeLevel:o.foeLevel==null?null:whole(o.foeLevel,1,rules.cap,'foeLevel'),difficulty:whole(o.difficulty??(s.difficulty||0),0,2,'difficulty'),
   fights:whole(o.fights??20,1,500,'fights'),seconds:whole(o.seconds??(o.dummy?60:180),1,1800,'seconds'),seed:whole(o.seed??1,0,1e9,'seed'),strikes:!!o.strikes,dummy:!!o.dummy}
 }
 const arenas={pass:'Крижаний перевал',caves:'Гоблінські нори'}
 const scenarios=[
  {id:'wolf',name:'Один вовк',foes:['Вовк'],place:'pass'},{id:'pack',name:'Зграя Сивогрива',foes:['Сивогрив','Вовк','Вовк'],place:'pass'},
  {id:'bear',name:'Ведмідь',foes:['Бурий ведмідь'],place:'pass'},{id:'knight',name:'Вартовий руїн',foes:['Вартовий руїн'],place:'pass'},{id:'guardian',name:'Вартовий криги',foes:['Вартовий криги'],place:'pass'},
  {id:'goblins',name:'Три гобліни',foes:['Гоблін','Гоблін','Гоблін'],place:'caves'},{id:'troll',name:'Троль',foes:['Троль'],place:'caves'},{id:'trolls',name:'Три тролі',foes:['Троль','Троль','Троль'],place:'caves'}
 ]
 async function fight(b,o,{onProgress,signal}={}){
  try{factory??=await build()}catch(e){if(e.code)throw e;fail('arena')}
  const runs=[],plan={...o,foeLevel:o.foeLevel??b.level};let rested=Date.now()
  for(let i=0;i<o.fights;i++){
   if(signal?.aborted)fail('stopped')
   runs.push(JSON.parse(factory(o.seed*1000+i)('('+stage+')('+JSON.stringify(b)+','+JSON.stringify(plan)+')')))
   onProgress?.((i+1)/o.fights)
   // Give the page a frame now and then, not after every short fight.
   if(Date.now()-rested>40){await breathe();rested=Date.now()}
  }
  return summary(runs,plan)
 }
 function summary(runs,plan){
  const sum=k=>runs.reduce((n,r)=>n+(+r[k]),0),time=sum('time'),n=runs.length,round=x=>x==null?null:+x.toFixed(3),wins=runs.filter(r=>r.win)
  const middle=list=>{const v=list.slice().sort((a,b)=>a-b),m=v.length>>1;return v.length?v.length%2?v[m]:(v[m-1]+v[m])/2:null}
  const healed=sum('leech')+sum('regen')
  return {fights:n,foeLevel:plan.foeLevel,
   winRate:round(wins.length/n),killTime:round(middle(wins.map(r=>r.time))),firstKill:round(middle(runs.filter(r=>r.firstKill!=null).map(r=>r.firstKill))),kills:round(sum('kills')/n),
   dps:round(sum('dealt')/time),duration:round(sum('time')/n),deathRate:round(sum('dead')/n),deathTime:round(middle(runs.filter(r=>r.dead).map(r=>r.time))),healthLeft:round(sum('left')/n),
   taken:round(sum('taken')/n),takenPerSecond:round(sum('taken')/time),
   healed:round(healed/n),healedPerSecond:round(healed/time),leechPerSecond:round(sum('leech')/time),regenPerSecond:round(sum('regen')/time),recovery:round(sum('taken')?healed/sum('taken'):null),
   critRate:round(sum('blows')?sum('crits')/sum('blows'):0),blockRate:round(sum('struck')?sum('blocked')/sum('struck'):0),evadeRate:round(sum('struck')+sum('evaded')?sum('evaded')/(sum('struck')+sum('evaded')):0),
   wear:round(sum('wear')/n),repair:round(sum('repair')/n),repairPerKill:round(sum('kills')?sum('repair')/sum('kills'):null)}
 }
 // Which way is better, for the marks beside a comparison.
 const better={winRate:1,killTime:-1,firstKill:-1,kills:1,dps:1,deathRate:-1,healthLeft:1,taken:-1,takenPerSecond:-1,healedPerSecond:1,recovery:1,wear:-1,repair:-1,repairPerKill:-1}

 workshop.builds={
  list:answer('builds.list',()=>({builds:shelf()})),
  save:answer('builds.save',(name,ref='current')=>{
   const list=shelf(),b=find(ref);name=label(name)
   if(list.length>=LIMIT)fail('range','count')
   const id='b'+(list.reduce((n,x)=>Math.max(n,+x.id.slice(1)||0),0)+1)
   const saved={...b,id,name,created:Date.now()};keep([...list,saved]);return {build:saved}
  }),
  rename:answer('builds.rename',(id,name)=>{
   const list=shelf(),b=list.find(x=>x.id===id)||fail('unknown','build')
   b.name=label(name);keep(list);return {build:b}
  }),
  remove:answer('builds.remove',id=>{
   const list=shelf();if(!list.some(x=>x.id===id))fail('unknown','build')
   keep(list.filter(x=>x.id!==id));return {}
  }),
  clear:answer('builds.clear',()=>{delete localStorage[KEY];return {}}),
  // Puts a build on the copy of the hero. What he wore is replaced; the bag, the gold and the quests stay.
  restore:command('builds.restore',ref=>{
   const b=find(ref)
   Object.assign(s,{lv:b.level,xp:0,a:b.attributes.slice(),skills:{...b.skills},eq:[...b.gear.slice(0,6),s.eq[6]]})
   if(b.starter)s.starter=b.starter;else delete s.starter
   s.points=Math.max(0,3*(s.lv-1)-s.a.reduce((x,y)=>x+y,0))
   for(const u of mobs)fitFoe(u)
   clearRubble();hero.hp=calc().hp
   return {build:b.id}
  }),
  compare:answer('builds.compare',(first,second='current')=>{
   const pair=[find(first),find(second)],[a,b]=pair.map(measure)
   return {builds:pair.map(({id,name,level})=>({id,name,level})),stats:Object.keys(a).map((key,i)=>({key,name:labels[i],a:a[key],b:b[key],change:b[key]-a[key],percent:a[key]?(b[key]/a[key]-1)*100:null}))}
  }),
  scenarios:()=>copy(scenarios),
  foes:()=>Object.keys(foeKeys),
  simulate:answer('builds.simulate',async(ref,o={})=>{
   const plan=terms(o),b=find(ref);return {build:{id:b.id,name:b.name,level:b.level},terms:plan,result:await fight(b,plan,o)}
  }),
  // The same enemies and the same chances for everyone. Without foeLevel the enemies take the level of the first build.
  versus:answer('builds.versus',async(refs,o={})=>{
   if(!Array.isArray(refs)||refs.length<2||refs.length>6)fail('range','builds')
   const plan=terms(o),list=refs.map(find),results=[];plan.foeLevel??=list[0].level
   for(const [i,b] of list.entries())results.push(await fight(b,plan,{signal:o.signal,onProgress:x=>o.onProgress?.((i+x)/list.length)}))
   const best={}
   for(const [k,way] of Object.entries(better)){
    const v=results.map(r=>r[k]==null?-Infinity:r[k]*way),top=Math.max(...v)
    best[k]=top===-Infinity||v.every(x=>x===top)?[]:v.flatMap((x,i)=>x===top?[i]:[])
   }
   return {builds:list.map(({id,name,level})=>({id,name,level})),terms:plan,results,best}
  })
 }
})()
