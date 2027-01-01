// CORE-14D, CORE-14E. The real game in Chrome: hidden, closed, killed, out of room, in two tabs, with spoiled parts.
// OLD=/folder/of/v138/dist PLAYWRIGHT=… CHROME=… node tools/audit/save-accidents.cjs     → docs/data/core14/accidents.json
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),{chromium}=require(process.env.PLAYWRIGHT||'playwright'),root=path.join(__dirname,'../..'),now=root+'/dist',out={}
const hero={...JSON.parse(fs.readFileSync(root+'/tests/fixtures/save-v138.json')),pendingDrops:Array.from({length:650},(_,i)=>({j:i%6,q:i%4,n:9+i%90,level:20}))},note=(k,v)=>{out[k]=v;console.log(k,JSON.stringify(v))},wait=ms=>new Promise(r=>setTimeout(r,ms))
const TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml'};let dist=now
const server=http.createServer((q,r)=>{const f=decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html');fs.readFile(dist+f,(e,b)=>{r.writeHead(e?404:200,{'content-type':(TYPES[f.split('.').pop()]||'application/octet-stream')+';charset=utf-8','cache-control':'no-store'});r.end(b)})}).listen(0)
const opts={executablePath:process.env.CHROME||'/usr/bin/google-chrome',viewport:{width:390,height:844},args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
;(async()=>{
 const site='http://127.0.0.1:'+server.address().port+'/',dir=fs.mkdtempSync(os.tmpdir()+'/acc-'),errors=[];let c,p
 const page=async()=>{const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));return p},start=async()=>{c=await chromium.launchPersistentContext(dir,opts);p=await page()}
 const kill=async()=>{process.kill(+fs.readlinkSync(dir+'/SingletonLock').split('-').pop(),'SIGKILL');await wait(1200);for(const f of ['SingletonLock','SingletonCookie','SingletonSocket'])try{fs.unlinkSync(dir+'/'+f)}catch{};await start()}
 const play=async(p_=p)=>{await p_.goto(site+'?journey=1');await p_.waitForFunction(()=>typeof hunting!=='undefined'&&typeof journeyStatus==='function'&&typeof time!=='undefined'&&time>0||document.body.innerText.includes('Подорож недоступна'),null,{timeout:120000});await p_.evaluate(()=>{hide();crossing.paused=false})}
 const sum=p_=>p_.evaluate(()=>[s.gold,s.k,s.bag.length,pendingDrops.length].join()),seed=()=>p.evaluate(h=>{localStorage.clear();localStorage['bur.hero.1']=JSON.stringify(h)},hero)
 await start();await p.goto(site);await seed();await play()
 note('opened',await p.evaluate(()=>({gold:s.gold,queue:pendingDrops.length,record:localStorage['bur.hero.1'].length,parts:Object.keys(localStorage).filter(k=>k.startsWith('bur.part.')).length,before:localStorage['bur.before.1'].length})))
 note('hidden',await p.evaluate(()=>{s.gold+=3;pendingDrops[3].protected=true;Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));const x=heroStorage().read('1').hero;return {gold:x.gold===s.gold,inQueue:x.pendingDrops[3].protected===true}}))
 await p.evaluate(()=>{s.gold+=4});const left=await sum(p);await p.goto('about:blank');await play();note('closedPage',{same:await sum(p)===left})
 // Two tabs of one browser.
 const second=await page();await play(second);await second.evaluate(()=>{s.gold=4321;save()});note('twoTabs',await p.evaluate(()=>{s.gold=1;const ok=save();return {olderSaved:ok,words:journeyStatus(),kept:heroStorage().read('1').hero.gold}}));note('twoTabsNewer',await second.evaluate(()=>({saved:save()})));await second.close()
 // Out of room.
 await play();note('full',await p.evaluate(()=>{const was=localStorage['bur.hero.1'];let n=3e6;localStorage.other='';while(n>20){try{localStorage.other+='x'.repeat(n)}catch{n>>=1}}s.gold+=500;for(let i=0;i<4000;i++)pendingDrops.push({j:1,q:1,n:9,level:20});const ok=save(),kept=localStorage['bur.hero.1']===was,words=journeyStatus(),whole=heroStorage().read('1').state;delete localStorage.other;pendingDrops.length=400;const later=save();return {ok,kept,whole,words,later,copied:!copyIssue}}))
 // Spoiled: a part of the queue, then the newest record.
 // journeyFailed keeps the page from writing once more while it leaves.
 const spoil=async f=>{await p.evaluate(()=>{s.gold=900;save();s.gold=901;pendingDrops.push(...Array.from({length:130},()=>({j:2,q:1,n:7,level:20})));save();journeyFailed=true});const was=await p.evaluate(f);await play();return {was,...await p.evaluate(()=>({gold:s.gold,queue:pendingDrops.length,words:msg,failed:journeyFailed,aside:!!localStorage['bur.broken.1'],saves:save()}))}}
 note('spoiledPart',await spoil(()=>{const old=JSON.parse(localStorage['bur.copy.1']).parts.map(x=>x[0]),id=JSON.parse(localStorage['bur.hero.1']).parts.map(x=>x[0]).find(x=>!old.includes(x));if(id)localStorage['bur.part.1.'+id]='[';return id?'частина лише нового покоління':'усі частини спільні'}))
 note('spoiledRecord',await spoil(()=>{localStorage['bur.hero.1']=localStorage['bur.hero.1'].slice(0,-40);return 'обірваний запис'}))
 // The old game over the new record, and the new one again.
 if(process.env.OLD){const text=await p.evaluate(()=>localStorage['bur.hero.1']);dist=path.resolve(process.env.OLD);await p.goto('about:blank');await p.goto(site+'?journey=1');await wait(2500);const mid=await p.evaluate(()=>[document.body.innerText.slice(0,80),localStorage['bur.hero.1']]);dist=now;note('oldGame',{words:mid[0].split('\n')[0],untouched:mid[1].length>=text.length-400});await play();note('newAgain',{failed:await p.evaluate(()=>journeyFailed)})}
 // Killed while playing: real victories, one each 10.6 seconds. IndexedDB: database.cjs
 const fight=async secs=>{const t0=Date.now();while(Date.now()-t0<secs*1000){await p.evaluate(()=>{hide();crossing.paused=false;hero.hp=calc().hp;const u=mobs.find(u=>!u.dead&&!u.pack&&!u.hunted);if(u)hit(hero,u,1e9);window.seen=[s.k,s.gold,pendingDrops.length]});await wait(10600)}return p.evaluate(()=>window.seen)}
 const check=async secs=>{const a=await fight(secs);await kill();await play();const b=await p.evaluate(()=>[s.k,s.gold,pendingDrops.length]);return {victoriesLost:a[0]-b[0],secondsLost:Math.round((a[0]-b[0])*10.6),whole:!(await p.evaluate(()=>journeyFailed))}}
 const rows=[];for(const secs of [75,120])rows.push({secs,...await check(secs)});note('killedLocal',rows)
 note('errors',errors);fs.writeFileSync(root+'/docs/data/core14/accidents.json',JSON.stringify(out,null,1)+'\n');await c.close();process.exit()
})().catch(e=>{console.log('!!',e.stack);process.exit(1)})
