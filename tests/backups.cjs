const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const code=fs.readFileSync(__dirname+'/../dist/launch.js','utf8')
const original={lv:21,gold:3912,xp:517,points:60,k:18,v:2,a:Array(6).fill(0),eq:Array(6).fill(null),
 bag:[{j:0,n:12,q:3,protected:true}],storage:[{j:3,n:11,q:2}],pendingDrops:[{j:1,q:1,n:7}],
 skills:{axe:3},quests:{book:2},hunt:{won:true},down:{'0:1':1234}}
const store={bur1:JSON.stringify(original),'bur.hero.1':'occupied'}
let blob,reloaded=false
const note={},confirm={},input={},button={dataset:{export:'legacy'}}
let shared
const share={dataset:{export:'legacy',share:'yes'}}
const navigator={canShare:()=>true,share:async data=>{shared=data.files[0]}}
const panel={},slot={},cancel={}
const box={querySelector:key=>({'#restorePanel':panel,'#restoreSlot':slot,'#cancelHero':cancel,'[role=status]':note,'#confirmHero':confirm,'#restoreHero':input})[key],querySelectorAll:()=>[button,share]}
const main={querySelector:key=>key==='.backups'?box:{},querySelectorAll:()=>[]}
const document={body:{append(){}},head:{append(){}},createElement:type=>type==='main'?main:{click(){},remove(){}},getElementById:()=>({})}
vm.runInNewContext(code,{localStorage:store,document,location:{search:'',hash:'#heroes',reload(){reloaded=true}},
 window:{addEventListener(){}},URLSearchParams,navigator,File,Blob,URL:{createObjectURL(b){blob=b}},setTimeout(){}})
async function run(){
 assert.match(main.innerHTML,/data-export="legacy"/)
 button.onclick()
 const text=await blob.text()
 assert.deepEqual(JSON.parse(text).hero,original)
 await share.onclick()
 assert.equal(await shared.text(),text)
 assert.match(shared.name,/legacy-Lv21-.*Z.json$/)
 navigator.share=async()=>{throw {name:'AbortError'}}
 await share.onclick()
 assert.equal(note.textContent,'')
 navigator.canShare=()=>false
 await share.onclick()
 assert.match(note.textContent,/Зберегти у файл/)
 assert.equal(store['bur.hero.2'],undefined)
 async function pick(data,size=data.length){
   input.files=[{size,text:async()=>data}]
   await input.onchange()
 }
 for(const bad of ['{','{}',text.replace('"lv":21','"lv":99'),text.replace('"axe":3','"__proto__":3'),text.replace('"j":0','"j":9')]){
   await pick(bad);assert(confirm.hidden)
 }
 for(const extra of [{quests:{book:5}},{storage:Array(37).fill(original.storage[0])},{down:{x:'bad'}}]){
   await pick(JSON.stringify({format:'burevii-hero-1',hero:{...original,...extra}}))
   assert(confirm.hidden)
 }
 await pick(text,1024*1024+1);assert(confirm.hidden);assert.match(note.textContent,/1 МіБ/)
 await pick(text);assert(!confirm.hidden);assert.match(note.textContent,/3912/)
 assert.equal(store['bur.hero.2'],undefined)
 assert.doesNotMatch(slot.innerHTML,/value="1"/)
 slot.value='3';slot.onchange();assert.match(confirm.textContent,/III$/)
 cancel.onclick();assert(panel.hidden);assert.equal(confirm.onclick,null)
 assert.equal(store['bur.hero.3'],undefined)
 await pick(text)
 store['bur.hero.2']='saved in another tab'
 confirm.onclick();assert(!reloaded)
 assert.match(note.textContent,/вже зайняте/)
 assert.match(confirm.textContent,/III$/)
 assert.equal(store['bur.hero.3'],undefined)
 confirm.onclick();assert(reloaded)
 const copy=JSON.parse(store['bur.hero.3'])
 assert(copy.played>0);delete copy.played
 assert.deepEqual(copy,original)
 assert.equal(store['bur.hero.1'],'occupied')
 assert.equal(store['bur.hero.2'],'saved in another tab')
 assert.equal(store.bur1,JSON.stringify(original))
 const {load}=require('./runtime.js')
 const open=()=>load({store,search:'?journey=3'})
 const game=open()
 game('draw(0)')
 assert.match(game.elements.hud.innerHTML,/class="portrait"/)
 assert(game('s.gold===3912&&s.lv===21&&s.skills.axe===3&&pendingDrops.length===1'))
 assert(game('s.gold++;save()'))
 const again=open()
 assert(again('s.gold===3913&&s.bag[0].protected&&s.storage.length===1&&s.quests.book===2'))
 assert.equal(store.bur1,JSON.stringify(original))
 delete store['bur.hero.1']
 delete store['bur.hero.2']
 await pick(text)
 slot.value='2';slot.onchange();confirm.onclick()
 assert.equal(store['bur.hero.1'],undefined)
 assert.equal(JSON.parse(store['bur.hero.2']).gold,3912)
 await pick(text)
 store['bur.hero.1']='taken'
 confirm.onclick()
 assert(panel.hidden);assert.match(note.textContent,/Немає вільного/)
 assert.equal(store['bur.hero.1'],'taken')
 console.log('backup controls and restored journey passed')
}
run().catch(e=>{console.error(e);process.exitCode=1})
