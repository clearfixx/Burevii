// CORE-15A. Heroes in IndexedDB. Not the usual storage yet: launch.js loads this file only after ?storage=db. docs/SAVE_INDEXEDDB.md
// The game asks and writes at once, the database answers later. So all texts live in a memory, and every moment of the game
// travels to the disk as one transaction: a hero, his older generation and the parts of his queue, together or not at all.
// Before writing, the transaction looks whether the hero on the disk is still the one this tab knows. Transactions of all tabs
// stand in one line, so of two tabs exactly one writes and the other learns that the hero has moved on.
// disk: {open() → Promise of [name, text][], send(expect, steps) → Promise, close()}. Sends are carried out in the order of the calls.
// aside: a small place that answers at once: localStorage in the game. A page that closes has no time for the database, so moments still on their
// way are left there and carried in by the next page, if the hero on the disk is still the one they were written for.
async function deferredShelf(disk,aside=null){
 const LEFT='bur.rescue.'
 async function look(){
  const rows=await disk.open(),left=aside?aside.keys().filter(k=>k.startsWith(LEFT)).sort():[];if(!left.length)return rows
  for(const key of left){
   // Some of the moments may have landed after the page was gone: the first one that fits what is there begins the rest.
   try{
    const moments=JSON.parse(aside.get(key))
    for(const [i,m] of moments.entries())try{await disk.send(m.expect,[]);for(const later of moments.slice(i))await disk.send(later.expect,later.steps);break}catch(e){if(e?.name!=='Elsewhere')throw e}
   }catch(e){if(!(e instanceof SyntaxError||e instanceof TypeError))continue}
   aside.remove(key)
  }
  return disk.open()
 }
 const memory=new Map(await look()),heard=[],gone=new Set,GUARDED=/\.hero\.[^.]+$/
 // sent: moments on their way, in order. next: the moment that is being written down now.
 let sent=[],next=null,trouble=null,again=null
 const slotOf=key=>/\.(?:hero|copy|part|before|broken|lock|moved)\.([^.]+)/.exec(key)?.[1]
 const tell=(kind,keys)=>{for(const f of heard)try{f(kind,keys)}catch{}}
 const merge=(a,b)=>({expect:new Map([...b.expect,...a.expect]),steps:new Map([...a.steps,...b.steps])})
 function send(moment){
  // What never reached the disk goes first, in one piece with the new.
  if(trouble&&sent.every(m=>m.over)){moment=sent.reduceRight((later,m)=>merge(m,later),moment);sent=[];trouble=null}
  sent.push(moment)
  const end=(ok,e)=>{
   moment.over=true
   if(ok){sent=sent.filter(m=>m!==moment);return}
   const older=sent.slice(0,sent.indexOf(moment)).length
   // The hero on the disk is not the one we know. After a failure of ours that only means our own moment is missing there.
   if(e?.name==='Elsewhere'&&!older&&!trouble){
    const slots=new Set([...moment.expect.keys()].map(slotOf));for(const n of slots)gone.add(n)
    sent=sent.filter(m=>m!==moment);tell('elsewhere',[...slots]);return
   }
   if(e?.name==='Elsewhere'&&older)return
   trouble=e||Error();const full=trouble.name==='QuotaExceededError'
   // Out of room: the records kept aside go first, once. Everything else waits for the next save or for flush().
   if(full&&!again){
    again=true;let freed=false
    for(const key of [...memory.keys()])if(/\.(?:before|broken)\./.test(key)&&!moment.steps.has(key)){moment.steps.set(key,null);memory.delete(key);freed=true}
    if(freed){settle().then(()=>{if(trouble)send({expect:new Map,steps:new Map})});return}
   }
   tell(full?'full':'failed',[...new Set([...moment.steps.keys()].map(slotOf))])
  }
  moment.done=disk.send([...moment.expect],[...moment.steps]).then(()=>{again=null;end(true)},e=>end(false,e))
  return moment.done
 }
 const settle=()=>Promise.all(sent.map(m=>m.done))
 function depart(){if(next){const moment=next;next=null;if(moment.steps.size)send(moment)}}
 function put(key,text){
  if(gone.has(slotOf(key)))return // this tab has lost the hero: nothing of it may reach the disk
  if(!next){next={expect:new Map,steps:new Map};Promise.resolve().then(depart)}
  // Whatever is done to a slot, the hero in it must be the one we know.
  const n=slotOf(key),guard=n&&key.replace(/^(bur(?:\.lab)?)\..*$/,'$1.hero.'+n)
  if(guard&&GUARDED.test(guard)&&!next.expect.has(guard))next.expect.set(guard,memory.get(guard)??null)
  next.steps.set(key,text)
 }
 const me={
  later:true,
  get:key=>memory.get(key)??null,
  set(key,text){text=String(text);put(key,text);memory.set(key,text)},
  remove(key){if(memory.has(key)){put(key,null);memory.delete(key)}},
  keys:()=>[...memory.keys()],
  // Everything so far is on the disk, or the promise fails and says why.
  async flush(){
   depart()
   for(let turn=0;turn<4&&sent.length;turn++){if(trouble&&sent.every(m=>m.over))send({expect:new Map,steps:new Map});await settle()}
   if(trouble)throw trouble
  },
  // Look at the disk anew: after another tab has stepped aside. What could not be written is given up.
  async reload(){
   await me.flush().catch(()=>{});const rows=await look();memory.clear();for(const [key,text] of rows)memory.set(key,text);sent=[];next=trouble=again=null;gone.clear()
  },
  // The page goes away this very moment.
  rescue(){
   depart();if(!aside||!sent.length)return
   try{aside.set(LEFT+Date.now()+'.'+Math.floor(globalThis.performance?.now()??0),JSON.stringify(sent.map(m=>({expect:[...m.expect],steps:[...m.steps]}))))}catch{}
  },
  refuses:key=>gone.has(slotOf(key)),
  // f(kind, slots). kind: elsewhere, full or failed.
  onTrouble(f){heard.push(f)},
  state:()=>({waiting:sent.length+(next?1:0),trouble:trouble&&(trouble.name||'Error'),lost:[...gone]}),
  close:()=>disk.close?.()
 }
 return me
}
// durability relaxed: the system has the data, a killed browser loses nothing. strict: the disk itself has confirmed, slower.
function databaseDisk({name='burevii',durability='relaxed'}={}){
 let db;const done=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
 async function connect(){
  const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore('texts')
  db=await new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('blocked'))})
  db.onversionchange=()=>{db.close();db=null};db.onclose=()=>{db=null}
 }
 return {
  async open(){
   if(!db)await connect()
   const t=db.transaction('texts').objectStore('texts'),[keys,texts]=await Promise.all([done(t.getAllKeys()),done(t.getAll())]);return keys.map((key,i)=>[key,texts[i]])
  },
  send:(expect,steps)=>new Promise((ok,no)=>{
   if(!db)return no(Error('closed'))
   let why;const t=db.transaction('texts','readwrite',{durability}),o=t.objectStore('texts')
   t.oncomplete=()=>ok();t.onabort=()=>no(why||t.error||Error('aborted'))
   const write=()=>{for(const [key,text] of steps)text==null?o.delete(key):o.put(text,key);t.commit?.()}
   let left=expect.length;if(!left)return write()
   for(const [key,text] of expect){const r=o.get(key);r.onsuccess=()=>{
    if(why)return
    if((r.result??null)!==text){why=Object.assign(Error('elsewhere'),{name:'Elsewhere'});t.abort();return}
    if(!--left)write()
   }}
  }),
  close(){db?.close();db=null}
 }
}
const openDatabaseShelf=options=>deferredShelf(databaseDisk(options),browserShelf)
// The heroes of localStorage come over once, each with everything he has. They are only read there and stay as they were.
// Gives [{slot, result}]: moved, before (came over earlier), changed (came over, and then the old place went on by itself: both are kept,
// the database is what opens) or taken. Throws if anything could not be written and read back letter for letter; then nothing of it stays.
async function moveHeroes(to,from=browserShelf){
 const out=[],moved=[],old=heroStorage('bur',from)
 if(to.get('bur.settings')==null&&from.get('bur.settings')!=null)to.set('bur.settings',from.get('bur.settings'))
 for(const n of ['1','2','3','4','5','6','legacy']){
  const rows=old.everything(n);if(!rows.length)continue
  const mark='bur.moved.'+n,print=sealOf(JSON.stringify(rows)),was=to.get(mark)
  if(was!=null){out.push({slot:n,result:was===print?'before':'changed'});continue}
  if(heroStorage('bur',to).everything(n).length){out.push({slot:n,result:'taken'});continue}
  const free=await withSlot(n,()=>{for(const [key,text] of rows)to.set(key,text);to.set(mark,print)})
  if(!free)throw Object.assign(Error('busy'),{slot:n})
  moved.push([n,rows,mark]);out.push({slot:n,result:'moved'})
 }
 let fine=true;try{await to.flush()}catch{fine=false}
 // Not the memory but the disk is asked what it has.
 await to.reload()
 for(const [n,rows,mark] of moved){
  const same=rows.every(([key,text])=>to.get(key)===text),a=old.read(n),b=heroStorage('bur',to).read(n)
  if(!same||a.state!==b.state||JSON.stringify(a.hero)!==JSON.stringify(b.hero)){fine=false}
 }
 if(!fine){for(const [,rows,mark] of moved)for(const key of [mark,...rows.map(r=>r[0])])to.remove(key);await to.flush().catch(()=>{});throw Error('not moved')}
 return out
}
