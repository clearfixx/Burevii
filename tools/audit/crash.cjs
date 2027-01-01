// CORE-13B. The browser process is killed in the middle of play: how many of the last seconds are missing on the disk. Saves every 1.5 s, by size.
// PLAYWRIGHT=/path/to/playwright CHROME=/path/to/chrome node tools/audit/crash.cjs     → docs/data/core13/crash.json. Takes about 15 minutes.
const fs=require('fs'),os=require('os'),http=require('http'),{chromium}=require(process.env.PLAYWRIGHT||'playwright');const wait=ms=>new Promise(r=>setTimeout(r,ms))
const srv=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'});r.end('<p>x')}).listen(0)
;(async()=>{const site='http://127.0.0.1:'+srv.address().port+'/',res={seconds:[70,95,130,165,200]};const o={executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']}
const one=async(chars,secs)=>{const dir=fs.mkdtempSync(os.tmpdir()+'/k-');let c=await chromium.launchPersistentContext(dir,o),p=await c.newPage();await p.goto(site)
 await p.evaluate(async([chars,secs])=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),pad='x'.repeat(chars),t0=Date.now();window.t0=t0;while(Date.now()-t0<secs*1000){localStorage.a=JSON.stringify({n:Date.now()-t0,pad});localStorage.b=localStorage.a;window.n=Date.now()-t0;await w(1500)}},[chars,secs])
 const last=await p.evaluate(()=>n);process.kill(+fs.readlinkSync(dir+'/SingletonLock').split('-').pop(),'SIGKILL');await wait(800);for(const f of ['SingletonLock','SingletonCookie','SingletonSocket'])try{fs.unlinkSync(dir+'/'+f)}catch{}
 c=await chromium.launchPersistentContext(dir,o);p=await c.newPage();await p.goto(site);const r=await p.evaluate(()=>{try{return JSON.parse(localStorage.a||'null')?.n??null}catch{return 'broken'}});await c.close();return r==null?'nothing':Math.round((last-r)/100)/10}
res.lost={};for(const chars of [3000,14000,110000,340000]){res.lost[chars]=await Promise.all([70,95,130,165,200].map(s=>one(chars,s)));console.log(chars,JSON.stringify(res.lost[chars]))}
fs.writeFileSync(__dirname+'/../../docs/data/core13/crash.json',JSON.stringify(res,null,1)+'\n');process.exit()})()
