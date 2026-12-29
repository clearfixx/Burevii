const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const code=fs.readFileSync(__dirname+'/../dist/launch.js','utf8')
const original={lv:21,gold:3912,xp:517,points:60,k:18,v:2,a:Array(6).fill(0),eq:Array(6).fill(null),
 bag:[{j:0,n:12,q:3,protected:true}],storage:[{j:3,n:11,q:2}],pendingDrops:[{j:1,q:1,n:7}],
 skills:{axe:3},quests:{book:2},hunt:{won:true},down:{'0:1':1234}}
const store={bur1:JSON.stringify(original),'bur.hero.1':'occupied'}
let blob,reloaded=false
const note={},confirm={},input={},button={dataset:{export:'legacy'}}
const box={querySelector:key=>({'[role=status]':note,'#confirmHero':confirm,'#restoreHero':input})[key],querySelectorAll:()=>[button]}
const main={querySelector:key=>key==='.backups'?box:{},querySelectorAll:()=>[]}
const document={body:{append(){}},head:{append(){}},createElement:type=>type==='main'?main:{click(){},remove(){}},getElementById:()=>({})}
vm.runInNewContext(code,{localStorage:store,document,location:{search:'',hash:'#heroes',reload(){reloaded=true}},
 window:{addEventListener(){}},URLSearchParams,Blob,URL:{createObjectURL(b){blob=b}},setTimeout(){}})
async function run(){
 assert.match(main.innerHTML,/data-export="legacy"/)
 button.onclick()
 const text=await blob.text()
 assert.deepEqual(JSON.parse(text).hero,original)
 async function pick(data,size=data.length){
   input.files=[{size,text:async()=>data}]
   await input.onchange()
 }
 for(const bad of ['{','{}',text.replace('"lv":21','"lv":99'),text.replace('"axe":3','"__proto__":3'),text.replace('"j":0','"j":9')]){
   await pick(bad);assert(confirm.hidden)
 }
 await pick(text,1024*1024+1);assert(confirm.hidden)
 await pick(text);assert(!confirm.hidden);assert.match(note.textContent,/3912/)
 assert.equal(store['bur.hero.2'],undefined)
 store['bur.hero.2']='saved in another tab'
 confirm.onclick();assert(!reloaded)
 await pick(text);assert.match(confirm.textContent,/III$/)
 confirm.onclick();assert(reloaded)
 const copy=JSON.parse(store['bur.hero.3'])
 assert(copy.played>0);delete copy.played
 assert.deepEqual(copy,original)
 assert.equal(store['bur.hero.1'],'occupied')
 assert.equal(store['bur.hero.2'],'saved in another tab')
 assert.equal(store.bur1,JSON.stringify(original))
 console.log('backup controls passed')
}
run().catch(e=>{console.error(e);process.exitCode=1})
