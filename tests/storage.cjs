// CORE-14A. One way to the storage: what the game asks of any shelf, and that nobody goes around it.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),{load,seeded}=require('./runtime.js'),{remembered,filed}=require('../tools/saves/shelves.cjs')
const dist=path.join(__dirname,'../dist/'),read=f=>fs.readFileSync(dist+f,'utf8')
const hero=(o={})=>({a:[20,20,0,0,10,0],eq:Array(6).fill(null),bag:[],storage:[],lv:20,xp:0,points:7,gold:500,k:9,deaths:0,boss:0,v:2,skills:{},quests:{book:2},...o})
// Only storage.js touches localStorage. The shelf of builds in the laboratory is a tool of the developers and holds no heroes.
for(const f of fs.readdirSync(dist).filter(f=>f.endsWith('.js')&&!['storage.js','laboratory.js','three.min.js'].includes(f)))
 assert.ok(!/localStorage\s*[.[]/.test(read(f)),f+' goes around storage.js')
// The same demands on the browser, on a slow disk behind a memory and on real files.
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'shelf-')),p=fs.promises
const nodeFiles=dir=>({list:()=>p.readdir(dir),read:f=>p.readFile(path.join(dir,f),'utf8'),write:(f,t)=>p.writeFile(path.join(dir,f),t),rename:(a,b)=>p.rename(path.join(dir,a),path.join(dir,b)),remove:f=>p.rm(path.join(dir,f),{force:true})})
function slow(kept=new Map){let refuse=0;return {kept,refuse:n=>refuse=n,open:async()=>[...kept],async write(steps){await new Promise(r=>setTimeout(r,2));if(refuse>0){refuse--;throw Error('busy')}for(const [k,t] of steps)t==null?kept.delete(k):kept.set(k,t)}}}
const inBrowser=data=>{const box={localStorage:data,setTimeout};vm.runInNewContext(read('save-format.js')+read('storage.js')+';this.shelf_=shelf;this.heroes=heroStorage',box);return box}
;(async()=>{
 const disk=slow(),data={}
 for(const [name,shelf,again] of [['browser',inBrowser(data).shelf_,async()=>inBrowser(data).shelf_],['memory',await remembered(disk),()=>remembered(disk)],['files',await remembered(filed(nodeFiles(folder))),()=>remembered(filed(nodeFiles(folder)))]]){
  assert.equal(shelf.get('none'),null,name);shelf.set('bur.hero.1','раз');shelf.set('bur.hero.1','два "✓" \n');shelf.set('bur.copy.1','x');shelf.remove('bur.copy.1');shelf.remove('none');shelf.set('big','ї'.repeat(3e5))
  assert.equal(shelf.get('bur.hero.1'),'два "✓" \n',name+' answers at once');await shelf.flush()
  const next=await again();assert.deepEqual([...next.keys()].sort(),['big','bur.hero.1'],name);assert.equal(next.get('bur.hero.1'),'два "✓" \n');assert.equal(next.get('big').length,3e5)
 }
 // A disk that refuses: the game goes on from memory, flush tells the truth, and the next write brings everything.
 {const d=slow(),s=await remembered(d),heard=[];s.onTrouble(e=>heard.push(e.message));d.refuse(2);s.set('a','1');await assert.rejects(s.flush(),/busy/);assert.equal(heard.length,2);assert.equal(d.kept.size,0);assert.equal(s.get('a'),'1');s.set('b','2');await s.flush();assert.deepEqual([...d.kept],[['a','1'],['b','2']])
  d.refuse(1);s.set('a','3');await s.flush().catch(()=>{});await s.flush();assert.equal(d.kept.get('a'),'3','an empty retry is enough')}
 // Files fail in the middle: what has landed is not repeated, a torn file is never read.
 {const real=nodeFiles(folder);let left=5;const weak={...real,write:async(f,t)=>{if([0,-1].includes(--left)){await real.write(f,t.slice(0,1));throw Error('full')}return real.write(f,t)}},s=await remembered(filed(weak))
  for(let i=0;i<8;i++)s.set('k'+i,'text'+i);await s.flush().catch(()=>{});const seen=await remembered(filed(real));assert.deepEqual(seen.keys().filter(k=>/^k/.test(k)),['k0','k1','k2','k3']);await s.flush();assert.equal((await remembered(filed(real))).get('k7'),'text7')}
 // The game itself over another shelf: the same hero, and nothing in localStorage.
 {const d=slow(new Map([['bur.hero.1',JSON.stringify(hero())]])),store={},open=async seed=>load({store,search:'?journey=1',random:seeded(seed),extra:{bureviiShelf:await remembered(d)}})
  const g=await open(1);g('hide();crossing.paused=false;s.gold=777;hit(hero,mobs.find(m=>!m.dead),1e9)');const sum=g('[s.gold,s.k,pendingDrops.length].join()');await g.env.bureviiShelf.flush();assert.equal((await open(2))('[s.gold,s.k,pendingDrops.length].join()'),sum);assert.deepEqual(store,{})}
 fs.rmSync(folder,{recursive:true});console.log('storage passed')
})().catch(e=>{console.error(e);process.exitCode=1})
