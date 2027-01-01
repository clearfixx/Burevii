// CORE-14B. The record of a hero in generations, his loot queue in parts. Whatever moment the power goes, one whole hero is found.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{seeded}=require('./runtime.js')
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8'),code=new vm.Script(read('save-format.js')+'\n'+read('storage.js')+'\n;this.make=heroStorage')
// A shelf that writes down every step. room: characters it can hold.
function shelf(data={},room=Infinity){
 const steps=[],size=()=>Object.entries(data).reduce((n,[k,v])=>n+k.length+v.length,0)
 return {data,steps,get:k=>data[k]??null,keys:()=>Object.keys(data),remove(k){if(k in data){steps.push([k,null]);delete data[k]}},
  set(k,t){if(room<Infinity&&size()-(k in data?k.length+data[k].length:0)+k.length+t.length>room)throw Object.assign(Error('full'),{name:'QuotaExceededError'});steps.push([k,t]);data[k]=t}}
}
const at=(on,later=0)=>{const env={Date:{now:()=>Date.now()+later}};vm.createContext(env);code.runInContext(env);return env.make('bur',on)}
const hero=(o={})=>({a:[20,20,0,0,10,0],eq:Array(6).fill(null),bag:[],storage:[],lv:20,xp:0,points:7,gold:0,k:9,deaths:0,boss:0,v:3,skills:{},quests:{book:2},pendingDrops:[],...o})
let serial=0,alone=0;const thing=()=>({j:serial%6,q:serial%4,n:9+serial%9,level:20,uid:++serial}),things=n=>Array.from({length:n},thing)
const KEY='bur.hero.1',same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),plain=h=>JSON.parse(JSON.stringify(h)),orphans=on=>{const used=new Set([KEY,'bur.copy.1'].flatMap(k=>on.data[k]?JSON.parse(on.data[k]).parts?.map(p=>'bur.part.1.'+p[0])||[]:[]));return Object.keys(on.data).filter(k=>k.startsWith('bur.part.')&&!used.has(k))}
// ---- 1. Queues of 1 000, 6 000 and 20 000 things: nothing is lost or turned around, and one more thing costs one small record.
for(const n of [1000,6000,20000]){
 const on=shelf(),h=hero({pendingDrops:things(n)}),s=at(on).session('1',{state:'empty',text:null});assert.equal(s.save(h),null)
 const back=()=>plain(at(on).read('1').hero);assert(same(back().pendingDrops,h.pendingDrops),'queue '+n)
 let calls=0;const cost=f=>{f();on.steps.length=0;assert.equal(s.save(h),null);if(++calls%43===0||calls>129)assert(same(back().pendingDrops,h.pendingDrops));return on.steps.reduce((n,[,t])=>n+(t?.length||0),0)},head=on.data[KEY].length
 assert(head<1500+n/100*32+100*80,'the record itself stays small: '+head)
 let most=0;for(let i=0;i<130;i++)most=Math.max(most,cost(()=>{h.gold++;h.pendingDrops.push(thing())}));assert(most<2*(head+8000)+8000,n+' +1: '+most)
 assert(cost(()=>h.pendingDrops.splice(n>>1,1))<2*(head+8000)+8000,'one from the middle');assert(cost(()=>h.pendingDrops.splice(0,36))<2*(head+8000)+8000,'a bagful from the front')
 // Changed in place: seen at the first save and on leaving.
 h.pendingDrops[5].protected=true;h.gold++;s.save(h,true);assert.equal(back().pendingDrops[5].protected,true)
 // The record before is whole as well.
 h.gold=777;const queue=plain(h.pendingDrops);s.save(h);h.gold=778;h.pendingDrops.length=3;s.save(h);assert.equal(at(on).readCopy('1').gold,777);assert(same(plain(at(on).readCopy('1').pendingDrops),queue))
 s.save({...h,gold:779});assert.deepEqual(orphans(on),[]);assert.equal(Object.keys(on.data).length,2,'an empty queue leaves no parts')
}
// ---- 2. Random play with the queue, the power cut before every step of every save and in the middle of it.
function play(seed,room,plainStart){
 const r=seeded(seed*77+5),on=shelf({},room),pick=n=>Math.floor(r()*n);let h=hero({pendingDrops:things(pick(420))}),cuts=0,refused=0
 if(plainStart)on.data[KEY]=JSON.stringify({...h,v:2});let s=at(on).session('1',plainStart?at(on).read('1'):{state:'empty',text:null}),last=plainStart?plain(h):null
 const deeds=[()=>h.pendingDrops.push(...things(1+pick(4))),()=>h.pendingDrops.push(...things(90+pick(150))),()=>h.pendingDrops.splice(pick(h.pendingDrops.length+1),1),()=>h.bag=h.pendingDrops.splice(0,pick(37)),
  ()=>{const keep=pick(7);h.pendingDrops=h.pendingDrops.filter((_,i)=>i%7!==keep)},()=>h.pendingDrops=[],()=>{for(const o of h.pendingDrops)if(pick(9)===0)o.wear=pick(90)}]
 for(let turn=0;turn<26;turn++){
  const d=pick(deeds.length);deeds[d]();h.gold=turn+1;const before={...on.data},mark=on.steps.length,answer=s.save(h,d===6),now=plain(h)
  if(answer){assert.equal(answer,'storage');refused++;const kept=at(on).read('1').hero;assert(!last||same(plain(kept),last),'a refused save changes nothing');h=plain(last||hero());s=at(on).session('1',at(on).read('1'));continue}
  const steps=on.steps.slice(mark)
  for(let k=0;k<=steps.length;k++)for(const torn of steps[k]?.[1]?[0,1,2]:[0]){
   const data={...before};for(const [key,t] of steps.slice(0,k))t===null?delete data[key]:data[key]=t
   if(torn)data[steps[k][0]]=torn===1?steps[k][1].slice(0,steps[k][1].length>>1):''
   const found=at(shelf(data)).read('1');cuts++
   if(!last&&['empty','broken'].includes(found.state))continue // the hero was never saved before
   // With no room for two generations a torn record is all there is. A shelf promises not to tear: storage.js.
   if(torn&&found.state==='broken'&&room<Infinity&&!data['bur.copy.1']&&!data['bur.before.1']){alone++;continue}
   const got=plain(found.hero);assert(same(got,now)||last&&same(got,last),`seed ${seed}, turn ${turn}, step ${k}/${steps.length}, torn ${torn}: ${found.state}, gold ${got.gold}`)
   const uids=[...got.bag,...got.pendingDrops].map(o=>o.uid);assert.equal(new Set(uids).size,uids.length,'doubled')
   // Life goes on from there, and the leftovers are swept.
   if(cuts%5===0){const next=shelf(data),noted=data['bur.lock.1']!=null,t=at(next).session('1',at(next).read('1'));const first=t.save({...found.hero,gold:5000});assert(first===null||noted&&first==='busy');if(first)assert.equal(at(next,11000).session('1',at(next).read('1')).save({...found.hero,gold:5000}),null,'the note of a dead page is void after a while');assert.equal(at(next).read('1').hero.gold,5000);assert.deepEqual(orphans(next),[])}
  }
  last=now;assert.deepEqual(orphans(on),[])
  if(pick(6)===0){const f=at(on).read('1');h=f.hero;s=at(on).session('1',f)}
 }
 return [cuts,refused]
}
let cuts=0,refused=0;for(let k=1;k<=14;k++){const [c,r]=play(k,k%3===1?Infinity:9000+k*2500,k%2);cuts+=c;refused+=r}
assert(cuts>3000&&refused>3,cuts+' cuts, '+refused+' refusals')
// ---- 3. Parts that are gone or spoiled. First the older generation, and if that is damaged too, the hero with what is left.
{
 const on=shelf(),h=hero({gold:1,pendingDrops:things(350)}),s=at(on).session('1',{state:'empty',text:null});s.save(h);h.gold=2;h.pendingDrops.push(...things(160));s.save(h)
 const old=JSON.parse(on.data['bur.copy.1']).parts.map(p=>p[0]),fresh=JSON.parse(on.data[KEY]).parts.map(p=>p[0]).filter(id=>!old.includes(id));assert(fresh.length>=1)
 for(const spoil of [d=>delete d['bur.part.1.'+fresh[0]],d=>d['bur.part.1.'+fresh[0]]=d['bur.part.1.'+fresh[0]].replace('"q":1','"q":5')]){const d={...on.data};spoil(d);const f=at(shelf(d)).read('1');assert.deepEqual([f.state,f.hero.gold,f.hero.pendingDrops.length],['recovered',1,350])}
 const d={...on.data};d['bur.part.1.'+old[1]]='[]';const next=shelf(d),f=at(next).read('1');assert.deepEqual([f.state,f.lost,f.hero.gold,f.hero.pendingDrops.length],['partial',100,2,410]);assert(same(plain(f.hero.pendingDrops),plain(h.pendingDrops).filter((_,i)=>i<100||i>=200)))
 assert.equal(at(next).session('1',f).save(f.hero),null);assert.equal(at(next).read('1').state,'good');assert.equal(JSON.parse(next.data['bur.broken.1']).length,2,'what could not be read is kept aside')
 // A changed number in the record itself is noticed too.
 assert.equal(at(shelf({...on.data,[KEY]:on.data[KEY].replace('"gold":2','"gold":9')})).read('1').state,'recovered')
}
// ---- 4. Two tabs: the later one owns the slot, the older one writes nothing, its parts do not disturb.
{
 const on=shelf(),h=hero({pendingDrops:things(250)});at(on).session('1',{state:'empty',text:null}).save(h)
 const a=at(on),b=at(on),fa=a.read('1'),fb=b.read('1'),sa=a.session('1',fa),sb=b.session('1',fb);fb.hero.gold=70;assert.equal(sb.save(fb.hero),null);const kept={...on.data}
 fa.hero.gold=9e6;fa.hero.pendingDrops.push(...things(300));assert.equal(sa.save(fa.hero),'elsewhere');assert.deepEqual(on.data,kept);fb.hero.gold=71;assert.equal(sb.save(fb.hero),null)
}
// ---- 5. A deleted hero leaves nothing; a hero from a file needs a free place and is written whole or not at all.
{
 const on=shelf(),p=at(on);p.create('2',hero({pendingDrops:things(950)}));assert.throws(()=>p.create('2',hero()));p.create('3',hero({gold:3,pendingDrops:things(220)}));const other=JSON.stringify(p.read('3').hero);p.remove('2')
 assert(Object.keys(on.data).every(k=>/\.3(\.|$)/.test(k)));assert.equal(JSON.stringify(p.read('3').hero),other);assert.equal(p.vacant('2'),true)
 const tight=shelf({},9000);assert.throws(()=>at(tight).create('1',hero({pendingDrops:things(900)})));assert.deepEqual(tight.data,{})
}
// ---- 6. No room to keep the old record beside the new one: the hero stays in the old format and goes on being saved, and moves over when there is room.
{
 const h=hero({v:2,gold:5,pendingDrops:things(600)}),text=JSON.stringify(h),on=shelf({[KEY]:text,'bur.copy.1':text},text.length*3+3000);let f=at(on).read('1'),s=at(on).session('1',f)
 f.hero.gold=6;assert.equal(s.save(f.hero),null);assert.equal(JSON.parse(on.data[KEY]).v,3,'the old copy makes room');assert.equal(JSON.parse(on.data['bur.before.1']).gold,5)
 const small=shelf({[KEY]:text},text.length+900);f=at(small).read('1');s=at(small).session('1',f);for(const gold of [7,8]){f.hero.gold=gold;assert.equal(s.save(f.hero),null);assert.deepEqual([JSON.parse(small.data[KEY]).v,at(small).read('1').hero.gold,Object.keys(small.data).length],[2,gold,1])}
 f.hero.pendingDrops.length=120;assert.equal(s.save(f.hero),null);f=at(small).read('1');assert.equal(at(small).session('1',f).save({...f.hero,gold:9}),null);assert.deepEqual([JSON.parse(small.data[KEY]).v,at(small).read('1').hero.pendingDrops.length],[3,120])
}
console.log('generations passed: '+cuts+' power cuts, '+refused+' refused saves, '+alone+' torn with no room for a copy')
