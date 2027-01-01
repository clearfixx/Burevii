// CORE-13B, CORE-14E. The browser process is killed in the middle of play: how many of the last seconds are missing on the disk.
// Three ways to keep the same hero: before (v138: the whole text twice), after (CORE-14, localStorage), indexed (CORE-14 records in IndexedDB).
// PLAYWRIGHT=/path/to/playwright CHROME=/path/to/chrome node tools/audit/crash.cjs [--every 5.3] [--only after] [--queues 0,6000]     → docs/data/core14/crash.json
// The hero lies on the disk already when the play starts, as he does for a player who comes back.
// A victory at 338 an hour saves about every 5.3 seconds. Takes an hour for everything: every row waits for its longest session.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),{chromium}=require(process.env.PLAYWRIGHT||'playwright'),arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1]}
const wait=ms=>new Promise(r=>setTimeout(r,ms)),root=path.join(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),SECONDS=(process.env.SECONDS||"65,95,130,170,215").split(",").map(Number),every=+arg('every',5.3)*1000
const page='<script>'+read('dist/save-format.js')+'</script><script>'+read('dist/storage.js')+'</script><script>'+read('tools/saves/shelves.cjs')+'</script><script>hero0='+read('tests/fixtures/save-v138.json')+'</script>'
const site='http://127.0.0.1:',server=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html;charset=utf-8'});r.end(page)}).listen(0),opts={executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']}
// Inside the page. played carries the moment of the save.
async function play([way,queue,secs,every,seed]){
 const nap=ms=>new Promise(r=>setTimeout(r,ms)),hero=validateHero(structuredClone(hero0)),thing=i=>({j:i%6,q:i%4,n:9+i%90,level:20,ilvl:20+i%8,pre:i%5,stat:1});hero.pendingDrops=Array.from({length:queue},(_,i)=>thing(i))
 let put
 if(way==='before'){hero.v=2;put=()=>{const t=JSON.stringify(hero);localStorage['bur.hero.1']=t;localStorage['bur.copy.1']=t}}
 else{const on=way==='after'?shelf:await bureviiShelves.remembered(bureviiShelves.indexed('burevii',way==='strict'?'strict':'relaxed')),places=heroStorage('bur',on),f=places.read('1'),s=places.session('1',f);if(f.hero)hero.pendingDrops=f.hero.pendingDrops;window.on=on;put=()=>{const no=s.save(hero);if(no)throw Error(no)}}
 if(seed){put();if(window.on)await on.flush();return}
 const t0=Date.now();window.cost=[]
 while(Date.now()-t0<secs*1000){hero.pendingDrops.push(thing(1));hero.played=Date.now();const a=performance.now();put();cost.push(performance.now()-a);window.last=hero.played;await nap(Date.now()-t0+every>=secs*1000?every*.4:every)}
}
async function found(way){const on=way==='before'||way==='after'?shelf:await bureviiShelves.remembered(bureviiShelves.indexed()),f=heroStorage('bur',on).read('1');return {state:f.state,played:f.hero?.played??null,queue:f.hero?.pendingDrops.length??null}}
async function one(way,queue,secs){
 const dir=fs.mkdtempSync(os.tmpdir()+'/k-'),url=site+server.address().port+'/';let c=await chromium.launchPersistentContext(dir,opts),p=await c.newPage();await p.goto(url)
 await p.evaluate('void 0;'+play+';play('+JSON.stringify([way,queue,secs,every,true])+').then(()=>window.ready=1)');await p.waitForFunction(()=>window.ready);await c.close()
 c=await chromium.launchPersistentContext(dir,opts);p=await c.newPage();await p.goto(url)
 await p.evaluate('void 0;'+play+';window.run=play('+JSON.stringify([way,queue,secs,every])+').then(()=>window.over=Date.now(),e=>window.over=String(e))');await p.waitForFunction(()=>window.over,null,{timeout:secs*1000+60000})
 const [last,over,cost]=await p.evaluate(()=>[window.last,window.over,window.cost]);if(typeof over==='string')throw Error(over)
 const killedAt=Date.now();process.kill(+fs.readlinkSync(dir+'/SingletonLock').split('-').pop(),'SIGKILL');await wait(900);for(const f of ['SingletonLock','SingletonCookie','SingletonSocket'])try{fs.unlinkSync(dir+'/'+f)}catch{}
 c=await chromium.launchPersistentContext(dir,opts);p=await c.newPage();await p.goto(url);const f=await p.evaluate(way=>eval('('+way[1]+')')(way[0]),[way,found.toString()]);await c.close();fs.rmSync(dir,{recursive:true,force:true})
 return {seconds:secs,state:f.state,lost:f.played==null?secs:+((killedAt-f.played)/1000).toFixed(1),behind:f.played==null?null:+((last-f.played)/1000).toFixed(1)}
}
;(async()=>{
 const file=path.join(root,'docs/data/core14/crash.json');fs.mkdirSync(path.dirname(file),{recursive:true});const out=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{rows:[]}
 for(const queue of arg('queues','0,1000,6000,20000').split(',').map(Number))for(const way of arg('only','before,after,indexed').split(',')){
  const runs=await Promise.all(SECONDS.map(s=>one(way,queue,s)));out.rows=out.rows.filter(r=>!(r.way===way&&r.queue===queue&&r.every===every/1000));out.rows.push({way,queue,every:every/1000,runs});console.log(way,queue,runs.map(r=>r.lost+(r.state==='good'?'':' '+r.state)).join(' · '));fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n')
 }
 process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
