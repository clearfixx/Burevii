// CORE-14A. The only file that knows where the heroes are kept. Loaded by the title screen and by the game. docs/SAVE_STORAGE.md
// A shelf keeps texts under names. What every shelf promises: calls take effect one after another, each one whole,
// so after a crash a beginning of them is found. flush() resolves when everything so far is on the disk, if the shelf can know it.
// IndexedDB and files answer later than the game can wait: tools/saves/shelves.cjs puts a memory in front of them.
const browserShelf={
 get:key=>localStorage[key]??null,
 set(key,text){localStorage[key]=text},
 remove(key){delete localStorage[key]},
 keys:()=>Object.keys(localStorage),
 flush:()=>Promise.resolve()
}
const shelf=globalThis.bureviiShelf||browserShelf
const shelfIsFull=e=>['QuotaExceededError','NS_ERROR_DOM_QUOTA_REACHED'].includes(e?.name)
// A short fingerprint of a text. It finds torn and damaged records; it is no protection from a player who edits his own save.
function sealOf(text){
 const mix=Math.imul,size=text.length;let a=0xdeadbeef,b=0x41c6ce57
 for(let i=0;i<size;i++){const c=text.charCodeAt(i);a=mix(a^c,2654435761);b=mix(b^c,1597334677)}
 a=mix(a^a>>>16,2246822507)^mix(b^b>>>13,3266489909);b=mix(b^b>>>16,2246822507)^mix(a^a>>>13,3266489909)
 return (4294967296*(2097151&b)+(a>>>0)).toString(36)
}
// CORE-14B. One hero on the shelf. space: bur for real heroes, bur.lab for the copies of the test mode. n: 1…6 or legacy.
//  hero.N  the newest generation: the whole hero, the last things of the loot queue and the list of its parts
//  copy.N  the generation before it
//  part.N.…  a hundred things of the queue. A written part is never changed; both generations may point at it
//  before.N  the hero as he was before his record changed its format
//  broken.N  a damaged record that the copy has replaced
// Writing hero.N is the one moment when the new generation becomes real: gold, bag, queue and quests change together or not at all.
const partSize=100
function heroStorage(space='bur',on=shelf){
 const name=kind=>n=>space+'.'+kind+'.'+n,mainKey=name('hero'),copyKey=name('copy'),beforeKey=name('before'),brokenKey=name('broken')
 const partKey=(n,id)=>space+'.part.'+n+'.'+id
 // The very first format has one hero, outside the slots. It is only read.
 const firstKey=n=>n==='legacy'&&space==='bur'?'bur1':null
 const keysOf=n=>[copyKey(n),...(firstKey(n)?[firstKey(n)]:[]),mainKey(n)]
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
   return {state:lost?'partial':'good',hero:validateHero(hero,false,lab),text,format,gen,ids,chunks,lost,bad}
  }catch{return {state:'broken',text}}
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
 function session(n,found){
  let text=found.text,said,gen=found.gen||0,first=true,old=false,spoiled=found.spoiled
  // May the newest record become the older generation? Not if it is damaged or still of an older format.
  let sound=found.state==='good'&&text!=null&&found.format===heroFormat
  if(sound)said=text.replace(/,"gen":\d+,"seal":"\w+"\}$/,'}')
  // A hero of an older format keeps that record aside before the first new one.
  let aside=found.state==='good'&&text!=null&&found.format<heroFormat?text:null
  let mainIds=found.ids||[],copyIds=look(n,copyKey(n),{light:true}).ids||[],home
  const onShelf=new Set([...mainIds,...copyIds])
  const settle=chunks=>{home=new WeakMap;for(const c of chunks)home.set(c.items[0],c)}
  settle(found.chunks||[])
  // Parts that are still the same stay. The rest is cut anew; the last things travel in the record of the hero.
  function arrange(queue,careful){
   const chunks=[],loose=[]
   const put=c=>{const last=chunks.at(-1);if(last&&last.items.length+c.items.length<=partSize)c={items:[...chunks.pop().items,...c.items]};chunks.push(c)}
   const cut=least=>{while(loose.length>=least)put({items:loose.splice(0,partSize)})}
   for(let i=0;i<queue.length;){
    const c=home.get(queue[i])
    if(c&&c.items.every((o,k)=>queue[i+k]===o)&&(!careful||c.id.endsWith('-'+sealOf(JSON.stringify(c.items))))){cut(1);put(c);i+=c.items.length}
    else loose.push(queue[i++])
   }
   cut(partSize)
   return {chunks,tail:loose}
  }
  function tidy(){
   if(first)for(const key of partsOf(n))onShelf.add(key.slice(partKey(n,'').length))
   const needed=new Set([...mainIds,...copyIds])
   for(const id of onShelf)if(!needed.has(id)){on.remove(partKey(n,id));onShelf.delete(id)}
  }
  // No room for two records, and so no safe way to the new format: the hero stays in the old one until he is opened again.
  function saveOld(hero){
   const next=JSON.stringify({...hero,v:2})
   try{on.set(mainKey(n),next)}
   catch(e){
    const copy=on.get(copyKey(n));if(!shelfIsFull(e)||copy==null)throw e
    on.remove(copyKey(n))
    try{on.set(mainKey(n),next)}catch(e){try{on.set(copyKey(n),copy)}catch{}throw e}
   }
   text=next;old=true;me.copied=false
  }
  function saveNew(hero,careful){
   const {pendingDrops=[],...rest}=hero,{chunks,tail}=arrange(pendingDrops,careful||first),fresh=[]
   for(const c of chunks)if(!c.id){const own=JSON.stringify(c.items);c.id=(gen+1).toString(36)+'-'+fresh.length+'-'+sealOf(own);fresh.push([partKey(n,c.id),own])}
   const all=JSON.stringify({...rest,pendingDrops:tail,v:heroFormat,parts:chunks.map(c=>[c.id,c.items.length])})
   if(sound&&all===said)return // the same hero at the same moment
   const body=all.slice(0,-1)+',"gen":'+(gen+1)+'}',next=body.slice(0,-1)+',"seal":"'+sealOf(body)+'"}',had=copyIds,taken=[]
   if(spoiled){try{on.set(brokenKey(n),JSON.stringify(spoiled))}catch{}spoiled=null}
   // Out of room, what is older gives way to the hero himself; the newest record stays on the shelf meanwhile.
   const give=aside!=null?['copy']:['before','copy'];let withCopy=sound
   for(;;)try{
    if(aside!=null)on.set(beforeKey(n),aside)
    for(const [key,own] of fresh)on.set(key,own)
    // A shelf that refuses only the copy must not stop the hero.
    if(withCopy)try{on.set(copyKey(n),text);copyIds=mainIds}catch(e){if(shelfIsFull(e))throw e}
    on.set(mainKey(n),next)
    if(on.get(mainKey(n))!==next)throw Error()
    break
   }catch(e){
    for(const [key] of fresh)on.remove(key)
    const what=shelfIsFull(e)&&text!=null?give.shift():null
    const keys=what==='before'?[beforeKey(n),brokenKey(n)]:what?[copyKey(n),...copyIds.filter(id=>!mainIds.includes(id)).map(id=>partKey(n,id))]:[]
    if(!what){
     // It did not help: everything returns to its place.
     for(const [key,was] of taken.reverse())try{on.set(key,was);if(key===copyKey(n))copyIds=had}catch{}
     if(aside!=null){on.remove(beforeKey(n));if(shelfIsFull(e))return saveOld(hero)}
     throw e
    }
    for(const key of keys){const was=on.get(key);if(was!=null){taken.push([key,was]);on.remove(key)}}
    if(what==='copy'){copyIds=[];withCopy=false}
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
   // Gives null, or why nothing was written: elsewhere or storage. The previous generation is whole in both cases.
   // careful: things of the queue may have changed in place. The first record of a session is always careful.
   save(hero,careful=false){
    try{
     if(on.get(mainKey(n))!==text)return 'elsewhere'
     old?saveOld(hero):saveNew(hero,careful);return null
    }catch{return 'storage'}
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
  // To notice that a slot has changed between a question and the answer.
  marks(n){try{return keysOf(n).map(on.get)}catch{return null}},
  // The older generation goes first: if this stops halfway, the newest hero is still there, or there is none.
  remove(n){for(const key of [...keysOf(n),beforeKey(n),brokenKey(n),...partsOf(n)])on.remove(key)}
 }
}
// Settings and the single hero of the old test pages: a name and a value.
const readNote=key=>{try{return JSON.parse(shelf.get(key)||'null')}catch{return null}}
const writeNote=(key,value)=>shelf.set(key,JSON.stringify(value))
