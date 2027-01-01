// CORE-14E. What one save costs the main thread in Chrome, before and after, with the processor slowed down ×1, ×4 and ×6. The real game, one more thing in the queue each time.
// OLD=/folder/of/v138/dist PLAYWRIGHT=… CHROME=… node tools/audit/save-cost.cjs     → docs/data/core14/save-cost.json. An estimate for phones: no phone was there.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require(process.env.PLAYWRIGHT||'playwright'),root=path.join(__dirname,'../..'),TYPES={html:'text/html',js:'text/javascript',css:'text/css'}
let dist;const server=http.createServer((q,r)=>fs.readFile(dist+decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'),(e,b)=>{r.writeHead(e?404:200,{'content-type':TYPES[q.url.split('?')[0].split('.').pop()]||(/^\/(\?|$)/.test(q.url)?'text/html':'application/octet-stream'),'cache-control':'no-store'});r.end(b)})).listen(0)
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),out={rows:[]},hero=JSON.parse(fs.readFileSync(root+'/tests/fixtures/save-v138.json'))
 for(const [way,dir] of [['before',process.env.OLD],['after',root+'/dist']])for(const queue of [0,1000,6000,20000]){
  dist=dir;const c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage(),url='http://127.0.0.1:'+server.address().port+'/';await p.goto(url)
  await p.evaluate(([h,n])=>{localStorage['bur.hero.1']=JSON.stringify({...h,pendingDrops:Array.from({length:n},(_,i)=>({j:i%6,q:i%4,n:9+i%90,level:20,ilvl:20+i%8,pre:i%5,stat:1}))})},[hero,queue])
  await p.goto(url+'?journey=1');await p.waitForFunction(()=>typeof hunting!=='undefined'&&typeof time!=='undefined'&&typeof journeyStatus==='function',null,{timeout:120000});const cdp=await c.newCDPSession(p)
  for(const slow of [1,4,6]){
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:slow})
   const r=await p.evaluate(async()=>{crossing.menuOpen=true;const nap=ms=>new Promise(r=>setTimeout(r,ms)),run=async f=>{const t=[];for(let i=0;i<40;i++){pendingDrops.push({j:1,q:1,n:9,level:3+i%9});s.gold++;const a=performance.now();if(!f())throw Error(saveIssue);t.push(performance.now()-a);await nap(20)}t.sort((a,b)=>a-b);return {p50:+t[20].toFixed(2),p95:+t[37].toFixed(2),most:+t[39].toFixed(2)}}
    const usual=await run(()=>save()),leaving=await run(()=>save(true)),n=Object.keys(localStorage).reduce((n,k)=>n+k.length+localStorage[k].length,0);return {usual,leaving,chars:n}})
   out.rows.push({way,queue,slow,...r});console.log(way,queue,'×'+slow,JSON.stringify(r))
  }
  await c.close()
 }
 fs.mkdirSync(root+'/docs/data/core14',{recursive:true});fs.writeFileSync(root+'/docs/data/core14/save-cost.json',JSON.stringify(out,null,1)+'\n');process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
