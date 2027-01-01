const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const code=['save-format.js','storage.js','launch.js'].map(f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8')).join('\n')
const {load,heroIn}=require('./runtime.js')
const original={lv:21,gold:3912,xp:517,points:60,k:18,v:2,a:Array(6).fill(0),eq:Array(6).fill(null),
 bag:[{j:0,n:12,q:3,protected:true}],storage:[{j:3,n:11,q:2}],pendingDrops:[{j:1,q:1,n:7}],
 skills:{axe:3},quests:{book:2},hunt:{won:true},down:{'0:1':1234}}
const store={bur1:JSON.stringify(original),'bur.hero.1':'occupied'}
let blob,reloaded=false
const note={},confirm={},input={},button={dataset:{export:'legacy'}}
let shared
const share={dataset:{export:'legacy',share:'yes'}}
const navigator={canShare:()=>true,share:async data=>{shared=data.files[0]}}
const panel={},slot={},cancel={},recover={dataset:{copy:'copy.3'}}
const box={querySelector:key=>({'#restorePanel':panel,'#restoreSlot':slot,'#cancelHero':cancel,'[role=status]':note,'#confirmHero':confirm,'#restoreHero':input})[key],querySelectorAll:q=>q==='[data-copy]'?[recover]:[button,share]}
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
 await pick(text,16*1024*1024+1);assert(confirm.hidden);assert.match(note.textContent,/ 16 МіБ/)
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
 const copy=heroIn(store,'3')
 assert(copy.played>0);delete copy.played
 assert.deepEqual(copy,original)
 assert.equal(store['bur.hero.1'],'occupied')
 assert.equal(store['bur.hero.2'],'saved in another tab')
 assert.equal(store.bur1,JSON.stringify(original))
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
 for(const i of [4,5,6])store['bur.hero.'+i]='taken'
 await pick(text)
 store['bur.hero.1']='taken'
 confirm.onclick()
 assert(panel.hidden);assert.match(note.textContent,/Немає вільного/)
 assert.equal(store['bur.hero.1'],'taken')
 // The copy is the generation before the newest.
 assert(again('s.gold++;save()'))
 assert.deepEqual([heroIn(store,'3').gold,heroIn(store,'3',{copy:true}).gold],[3914,3913])
 const newest=store['bur.hero.3'],healthy=store['bur.copy.3']
 assert.equal(again('s.gold=NaN;save()'),false)
 assert.equal(store['bur.hero.3'],newest)
 assert.equal(store['bur.copy.3'],healthy)
 // Another tab has spoiled the record: this one does not write over it. A new visit opens the copy and keeps the spoiled bytes.
 store['bur.hero.3']='broken'
 assert.equal(again('save()'),false)
 assert.equal(store['bur.copy.3'],healthy)
 delete store['bur.hero.1']
 recover.onclick()
 assert.match(note.textContent,/3913/)
 confirm.onclick()
 assert.equal(store['bur.hero.3'],'broken')
 const recovered=load({store,search:'?journey=1'})
 assert(recovered('s.gold===3913&&s.skills.axe===3&&s.storage.length===1'))
 for(const spoiled of ['broken',JSON.stringify({...original,bag:[{j:9,q:1,n:4}]}),newest.replace('3914','9914')]){
   store['bur.hero.3']=spoiled;store['bur.copy.3']=healthy
   const back=open();assert(back('s.gold===3913&&s.lv===21&&!journeyFailed'));assert.match(back('msg'),/Відновлено попередній/)
   assert.equal(heroIn(store,'3').gold,3913);assert.deepEqual(JSON.parse(store['bur.broken.3']),[spoiled])
 }
 const limited=new Proxy({}, {set(obj,key,value){
   if(key.startsWith('bur.copy.'))throw Error('quota')
   obj[key]=value;return true
 }})
 const limitedGame=load({store:limited,search:'?journey=2'})
 assert(limitedGame('s.gold=82;save()'))
 assert.equal(JSON.parse(limited['bur.hero.2']).gold,82)
 assert.match(limitedGame('journeyStatus()'),/автокопію/)
 console.log('backup controls and restored journey passed')
}
run().catch(e=>{console.error(e);process.exitCode=1})
