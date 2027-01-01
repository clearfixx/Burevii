// CORE-14F. Real tabs of one Chrome on one hero. First two pages that only save, as fast as they can; then the game itself.
// PLAYWRIGHT=… CHROME=… node tools/audit/two-tabs.cjs     → docs/data/core14/two-tabs.json
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),{chromium}=require(process.env.PLAYWRIGHT||'playwright'),root=path.join(__dirname,'../..'),read=f=>fs.readFileSync(root+'/'+f,'utf8'),out={},note=(k,v)=>{out[k]=v;console.log(k,JSON.stringify(v))}
const TYPES={html:'text/html',js:'text/javascript',css:'text/css'},bare='<script>'+read('dist/save-format.js')+'</script><script>'+read('dist/storage.js')+'</script>',hero=JSON.parse(read('tests/fixtures/save-v138.json'))
const server=http.createServer((q,r)=>{const f=q.url.split('?')[0].replace(/\/$/,'/index.html');if(f==='/bare')return r.writeHead(200,{'content-type':'text/html;charset=utf-8'}),r.end(bare);fs.readFile(root+'/dist'+f,(e,b)=>{r.writeHead(e?404:200,{'content-type':(TYPES[f.split('.').pop()]||'application/octet-stream')+';charset=utf-8','cache-control':'no-store'});r.end(b)})}).listen(0)
// One writer: opens the hero, saves with a new queue, opens again when he has moved on. After each look: is the record whole?
async function writer([who,secs,claims]){
 const t0=Date.now(),n={saved:0,busy:0,elsewhere:0,storage:0,spoiled:0},nap=ms=>new Promise(r=>setTimeout(r,ms)),places=heroStorage();let serial=0
 const claim=claims?await claimJourney('1',400):null
 while(Date.now()-t0<secs*1000){
  const f=places.read('1');if(f.state!=='good'){n.spoiled++;n.seen=f.state}
  if(!f.hero){await nap(1);continue}
  const s=places.session('1',f,claim);for(let i=0;i<4;i++){f.hero.gold=++serial;f.hero.who=who;f.hero.pendingDrops=Array.from({length:200+serial%300},(_,i)=>({j:i%6,q:1,n:who,level:1+serial%20}));const no=s.save(f.hero);n[no||'saved']++;if(no)break;await nap(Math.random()*3)}
  if(claim?.lost)break;await nap(Math.random()*4)
 }
 return n
}
;(async()=>{
 const dir=fs.mkdtempSync(os.tmpdir()+'/two-'),site='http://127.0.0.1:'+server.address().port+'/',c=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME||'/usr/bin/google-chrome',viewport:{width:390,height:844},args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const page=async url=>{const p=await c.newPage();await p.goto(site+url);return p},a=await page('bare'),b=await page('bare'),seed=()=>a.evaluate(h=>{localStorage.clear();heroStorage().create('1',validateHero(structuredClone(h)))},hero)
 const state=()=>b.evaluate(()=>{const f=heroStorage().read('1');return {state:f.state,queue:f.hero?.pendingDrops.length,leftovers:Object.keys(localStorage).filter(k=>k.startsWith('bur.part.')).length-new Set(['hero','copy'].flatMap(k=>JSON.parse(localStorage['bur.'+k+'.1']).parts.map(p=>p[0]))).size,note:localStorage['bur.lock.1']??null}})
 const run=(claims,secs)=>Promise.all([a,b].map((p,i)=>p.evaluate('void 0;('+writer+')('+JSON.stringify([i+1,secs,claims])+')')))
 // One page thinks for two seconds. If the other answers meanwhile, they live in different processes and the race is a real one.
 const think=a.evaluate(()=>{const t=Date.now();while(Date.now()-t<2000);}),t1=Date.now();await new Promise(r=>setTimeout(r,200));await b.evaluate(()=>1);note('differentProcesses',Date.now()-t1<1500);await think
 await seed();note('noteOnly',{writers:await run(false,25),end:await state()})
 await seed();note('claims',{writers:await run(true,12),end:await state()})
 // The game: the second tab asks, the first saves what it has not saved yet and stops.
 await a.evaluate(h=>{localStorage.clear();localStorage['bur.hero.1']=JSON.stringify(h)},hero);const ready=p=>p.waitForFunction(()=>typeof journeyStatus==='function'&&typeof hunting!=='undefined'&&typeof time!=='undefined'&&time>0,null,{timeout:120000})
 const g=await page('?journey=1');await ready(g);await g.evaluate(()=>{hide();s.gold=123456});const t=Date.now(),h=await page('?journey=1');await ready(h)
 note('game',{second:await h.evaluate(()=>({gold:s.gold,held:journeyClaim.held,saves:save()})),first:await g.evaluate(()=>({lost:journeyClaim.lost,saves:save(),words:journeyStatus()})),secondAgain:await h.evaluate(()=>save()),openedMs:Date.now()-t})
 const title=await page('#heroes');const words=[];title.on('dialog',d=>{words.push(d.message().split('\n')[0]);d.accept()});await title.click('[data-erase="1"]');await title.waitForTimeout(500);note('deleteWhilePlayed',{words,still:await title.evaluate(()=>localStorage['bur.hero.1']!=null)})
 await h.close();await g.close();await title.reload();await title.click('[data-erase="1"]');await title.waitForTimeout(800);note('deleteAfter',await title.evaluate(()=>Object.keys(localStorage).filter(k=>/\.1(\.|$)/.test(k))))
 fs.writeFileSync(root+'/docs/data/core14/two-tabs.json',JSON.stringify(out,null,1)+'\n');await c.close();process.exit()
})().catch(e=>{console.log('!!',e.stack);process.exit(1)})
