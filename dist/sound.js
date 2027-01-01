// One Web Audio graph per page. No device, fetch or decoding until opt-in.
function installSound(host){
 const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
 if(!Audio||!host)return
 const button=document.createElement('button')
 host.append(button)
 button.id='soundSwitch'
 let context,master,loading,enabled=false,ready=false,distance=0,foot=0,lastHit=-1
 const channels={}
 function volume(key){
   const value=globalThis.bureviiPrefs?.[key]
   return Number.isFinite(value)?Math.min(1,Math.max(0,value/100)):key==='volume'?.7:1
 }
 const buffers={},beds={},voices=new Set()
 const calls=new WeakMap()
 let nextCall=0
 const muted=()=>!enabled||globalThis.loop?.blocked||document.hidden||!!(crossing?.journey&&crossing.menuOpen)
 const cues={coin:.32,chest:.47,forge:.52,level:.46,cleave:.32,whirl:.42}
 function cue(key,delay=0){
   if(!ready||muted()||!cues[key]||voices.size>=10)return
   source(key,cues[key],1,false,delay)
 }
 function icon(){
   const label=enabled?'Вимкнути звук':'Увімкнути звук'
   button.title=label
   button.setAttribute('aria-label',label)
   button.setAttribute('aria-pressed',String(enabled))
   button.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3Z"/><path d="'+(enabled?'M16 9q3 3 0 6M19 6q6 6 0 12':'M17 10l5 5m0-5-5 5')+'"/></svg>'
 }
 // Both renderers project positive world X to the right. Keep nearby impacts
 // audible in both ears and avoid a hard flip when a foe crosses the hero.
 function direction(actor){
   if(!actor)return 0
   const x=actor.x-hero.x,y=actor.y-hero.y
   return .72*x/Math.max(48,D(x,y))
 }
 function source(key,gain,rate,loop=false,delay=0,pan=0){
   const node=context.createBufferSource(),level=context.createGain()
   node.buffer=buffers[key];node.loop=loop;node.playbackRate.value=rate
   const panner=pan?context.createStereoPanner?.():null
   if(panner){
     panner.pan.value=pan
     node.connect(panner)
     panner.connect(level)
   }else node.connect(level)
   level.gain.value=gain
   level.connect(loop?channels.ambience:channels.effects)
   if(!loop){
     voices.add(node)
     node.onended=()=>{voices.delete(node);node.disconnect();panner?.disconnect();level.disconnect()}
   }
   node.start(context.currentTime+delay)
   return level.gain
 }
 function mix(){
   if(!ready)return
   const cave=!!world.halls,storm=crossing?.mode==='snow'
   let near=0
   if(world.id===0&&!cave){
     let distance=D(hero.x,hero.y-158)
     if(crossing?.fire)distance=Math.min(distance,D(hero.x-crossing.fire[0],hero.y-crossing.fire[1]))
     near=Math.max(0,1-distance/185)
   }
   const water=!cave&&world.river?Math.max(0,1-Math.abs(hero.y-(world.river.section?.(hero.x)?.y??world.river.y))/195):0
   const target={wind:cave?0:storm?.37:.16,river:water*water*(storm?.22:.36),fire:near*near*.82,cave:cave?.69:0}
   for(const k in beds)if(beds[k].last!==target[k]){
     beds[k].gain.setTargetAtTime(target[k],context.currentTime,.19)
     beds[k].last=target[k]
   }
 }
 async function loadBank(){
   const response=await fetch('audio-bank.json')
   if(!response.ok)throw Error('Audio bank')
   const data=await response.json()
   await Promise.all(Object.keys(data).map(async key=>{
     const bytes=Uint8Array.from(atob(data[key]),ch=>ch.charCodeAt(0))
     buffers[key]=await context.decodeAudioData(bytes.buffer)
   }))
   for(const k of ['wind','fire','cave','river'])beds[k]={gain:source(k,0,1,true)}
   ready=true;mix()
 }
 async function sync(){
   if(!context)return
   if(muted()){
     master.gain.value=0
     for(const v of voices)v.stop()
     await context.suspend()
     return
   }
   await context.resume()
   if(!muted()){
     for(const key in channels)channels[key].gain.value=volume(key)
     master.gain.value=volume('volume')
     mix()
   }
 }
 function failure(){
   enabled=false;icon()
   if(master)master.gain.value=0
   say('Звук недоступний')
 }
 button.onclick=async()=>{
   enabled=!enabled;icon()
   try{
     if(!context){
       context=new Audio()
       master=context.createGain();master.connect(context.destination)
       for(const key of ['ambience','effects']){
         channels[key]=context.createGain()
         channels[key].connect(master)
       }
     }
     await sync()
     if(enabled&&!ready){
       loading??=loadBank().finally(()=>{loading=null})
       await loading
     }
   }catch{failure()}
 }
 const refresh=()=>sync().catch(failure)
 document.addEventListener('visibilitychange',refresh)
 icon()
 return {
   cue,refresh,
   enemy(foe){
     if(!ready||muted()||voices.size>=6||time<nextCall||time<(calls.get(foe)||0))return
     const key=foe.pack||foe.name==='Іклан'?'wolf':foe.kind==='mage'?'troll':foe.name==='Ведмідь'?'bear':foe.kind
     if(!['wolf','bear','goblin','troll'].includes(key))return
     const range=D(foe.x-hero.x,foe.y-hero.y)
     if(range>155)return
     const pitch=foe.raiser?.8:foe.leader?.86:foe.thief?1.12:1
     source(key,.38*(1-range/240),pitch,false,0,direction(foe))
     calls.set(foe,time+7)
     nextCall=time+2.6
   },
   move(length){
     if(!ready||muted())return
     mix()
     if(!hero.walk||hero.dead||length>25)return
     distance+=length
     if(distance<22)return
     distance%=22
     const bridge=world.river&&Math.abs(hero.y-world.river.y)<=river.half+4&&
       world.river.crossings.some(([x,width])=>Math.abs(hero.x-x)<=width)
     const key=world.halls?'stone':bridge?'wood':'step'
     source(key,key==='stone'?.32:key==='wood'?.19:.21,.94+(foot++%2)*.07)
   },
   strike(target,crit,blocked,attacker){
     if(!ready||muted()||voices.size>=8)return
     const d=D(hero.x-target.x,hero.y-target.y)
     if(d>300)return
     const gain=(crit?.65:blocked?.45:.42)*(1-d/360)
     const stacked=time-lastHit<.055
     lastHit=time
     source(blocked?'block':'hit',gain*(stacked?.45:1),blocked?1.04:crit?.78:target===hero?.91:1,false,0,direction(target===hero?attacker:target))
   },
   transition(){distance=0;nextCall=0;mix()}
 }
}
