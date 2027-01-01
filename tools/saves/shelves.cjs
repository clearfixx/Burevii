// CORE-14A. Shelves for later: IndexedDB in a browser and files in a shell. The game does not load this yet. docs/SAVE_STORAGE.md
// Both answer later than the game can wait, so a memory stands in front: reads come from it at once, writes go on in the same order.
// This file has no Node in its first part, so a page can load it too: audits do.
;(where=>{
 // disk: {open():Promise<[name,text][]>, write(steps):Promise}. steps: [name, text or null]; they must land in this order.
 async function remembered(disk){
  const memory=new Map(await disk.open()),trouble=[];let waiting=[],running=null,issue=null
  const drain=()=>running??=(async()=>{
   await null // everything the game does in one go travels together
   while(waiting.length){
    const steps=waiting;waiting=[]
    // A failed write is not forgotten: what the disk has not taken is offered again with the next one.
    try{await disk.write(steps);issue=null}
    catch(e){waiting=[...steps.slice(e.done||0),...waiting];issue=e;for(const f of trouble)f(e);break}
   }
   running=null
  })()
  const push=(key,text)=>{waiting.push([key,text]);drain()}
  return {
   get:key=>memory.get(key)??null,
   set(key,text){text=String(text);memory.set(key,text);push(key,text)},
   remove(key){if(memory.delete(key))push(key,null)},
   keys:()=>[...memory.keys()],
   async flush(){await drain();if(waiting.length)await drain();if(issue)throw issue},
   onTrouble:f=>trouble.push(f)
  }
 }
 // One transaction for all steps of one moment: IndexedDB keeps them together or not at all.
 function indexed(name='burevii',durability='relaxed'){
  let db;const done=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
  return {
   async open(){
    const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore('texts');db=await done(r)
    const t=db.transaction('texts').objectStore('texts'),[keys,texts]=await Promise.all([done(t.getAllKeys()),done(t.getAll())])
    return keys.map((k,i)=>[k,texts[i]])
   },
   write:steps=>new Promise((ok,no)=>{
    const t=db.transaction('texts','readwrite',{durability}),o=t.objectStore('texts')
    for(const [key,text] of steps)text==null?o.delete(key):o.put(text,key)
    t.oncomplete=()=>ok();t.onabort=()=>no(t.error)
   })
  }
 }
 // files: {list(), read(name), write(name,text), rename(from,to), remove(name)}, every one a Promise. Capacitor Filesystem and Node both can give that.
 // A text is written beside and then takes the name: a torn file never has a good name.
 function filed(files){
  const nameOf=key=>encodeURIComponent(key)+'.txt',keyOf=f=>decodeURIComponent(f.slice(0,-4))
  return {
   async open(){
    const out=[]
    for(const f of await files.list())if(f.endsWith('.txt'))out.push([keyOf(f),await files.read(f)]);else if(f.endsWith('.new'))await files.remove(f)
    return out
   },
   async write(steps){
    for(const [done,[key,text]] of steps.entries())try{
     const f=nameOf(key)
     if(text==null)await files.remove(f)
     else{await files.write(f+'.new',text);await files.rename(f+'.new',f)}
    }catch(e){throw Object.assign(e,{done})}
   }
  }
 }
 const all={remembered,indexed,filed}
 if(where)where.exports=all;else globalThis.bureviiShelves=all
})(typeof module==='object'?module:null)
