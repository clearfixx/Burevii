// CORE-14F. Two writers of one hero. Found by the audit of CORE-14: B saved whole between the parts and the hero of A,
// swept A's parts as leftovers, and both were told that all was well. Here B comes at every step of A, with every deed.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8'),code=new vm.Script(read('save-format.js')+'\n'+read('storage.js')+'\n;this.make=heroStorage;this.claimJourney=claimJourney;this.withSlot=withSlot')
const world=(extra={})=>{const env={...extra};vm.createContext(env);code.runInContext(env);return env},KEY='bur.hero.1',COPY='bur.copy.1',LOCK='bur.lock.1'
function shelf(data={}){const on={data,step:0,before:null,get:k=>data[k]??null,keys:()=>Object.keys(data),
 set(k,t){on.step++;on.before?.(k,t);data[k]=String(t)},remove(k){if(k in data){on.step++;on.before?.(k,null);delete data[k]}}};return on}
const at=(on,later=0,claim)=>{const p=world({Date:{now:()=>Date.now()+later}}).make('bur',on);return {...p,open(n='1'){const f=p.read(n),s=p.session(n,f,claim);return {f,save:(o,careful)=>s.save({...f.hero,...o},careful)}}}}
let serial=0;const things=n=>Array.from({length:n},()=>({j:serial%6,q:serial%4,n:9+serial%9,level:20,uid:++serial}))
const hero=(o={})=>({a:[20,20,0,0,10,0],eq:Array(6).fill(null),bag:[],storage:[],lv:20,xp:0,points:7,gold:0,k:9,deaths:0,boss:0,v:4,skills:{},quests:{book:2},pendingDrops:things(150),...o})
const start=()=>{const on=shelf();at(on).create('1',hero());const s=at(on).open();s.save({gold:0,k:10});on.step=0;return on}
const found=on=>{const f=at(on).read('1');return {state:f.state,gold:f.hero?.gold,queue:f.hero?.pendingDrops.length}}
// Neither the newest nor the older generation may point at a part that is gone, and nothing lies about for ever.
const sound=(on,say)=>{for(const k of [KEY,COPY]){const r=on.data[k]&&JSON.parse(on.data[k]);for(const [id] of r?.parts||[])assert('bur.part.1.'+id in on.data,say+': '+k+' points at a part that is gone')}assert(!(LOCK in on.data),say+': the note stayed')}
// ---- 1. The audit, word for word.
{
 const on=start(),a=at(on).open(),b=at(on).open();let answer;const A=things(6000),B=things(6000)
 on.before=k=>{if(k===KEY&&answer===undefined){answer='';answer=b.save({gold:222,pendingDrops:B})}};const mine=a.save({gold:111,pendingDrops:A});on.before=null
 assert.deepEqual([mine,answer],[null,'busy']);assert.deepEqual(found(on),{state:'good',gold:111,queue:6000});assert.equal(b.save({gold:223,pendingDrops:B}),'elsewhere','and later he is told that the hero has moved on');sound(on,'audit')
}
// ---- 2. At every step of A, every deed of B. Whoever heard null is the one who is found.
const DEEDS={
 'save':(on,b)=>b.save({gold:222,pendingDrops:things(340)}),
 'two saves':(on,b)=>b.save({gold:221,pendingDrops:things(200)})??b.save({gold:222,pendingDrops:things(340)}),
 'small save':(on,b)=>b.save({gold:222}),
 'delete':on=>at(on).remove('1')?null:'busy',
 'import into the place':on=>{try{at(on).create('1',hero({gold:222}));return null}catch{return 'refused'}},
 'a new visit':on=>at(on).open().save({gold:222}),
}
let meetings=0
for(const [name,deed] of Object.entries(DEEDS))for(const size of [0,500])for(let step=1;;step++){
 const on=start(),a=at(on).open(),b=at(on).open();let answer
 on.before=()=>{if(on.step===step&&answer===undefined){answer='';on.before=null;answer=deed(on,b)}};const mine=a.save({gold:111,pendingDrops:things(size)});on.before=null;if(answer===undefined)break
 meetings++;const say=`${name}, step ${step}, queue ${size}: A ${mine}, B ${answer}`,f=found(on);sound(on,say)
 assert(mine===null||answer===null||mine==='elsewhere',say);assert(!(mine===null&&answer===null&&name!=='import into the place')||step===1||f.gold===111||f.gold===222||f.state==='empty',say)
 if(mine===null)assert.deepEqual([f.state,f.gold,f.queue],['good',111,size],say);else if(answer===null)assert(name==='delete'?f.state==='empty':f.state==='good'&&f.gold===222,say);else assert.equal(f.gold,0,say)
}
// The other way round: A saves at every step of a deletion and of an import.
for(const [name,make,deed] of [['delete',start,on=>at(on).remove('1')],['import',()=>shelf(),on=>{try{at(on).create('1',hero({gold:5,pendingDrops:things(260)}));return true}catch{return false}}]])for(let step=1;;step++){
 const on=make(),b=name==='delete'?at(on).open():{save:()=>{try{at(on).create('1',hero({gold:222}));return null}catch{return 'refused'}}};let answer
 on.step=0;on.before=()=>{if(on.step===step&&answer===undefined){answer='';on.before=null;answer=b.save({gold:222,pendingDrops:things(300)})}};const done=deed(on);on.before=null;if(answer===undefined)break
 meetings++;const say=name+', step '+step+': '+done+', '+answer,f=found(on);sound(on,say);assert(step===1||done!==(answer===null),say+': exactly one');assert(f.state===(done&&name==='delete'?'empty':'good'),say);if(f.state==='good')assert.equal(f.gold,done?5:222,say)
}
assert(meetings>60,meetings+' meetings')
// ---- 3. The owner of the note dies at any step. Nobody waits for ever, nothing is lost; the holder of the claim need not wait at all.
{
 const whole=start(),steps=[];whole.before=(k,t)=>steps.push([k,t]);const base={...whole.data};at(whole).open().save({gold:111,pendingDrops:things(420)});whole.before=null
 for(let k=0;k<=steps.length;k++)for(const how of ['later','claim','delete']){
  const data={...base};for(const [key,t] of steps.slice(0,k))t===null?delete data[key]:data[key]=t
  const on=shelf(data),left=LOCK in data,f=found(on),say='died at '+k+', '+how;assert(f.state==='good'&&[0,111].includes(f.gold),say)
  if(how==='later'){assert.equal(at(on).open().save({gold:9}),left?'busy':null,say);if(left){assert.equal(found(on).gold,f.gold);assert.equal(at(on,11000).open().save({gold:9}),null,say)}assert.equal(found(on).gold,9)}
  else if(how==='claim'){assert.equal(at(on,0,{held:true,lost:false}).open().save({gold:9}),null,say);assert.equal(found(on).gold,9)}
  else{assert.equal(at(on).remove('1'),!left,say);if(left)assert.equal(at(on,11000).remove('1'),true);assert.deepEqual(data,{})}
  if(how!=='delete'){const used=new Set([KEY,COPY].flatMap(x=>JSON.parse(data[x]).parts.map(p=>p[0])));assert(Object.keys(data).filter(x=>x.startsWith('bur.part.')).every(x=>used.has(x.slice(11))),say+': leftovers are swept')}
 }
}
// A page that slept in the middle of its own write, longer than its note lives: it must not finish over the one who came after.
for(const at2 of [COPY,KEY]){const on=start(),a=at(on).open();let b;on.before=k=>{if(k===at2&&b===undefined){b='';b=at(on,11000).open().save({gold:222,pendingDrops:things(310)})}}
 const mine=a.save({gold:111,pendingDrops:things(300)});on.before=null;assert.equal(b,null);const f=found(on);if(at2===COPY)assert.deepEqual([mine,f.state,f.gold],['elsewhere','good',222]);else{assert.equal(f.state,'good','even the very last step leaves a whole hero');assert.equal(f.gold,mine===null?111:222)}}
// ---- 4. A claim that is lost stops the older journey, whatever the shelf shows.
{const on=start(),claim={held:true,lost:false},a=at(on,0,claim).open();assert.equal(a.save({gold:1}),null);claim.held=false;claim.lost=true;const kept={...on.data};assert.equal(a.save({gold:2}),'elsewhere');assert.deepEqual(on.data,kept)}
// ---- 5. Claims themselves, over a small model of the browser's locks.
function browser(){
 const rows={},rooms={};const locks={request(name,o,f){
   const row=rows[name]??={queue:[]},give=()=>new Promise((ok,no)=>{const own={no};row.own=own;Promise.resolve(f({name})).then(x=>{if(row.own===own){row.own=null;row.queue.shift()?.()}ok(x)},no)})
   if(o.steal){const was=row.own;row.own=null;was?.no(Object.assign(Error(),{name:'AbortError'}));return give()}
   if(!row.own)return give();if(o.ifAvailable)return Promise.resolve(f(null))
   return new Promise((ok,no)=>{const go=()=>give().then(ok,no);row.queue.push(go);o.signal?.addEventListener('abort',()=>{const i=row.queue.indexOf(go);if(i>=0){row.queue.splice(i,1);no(Error('abort'))}})})}}
 class BroadcastChannel{constructor(n){this.n=n;(rooms[n]??=[]).push(this)}postMessage(data){for(const c of rooms[this.n])if(c!==this)setTimeout(()=>c.onmessage?.({data}))}}
 return ()=>world({navigator:{locks},BroadcastChannel,AbortController,setTimeout,clearTimeout})
}
;(async()=>{
 const tab=browser(),a=await tab().claimJourney('1');assert(a.held);let saved=0;a.onleave=()=>saved++
 assert.equal(await tab().withSlot('1',()=>{throw Error('a hero who is being played was deleted')}),false)
 const b=await tab().claimJourney('1');assert.deepEqual([saved,a.held,a.lost,b.held,b.lost],[1,false,true,true,false],'the older one saves and steps aside')
 const other=await tab().claimJourney('2');assert(other.held&&b.held,'places do not disturb each other')
 // The tab in the background answers nobody: its claim is taken, and it knows.
 b.onleave=null;const deaf=tab(),x=await (async()=>{const room=await deaf.claimJourney('3');return room})();const quiet=browser(),q1=quiet();q1.BroadcastChannel=class{postMessage(){}};const c=await q1.claimJourney('1'),d=await quiet().claimJourney('1',30);assert.deepEqual([c.lost,d.held],[true,true])
 let done=0;assert.equal(await tab().withSlot('5',()=>done++),true);assert.equal(done,1);assert.equal(await world().claimJourney('1'),null,'an old browser plays without claims');assert(x.held)
 console.log('two writers passed: '+meetings+' meetings')
})().catch(e=>{console.error(e);process.exitCode=1})
