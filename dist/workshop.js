// CORE-05. The workshop: developer commands for a copy of the hero. No interface here, see docs/DEVELOPER_API.md.
// The file is tagged data-dev in index.html: the page adds it only for ?journey=N&lab=1, a release build leaves it out.
;(()=>{
 if(!crossing?.lab)return
 const listeners=new Set(),off=()=>({god:false,profile:lootDefault,amount:1,minQuality:0})
 const messages={
  dead:'Герой лежить. Зачекай на повернення в табір.',blocked:'Копію героя не вдалося прочитати. Створи її знову.',
  storage:'Не вдалося зберегти. Зміну скасовано.',range:'Значення поза дозволеними межами.',unknown:'Немає такого варіанта.',
  empty:'Нічого не вибрано.',arena:'Не вдалося завантажити код гри для симуляції.',shelf:'Збережені білди пошкоджено. Їх можна лише очистити.',stopped:'Симуляцію зупинено.',item:'Така річ неможлива.',belt:survivalReasons.beltSmall
 }
 const fail=(code,field)=>{throw Object.assign(Error(messages[code]||code),{code,field})}
 const whole=(n,a,b,field)=>Number.isInteger(n)&&n>=a&&n<=b?n:fail('range',field)
 const own=(list,key,field)=>Object.hasOwn(list,key)?key:fail('unknown',field)
 const allPoints=()=>3*(s.lv-1),spent=()=>s.a.reduce((a,b)=>a+b,0)

 // Settings live inside the copy, so a reload or a change of place keeps them.
 function apply(){
  const w=s.workshop
  Object.assign(lootSettings,{profile:w.profile,amount:w.amount,minQuality:w.minQuality})
 }
 function read(){
  const w={...off(),...(s.workshop&&typeof s.workshop==='object'?s.workshop:{})}
  const sound=Object.hasOwn(lootProfiles,w.profile)&&typeof w.god==='boolean'&&w.amount>=0&&w.amount<=20&&[0,1,2,3,4,5].includes(w.minQuality)
  s.workshop=sound?w:off();apply()
 }
 function status(){
  const v=calc()
  return {active:true,slot:crossing.journey,saved:!saveIssue&&!journeyFailed,
   hero:{level:s.lv,xp:s.xp,gold:s.gold,attributes:s.a.slice(),points:s.points,overspent:Math.max(0,spent()-allPoints()),
    skills:{...s.skills},skillPlaces:choices(),skillPoints:practice(),hp:hero.hp,dead:!!hero.dead,difficulty:s.difficulty||0},
   stats:{...v},gear:s.eq.map(o=>o&&{...o}),
   inventory:{bag:s.bag.length,drops:pendingDrops.length,storage:s.storage.length},
   workshop:{...s.workshop}}
 }
 // Every command is a transaction: the change is saved whole or taken back whole.
 function command(name,run){
  return (...args)=>{
   const say=(code,extra)=>({ok:false,command:name,code,message:messages[code]||messages.item,...extra})
   if(journeyFailed)return say('blocked')
   if(hero.dead)return say('dead')
   const picture=()=>JSON.stringify([{...s,pendingDrops:undefined},pendingDrops]),before=picture(),hp=hero.hp
   const back=()=>{
    if(picture()===before)return
    const [old,drops]=JSON.parse(before)
    s=old;pendingDrops.splice(0,pendingDrops.length,...drops);groundDrops.clear();hero.hp=hp;read()
    for(const u of mobs)fitFoe(u)
    refreshDrops()
   }
   let result
   try{result=run(...args)||{}}
   catch(e){back();if(!e.code)throw e;return say(e.code,{field:e.field,...(messages[e.code]?{}:{code:'item',field:e.code})})}
   hero.hp=Math.min(hero.hp,calc().hp)
   // Open game panels keep row numbers. They must not act on the new contents.
   offer=null;loot=null;allocation=null;repairQuote=null;pendingTraining=null;saleRows.clear()
   if(save()===false){const issue=saveIssue;back();return say('storage',{detail:issue})}
   refreshDrops()
   const answer={ok:true,command:name,...result,state:status()}
   for(const f of listeners)f(answer)
   return answer
  }
 }
 function put(items,to){
  if(to==='hero')for(const o of items)if(o.j===6&&beltRefusal(o))throw Object.assign(Error(survivalReasons[beltRefusal(o)]),{code:'belt'})
  const placed={bag:0,drops:0,hero:0}
  for(const o of items){
   if(to==='hero'){
    const old=s.eq[o.j];s.eq[o.j]=o;placed.hero++;if(o.j===6)fitCells()
    if(old)(s.bag.length<36?s.bag:pendingDrops).push(old)
   }else if(to==='bag'&&s.bag.length<36){s.bag.push(o);placed.bag++}
   else{pendingDrops.push(o);placed.drops++}
  }
  return placed
 }
 const place=to=>['bag','drops','hero'].includes(to)?to:fail('unknown','to')
 const random=seed=>seed==null?rand:lootSeed(seed)
 const fits=()=>s.eq.flatMap((o,j)=>o&&!allows(o)?[j]:[])

 const api={
  version:1,active:true,status,
  setLevel:command('setLevel',n=>{
   s.lv=whole(n,1,rules.cap,'level');s.xp=0
   if(spent()>allPoints())s.a=[0,0,0,0,0,0]
   s.points=allPoints()-spent()
   if(choices()<0||practice()<0)s.skills={}
   for(const u of mobs)fitFoe(u)
   clearRubble();hero.hp=calc().hp
   return {tooHigh:fits()}
  }),
  addGold:command('addGold',n=>{
   whole(n,-1e9,1e9,'gold');s.gold=clamp(s.gold+n,0,1e9)
  }),
  setAttributes:command('setAttributes',list=>{
   if(!Array.isArray(list)||list.length!==6)fail('range','attributes')
   list.forEach((n,i)=>whole(n,0,999,i))
   s.a=list.slice();s.points=Math.max(0,allPoints()-spent())
   return {tooHigh:fits()}
  }),
  resetAttributes:command('resetAttributes',()=>{s.a=[0,0,0,0,0,0];s.points=allPoints();return {tooHigh:fits()}}),
  setSkills:command('setSkills',list=>{
   if(!list||typeof list!=='object'||Array.isArray(list))fail('range','skills')
   for(const [id,n] of Object.entries(list)){own(training,id,'skill');whole(n,1,100,id)}
   s.skills={...list}
  }),
  resetSkills:command('resetSkills',()=>{s.skills={};delete s.starter}),
  makeItem:command('makeItem',(spec={},{seed,to='bag',count=1}={})=>{
   place(to);whole(count,1,100,'count')
   const r=random(seed),items=Array.from({length:count},()=>generateItem(spec,r))
   return {placed:put(items,to),items:items.map(o=>({...o,title:title(o)}))}
  }),
  giveSet:command('giveSet',(id,{seed,to='bag',weapon='axe',...spec}={})=>{
   place(to);whole(id,0,collections.length-1,'set')
   const r=random(seed),items=[0,1,2,3,4,5].map(slot=>generateItem({...spec,slot,quality:4,set:id,...(slot?{}:{weapon})},r))
   return {placed:put(items,to),items:items.map(o=>({...o,title:title(o)}))}
  }),
  // Straight into the free cells of the belt, whatever the level of the hero.
  givePotions:command('givePotions',(type,count=1)=>{
   own(potionKinds,type,'potion');whole(count,1,16,'count')
   return {placed:addPotions(type,count,'workshop')}
  }),
  repairAll:command('repairAll',()=>{
   let count=0
   for(const o of [...s.eq,...s.bag,...s.storage,...pendingDrops])if(o&&(o.wear||o.wearCarry)){delete o.wear;delete o.wearCarry;count++}
   return {count}
  }),
  setGod:command('setGod',on=>{if(typeof on!=='boolean')fail('range','god');s.workshop.god=on}),
  setLoot:command('setLoot',({amount,minQuality,profile}={})=>{
   if(amount==null&&minQuality==null&&profile==null)fail('empty')
   if(amount!=null&&!(typeof amount==='number'&&amount>=0&&amount<=20))fail('range','amount')
   if(minQuality!=null)whole(minQuality,0,5,'minQuality')
   if(profile!=null)own(lootProfiles,profile,'profile')
   Object.assign(s.workshop,amount!=null&&{amount},minQuality!=null&&{minQuality},profile!=null&&{profile});apply()
  }),
  setProfile:profile=>api.setLoot({profile:profile??''}),
  clearInventory:command('clearInventory',({bag=true,drops=true,storage=false,gear=false,keepProtected=true}={})=>{
   const stays=o=>keepProtected&&o?.protected,size=()=>s.bag.length+pendingDrops.length+s.storage.length+s.eq.filter(Boolean).length,had=size()
   if(bag)s.bag=s.bag.filter(stays)
   if(storage)s.storage=s.storage.filter(stays)
   if(drops){pendingDrops.splice(0,pendingDrops.length,...pendingDrops.filter(stays));groundDrops.clear()}
   if(gear){s.eq=s.eq.map(o=>stays(o)?o:null);if(!s.eq[6]){s.potions=[];fitCells()}}
   return {count:had-size()}
  }),
  // What a form may offer: every list and limit comes from the game itself.
  catalog(){
   const affix=list=>list.map(([name,stat,value,slotsOf,qualities],id)=>({id,name,stat,value,slots:slotsOf.slice(),...(qualities?{qualities:qualities.slice()}:{})}))
   return {
    limits:{level:[1,rules.cap],ilvl:[1,100],attribute:[0,999],skill:[1,100],wear:[0,100],plus:[0,forgeCap({level:rules.cap})],amount:[0,20],minQuality:[0,5],count:[1,100],gold:[0,1e9]},
    attributes:attr.map((name,id)=>({id,name,about:desc[id]})),
    skills:Object.entries(training).map(([id,[name,about]])=>({id,name,about})),
    slots:slots.slice(0,6).map((name,id)=>({id,name})),
    belts:Object.entries(beltKinds).map(([id,b])=>({id,...b})),potions:Object.entries(potionKinds).map(([id,p])=>({id,...p})),
    qualities:tiers.map((name,id)=>({id,name,color:colors[id],prefix:id>0&&id<5,suffix:id>1&&id<5,set:id===4,unique:id===5})),
    weapons:[{id:'axe',name:'Сокира'},{id:'sword',name:'Меч'}],
    prefixes:affix(prefix),suffixes:affix(suffix),
    sets:collections.map((set,id)=>({id,name:set.name,bonuses:bonuses(id).map(([stat,value,text],i)=>({pieces:2*(i+1),stat,value,text}))})),
    uniques:Object.entries(uniques).map(([id,u])=>({id,name:title({j:u.slot,q:5,storm:u.storm,...(u.traits?{relic:id}:{})}),slot:u.slot,only:u.only||null})),
    profiles:Object.entries(lootProfiles).map(([id,p])=>({id,name:p.name})),
    difficulties:challenge.map(({name},id)=>({id,name}))
   }
  },
  onChange(f){listeners.add(f);return ()=>listeners.delete(f)},
  // A fresh copy of the real hero. The page reloads.
  resetCopy(){
   drop();location.reload();return {ok:true,command:'resetCopy'}
  },
  // Back to the title screen. The copy waits for the next visit unless it is thrown away.
  leave({discard=false}={}){
   if(discard)drop()
   else if(!journeyFailed&&save()===false)return {ok:false,command:'leave',code:'storage',message:messages.storage,detail:saveIssue}
   location.assign(location.pathname);return {ok:true,command:'leave'}
  }
 }
 // Once the keys are gone the page can no longer write: save() sees that the slot is not its own.
 function drop(){
  delete localStorage[journeyKey];delete localStorage[journeySpace+'.copy.'+crossing.journey]
  journeyRaw=undefined;journeyFailed=true
 }

 read()
 // An immortal hero still feels every blow: damage, wear and healing stay honest, only the last point of health is kept.
 const strikeHome=hit
 hit=(a,b,n,...rest)=>{
  if(b===hero&&s.workshop.god&&n>=hero.hp)hero.hp=n+1
  return strikeHome(a,b,n,...rest)
 }
 // For the other developer files, not for an interface.
 Object.defineProperty(api,'parts',{value:{command,fail,whole,own}})
 globalThis.workshop=api
 if(!journeyFailed)save()
 say('Майстерня · тестова копія героя')
})()
