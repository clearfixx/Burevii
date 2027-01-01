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
// space: bur for real heroes, bur.lab for the copies of the test mode. n: 1…6 or legacy.
function heroStorage(space='bur',on=shelf){
 const mainKey=n=>space+'.hero.'+n,copyKey=n=>space+'.copy.'+n
 // The very first format has one hero, outside the slots. It is only read.
 const firstKey=n=>n==='legacy'&&space==='bur'?'bur1':null
 const keysOf=n=>[copyKey(n),...(firstKey(n)?[firstKey(n)]:[]),mainKey(n)]
 // state: empty, good, first (a hero of the very first format) or broken.
 function read(n,lab=false){
  try{
   const main=on.get(mainKey(n)),text=main??on.get(copyKey(n)),first=text==null&&firstKey(n)?on.get(firstKey(n)):null
   if((text??first)==null)return {state:'empty',text:main}
   return {state:text==null?'first':'good',hero:validateHero(decodeHeroData(text??first),text==null,lab),text:main}
  }catch{return {state:'broken'}}
 }
 // One open journey. It remembers the text it has read or written and never writes over anything else.
 function session(n,was){
  let text=was
  return {
   // Gives null, or why nothing was written: elsewhere or storage. The previous save is whole in both cases.
   save(hero){
    let next
    try{
     if(on.get(mainKey(n))!==text)return 'elsewhere'
     next=JSON.stringify(hero)
     try{on.set(mainKey(n),next)}
     catch(e){
      // Out of room: the older recovery copy gives way to the hero himself. The slot still holds the previous save meanwhile.
      const copy=on.get(copyKey(n))
      if(!shelfIsFull(e)||copy==null||on.get(mainKey(n))==null)throw e
      on.remove(copyKey(n))
      try{on.set(mainKey(n),next)}
      catch(e){try{on.set(copyKey(n),copy)}catch{}throw e}
     }
    }catch{return 'storage'}
    text=next
    // The hero always comes before the recovery copy.
    try{on.set(copyKey(n),next);this.copied=true}catch{this.copied=false}
    return null
   },
   copied:true
  }
 }
 return {
  read,session,
  // The recovery copy alone.
  readCopy(n){return validateHero(decodeHeroData(on.get(copyKey(n))))},
  vacant:n=>on.get(mainKey(n))==null&&on.get(copyKey(n))==null,
  // A hero from a file takes a free place.
  create(n,hero){
   if(!this.vacant(n))throw Error()
   on.set(mainKey(n),JSON.stringify(hero))
  },
  // To notice that a slot has changed between a question and the answer.
  marks(n){try{return keysOf(n).map(on.get)}catch{return null}},
  remove(n){for(const key of keysOf(n))on.remove(key)}
 }
}
// Settings and the single hero of the old test pages: a name and a value.
const readNote=key=>{try{return JSON.parse(shelf.get(key)||'null')}catch{return null}}
const writeNote=(key,value)=>shelf.set(key,JSON.stringify(value))
