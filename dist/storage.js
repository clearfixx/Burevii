// CORE-14A. The only file that knows where the heroes are kept. Loaded by the title screen and by the game. docs/SAVE_STORAGE.md
// A shelf keeps texts under names. What every shelf promises: calls take effect one after another, each one whole,
// so after a crash a beginning of them is found. flush() resolves when everything so far is on the disk, if the shelf can know it.
// IndexedDB and files answer later than the game can wait: a memory stands in front of them, storage-db.js and tools/saves/shelves.cjs.
// Such a shelf says later: true and has reload(), refuses(key) and onTrouble(f) besides.
const browserShelf={
 get:key=>localStorage[key]??null,
 set(key,text){localStorage[key]=text},
 remove(key){delete localStorage[key]},
 keys:()=>Object.keys(localStorage),
 flush:()=>Promise.resolve()
}
let shelf=globalThis.bureviiShelf||browserShelf
const useShelf=other=>{shelf=other}
// Before the page goes away. If the last save has not reached the disk, the page stays.
const afterSaving=(go,stay=()=>{})=>{if(shelf.later)shelf.flush().then(go,stay);else go()}
const shelfIsFull=e=>['QuotaExceededError','NS_ERROR_DOM_QUOTA_REACHED'].includes(e?.name)
// A short fingerprint of a text. It finds torn and damaged records; it is no protection from a player who edits his own save.
function sealOf(text){
 const mix=Math.imul,size=text.length;let a=0xdeadbeef,b=0x41c6ce57
 for(let i=0;i<size;i++){const c=text.charCodeAt(i);a=mix(a^c,2654435761);b=mix(b^c,1597334677)}
 a=mix(a^a>>>16,2246822507)^mix(b^b>>>13,3266489909);b=mix(b^b>>>16,2246822507)^mix(a^a>>>13,3266489909)
 return (4294967296*(2097151&b)+(a>>>0)).toString(36)
}
// CORE-14F. Who may write. Two walls, because neither is enough alone.
// 1. A claim: the browser gives the slot to one open journey and takes it back by itself when the page dies. The newest journey
//    asks the older one to save and to step aside; one that does not answer is put aside by force.
// 2. A note beside the hero, for the length of one write: lock.N. Whoever finds it writes and deletes nothing. It also works where
//    there are no claims. A note left by a dead page is void after lockLife, or at once for the holder of the claim.
const lockLife=10000,slotClaim=n=>'burevii.hero.'+n
// Gives a claim, or null where the browser has none. claim.lost: another journey has the slot now. claim.onleave: the last chance to save.
async function claimJourney(n,patience=1500){
 const locks=globalThis.navigator?.locks;if(!locks||!globalThis.BroadcastChannel)return null
 const claim={held:false,lost:false,onleave:null},talk=new BroadcastChannel(slotClaim(n))
 const ask=options=>new Promise((ok,no)=>locks.request(slotClaim(n),options,lock=>{
  if(!lock)return ok(false)
  claim.held=true;ok(true);return new Promise(free=>claim.leave=()=>{claim.held=false;claim.lost=true;free()})
 }).catch(e=>{if(claim.held){claim.held=false;claim.lost=true}no(e)}))
 try{
  if(!await ask({ifAvailable:true})){
   talk.postMessage('leave')
   const limit=new AbortController,timer=setTimeout(()=>limit.abort(),patience)
   const got=await ask({signal:limit.signal}).catch(()=>false);clearTimeout(timer)
   if(!got)await ask({steal:true})
  }
 }catch{return null}
 talk.onmessage=async e=>{if(e.data!=='leave'||!claim.held)return;try{await claim.onleave?.()}catch{}claim.leave()}
 return claim
}
// A deed of the title screen with one slot: deleting, or bringing a hero in. false: the hero is being played in another tab.
async function withSlot(n,deed){
 const locks=globalThis.navigator?.locks
 if(!locks&&!shelf.later)return deed(),true
 const run=async()=>{if(shelf.later)await shelf.reload();await deed();if(shelf.later)await shelf.flush();return true}
 return locks?locks.request(slotClaim(n),{ifAvailable:true},lock=>lock?run():false):run()
}
let writers=0
// CORE-14B. One hero on the shelf. space: bur for real heroes, bur.lab for the copies of the test mode. n: 1…6 or legacy.
//  hero.N  the newest generation: the whole hero, the last things of the loot queue and the list of its parts
//  copy.N  the generation before it
//  part.N.…  a hundred things of the queue. A written part is never changed; both generations may point at it
//  before.N  the hero as he was before his record changed its format
//  broken.N  a damaged record that the copy has replaced
//  lock.N  somebody is writing right now
// Writing hero.N is the one moment when the new generation becomes real: gold, bag, queue and quests change together or not at all.
const partSize=100,partText=c=>JSON.stringify(c.items.map(namedThing))
function heroStorage(space='bur',on=shelf){
 const name=kind=>n=>space+'.'+kind+'.'+n,mainKey=name('hero'),copyKey=name('copy'),beforeKey=name('before'),brokenKey=name('broken'),lockKey=name('lock')
 const partKey=(n,id)=>space+'.part.'+n+'.'+id
 // The very first format has one hero, outside the slots. It is only read.
 const firstKey=n=>n==='legacy'&&space==='bur'?'bur1':null
 const keysOf=n=>[copyKey(n),...(firstKey(n)?[firstKey(n)]:[]),mainKey(n)]
 // Takes the note and gives its text, or null if somebody else is writing. sure: a claim says that there is nobody else.
 const noteIsFresh=text=>{const age=Date.now()-Number(text.split(' ')[0]);return age>-1000&&age<lockLife}
 function takeNote(n,sure){
  const other=on.get(lockKey(n));if(other!=null&&!sure&&noteIsFresh(other))return null
  const note=Date.now()+' '+(globalThis.crypto?.getRandomValues?.(new Uint32Array(2)).join('')??(globalThis.performance?.now()??0)+'-'+ ++writers)
  on.set(lockKey(n),note);return on.get(lockKey(n))===note?note:null
 }
 const dropNote=(n,note)=>{if(on.get(lockKey(n))===note)on.remove(lockKey(n))}
 const partsOf=n=>on.keys().filter(key=>key.startsWith(partKey(n,'')))
 // One record. state: none, good, partial (the hero is whole, a part of his queue is not), newer or broken.
 // light leaves the queue unread and only checks that its parts are whole: for lists of heroes.
 function look(n,key,{lab=false,light=false}={}){
  let text
  try{
   text=on.get(key)
   if(text==null)return {state:'none',text}
   const hero=decodeHeroData(text),format=hero.v
   if(isNewer(hero))return {state:'newer',text}
   const ids=[],chunks=[],bad=[];let gen=0,lost=0
   if(format>2){
    const [,seal]=/,"seal":"(\w+)"\}$/.exec(text)||[],body=text.slice(0,-(seal||'').length-11)+'}'
    if(!seal||sealOf(body)!==seal)throw Error()
    for(const [id,count] of hero.parts){
     ids.push(id);const own=on.get(partKey(n,id))
     try{
      if(own==null||!id.endsWith('-'+sealOf(own)))throw Error()
      if(light)continue
      const items=decodeHeroData(own);if(items.length!==count)throw Error()
      chunks.push({id,items})
     }catch{lost+=count;bad.push(own)}
    }
    gen=hero.gen;hero.pendingDrops=[...chunks.flatMap(c=>c.items),...hero.pendingDrops]
    delete hero.gen;delete hero.parts;delete hero.seal
   }
   return {state:lost?'partial':'good',hero:validateHero(strictNames(hero),false,lab),text,format,gen,ids,chunks,lost,bad}
  }catch(e){return {state:e.newer?'newer':'broken',text}} // a thing this game has never heard of is no damage
 }
 // state: empty, good, first (a hero of the very first format), recovered (from the older generation), partial, newer or broken.
 function read(n,lab=false,light=false){
  const how={lab,light},main=look(n,mainKey(n),how)
  if(main.state==='good'||main.state==='newer')return main
  const copy=look(n,copyKey(n),how)
  if(copy.state==='newer')return {state:'newer',text:main.text}
  const from=(x,state)=>({...x,state,text:main.text,spoiled:main.state==='none'?null:[main.text,...main.bad||[]]})
  // Without the newest record the older one is simply the hero. A damaged one is reported.
  if(copy.state==='good')return from(copy,main.state==='none'?'good':'recovered')
  if(main.state==='partial')return from(main,'partial')
  if(copy.state==='partial')return from(copy,'partial')
  // Cut off while the format was changing: no newer generation has ever been whole.
  if(main.state==='broken'&&copy.state==='none'){const before=look(n,beforeKey(n),how);if(before.state==='good')return from(before,'recovered')}
  if(main.state!=='none'||copy.state!=='none')return {state:'broken',text:main.text}
  const old=firstKey(n)&&on.get(firstKey(n))
  if(old==null)return {state:'empty',text:main.text}
  try{return {state:'first',hero:validateHero(decodeHeroData(old),true,lab),text:main.text}}catch{return {state:'broken'}}
 }
 // One open journey. found: what read() gave. It never writes over a record it has not read or written itself.
 // claim: what claimJourney() gave, if anything.
 function session(n,found,claim=null){
  let note,text=found.text,said,gen=found.gen||0,first=true,old=false,spoiled=found.spoiled
  // May the newest record become the older generation? Not if it is damaged or still of an older format.
  let sound=found.state==='good'&&text!=null&&found.format===heroFormat
  if(sound)said=text.replace(/,"gen":\d+,"seal":"\w+"\}$/,'}')
  // A hero of an older format keeps that record aside before the first new one.
  let aside=found.state==='good'&&text!=null&&found.format<heroFormat?text:null
  let mainIds=found.ids||[],copyIds=look(n,copyKey(n),{light:true}).ids||[],home
  // The record kept aside may be one of format 3, whose queue lies in parts as well.
  const idsAside=text=>{try{return JSON.parse(text)?.parts?.map(p=>p[0])||[]}catch{return []}}
  let asideIds=idsAside(aside??on.get(beforeKey(n)))
  const onShelf=new Set([...mainIds,...copyIds,...asideIds])
  const settle=chunks=>{home=new WeakMap;for(const c of chunks)home.set(c.items[0],c)}
  settle(found.chunks||[])
  // Parts that are still the same stay. The rest is cut anew; the last things travel in the record of the hero.
  function arrange(queue,careful){
   const chunks=[],loose=[]
   const put=c=>{const last=chunks.at(-1);if(last&&last.items.length+c.items.length<=partSize)c={items:[...chunks.pop().items,...c.items]};chunks.push(c)}
   const cut=least=>{while(loose.length>=least)put({items:loose.splice(0,partSize)})}
   for(let i=0;i<queue.length;){
    const c=home.get(queue[i])
    if(c&&c.items.every((o,k)=>queue[i+k]===o)&&(!careful||c.id.endsWith('-'+sealOf(partText(c))))){cut(1);put(c);i+=c.items.length}
    else loose.push(queue[i++])
   }
   cut(partSize)
   return {chunks,tail:loose}
  }
  // The last look before the hero himself: the slot is still ours and nobody has written since.
  function still(){if(claim?.lost||on.get(lockKey(n))!==note||on.get(mainKey(n))!==text)throw Object.assign(Error('elsewhere'),{elsewhere:true})}
  // Only under the note: what nobody points at is then a leftover, not the unfinished work of another tab.
  function tidy(){
   if(first)for(const key of partsOf(n))onShelf.add(key.slice(partKey(n,'').length))
   const needed=new Set([...mainIds,...copyIds,...asideIds])
   for(const id of onShelf)if(!needed.has(id)){on.remove(partKey(n,id));onShelf.delete(id)}
  }
  // No room for two records, and so no safe way to the new format: the hero stays in the old one until he is opened again.
  function saveOld(hero){
   const next=JSON.stringify({...withThings(hero,oldThing),v:2})
   still()
   try{on.set(mainKey(n),next)}
   catch(e){
    const copy=on.get(copyKey(n));if(!shelfIsFull(e)||copy==null)throw e
    on.remove(copyKey(n))
    try{on.set(mainKey(n),next)}catch(e){try{on.set(copyKey(n),copy)}catch{}throw e}
   }
   text=next;old=true;me.copied=false
  }
  // A full shelf has no room even for the note. Then older texts go first, as they would a moment later.
  function noteWithRoom(){
   const taken=[],had=copyIds
   for(const key of [null,brokenKey(n),beforeKey(n),copyKey(n)])try{
    if(key){const was=on.get(key);if(was==null||on.get(lockKey(n))!=null)continue;taken.push([key,was]);on.remove(key);if(key===copyKey(n))copyIds=[]}
    return takeNote(n,claim?.held)
   }catch(e){if(!shelfIsFull(e))throw e}
   for(const [key,was] of taken.reverse())try{on.set(key,was);if(key===copyKey(n))copyIds=had}catch{}
   throw Error()
  }
  function saveNew(hero,careful){
   const {pendingDrops=[],...rest}=hero,{chunks,tail}=arrange(pendingDrops,careful||first),fresh=[]
   for(const c of chunks)if(!c.id){const own=partText(c);c.id=(gen+1).toString(36)+'-'+fresh.length+'-'+sealOf(own);fresh.push([partKey(n,c.id),own])}
   const all=JSON.stringify({...withThings({...rest,pendingDrops:tail},namedThing),v:heroFormat,parts:chunks.map(c=>[c.id,c.items.length])})
   if(sound&&all===said)return // the same hero at the same moment
   const body=all.slice(0,-1)+',"gen":'+(gen+1)+'}',next=body.slice(0,-1)+',"seal":"'+sealOf(body)+'"}',had=copyIds,taken=[]
   if(spoiled){try{on.set(brokenKey(n),JSON.stringify(spoiled))}catch{}spoiled=null}
   // Out of room, what is older gives way to the hero himself; the newest record stays on the shelf meanwhile.
   const give=aside!=null?['copy']:['before','copy'];let withCopy=sound
   for(;;)try{
    if(aside!=null)on.set(beforeKey(n),aside)
    for(const [key,own] of fresh)on.set(key,own)
    // A shelf that refuses only the copy must not stop the hero.
    still()
    if(withCopy)try{on.set(copyKey(n),text);copyIds=mainIds}catch(e){if(shelfIsFull(e))throw e}
    still()
    on.set(mainKey(n),next)
    if(on.get(mainKey(n))!==next)throw Error()
    // Browsers without claims keep no promise between two processes: whatever was swept meanwhile is put back.
    for(const [key,own] of fresh)if(on.get(key)==null)on.set(key,own)
    break
   }catch(e){
    if(e.elsewhere&&on.get(lockKey(n))!==note)throw e // not our slot any more: nothing here is ours to clean
    for(const [key] of fresh)on.remove(key)
    const what=shelfIsFull(e)&&text!=null?give.shift():null
    const keys=what==='before'?[beforeKey(n),brokenKey(n),...asideIds.filter(id=>!mainIds.includes(id)&&!copyIds.includes(id)).map(id=>partKey(n,id))]:what?[copyKey(n),...copyIds.filter(id=>!mainIds.includes(id)&&!asideIds.includes(id)).map(id=>partKey(n,id))]:[]
    if(!what){
     // It did not help: everything returns to its place.
     for(const [key,was] of taken.reverse())try{on.set(key,was);if(key===copyKey(n))copyIds=had}catch{}
     if(aside!=null){on.remove(beforeKey(n));if(shelfIsFull(e))return saveOld(hero)}
     throw e
    }
    for(const key of keys){const was=on.get(key);if(was!=null){taken.push([key,was]);on.remove(key)}}
    if(what==='copy'){copyIds=[];withCopy=false}
    if(what==='before')asideIds=[]
   }
   text=next;said=all;gen++;mainIds=chunks.map(c=>c.id);
   // The very first record has nothing before it: it is its own copy.
   if(give.includes('copy')&&on.get(copyKey(n))==null)try{on.set(copyKey(n),next);copyIds=mainIds}catch{}
   me.copied=on.get(copyKey(n))!=null
   for(const id of mainIds)onShelf.add(id)
   tidy();settle(chunks);sound=true;aside=null;first=false
  }
  const me={
   copied:true,
   // The things of the queue that the next record will write anew. The others have been checked and lie in their parts.
   loose(queue,careful=false){const {chunks,tail}=arrange(queue,careful||first||old);return [...chunks.filter(c=>!c.id).flatMap(c=>c.items),...tail]},
   // Gives null, or why nothing was written: elsewhere, busy (another tab is writing this moment, ask again) or storage. The previous generation is whole in both cases.
   // careful: things of the queue may have changed in place. The first record of a session is always careful.
   save(hero,careful=false){
    note=null
    try{
     if(claim?.lost||on.refuses?.(mainKey(n))||on.get(mainKey(n))!==text)return 'elsewhere'
     note=noteWithRoom();if(!note)return 'busy'
     // What was true before the note may have changed while it was being written.
     still();old?saveOld(hero):saveNew(hero,careful);return null
    }catch(e){return e.elsewhere?'elsewhere':'storage'}
    finally{try{if(note)dropNote(n,note)}catch{}}
   }
  }
  return me
 }
 const whole=(n,key)=>{const x=look(n,key);if(x.state!=='good')throw Error();return x.hero}
 const vacant=n=>on.get(mainKey(n))==null&&on.get(copyKey(n))==null
 return {
  read,session,vacant,
  // The generation before the newest, and the hero before his format changed.
  readCopy:n=>whole(n,copyKey(n)),readBefore:n=>whole(n,beforeKey(n)),
  // A hero from a file takes a free place, whole or not at all.
  create(n,hero){if(!vacant(n)||session(n,{state:'empty',text:null}).save(hero))throw Error()},
  // Every text of a slot, for carrying him to another shelf.
  everything(n){return [...new Set([...keysOf(n),beforeKey(n),brokenKey(n),...partsOf(n)])].map(key=>[key,on.get(key)]).filter(r=>r[1]!=null).sort((a,b)=>a[0]<b[0]?-1:1)},
  // To notice that a slot has changed between a question and the answer.
  marks(n){try{return keysOf(n).map(on.get)}catch{return null}},
  // The newest record goes last but for its parts: if this stops halfway, the hero is still there, or there is none.
  // False: somebody is writing him at this moment, and nothing was deleted.
  remove(n){
   let note=null;try{note=takeNote(n)}catch(e){if(!shelfIsFull(e))throw e;on.remove(beforeKey(n));on.remove(brokenKey(n));on.remove(copyKey(n));note=takeNote(n)}
   if(!note)return false
   try{for(const key of [beforeKey(n),brokenKey(n),...keysOf(n),...partsOf(n)])on.remove(key)}finally{dropNote(n,note)}
   return true
  }
 }
}
// Settings and the single hero of the old test pages: a name and a value.
const readNote=key=>{try{return JSON.parse(shelf.get(key)||'null')}catch{return null}}
const writeNote=(key,value)=>shelf.set(key,JSON.stringify(value))
