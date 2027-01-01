const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8')
const source=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0])
  .filter(f=>f!=='three.min.js'&&f!=='scene.js').map(read).join('\n')
// Developer tools, tagged data-dev in index.html. The page adds them only with ?lab=1.
const tools=[...read('index.html').matchAll(/<script data-dev src="([^"]+)"/g)].map(m=>m[1])
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
function load({store={},random=Math.random,search='',now=1e12,open=false,dev=false,smallMap=false,patch=x=>x,extra={}}={}){
  const noop=()=>{},ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>({addColorStop:noop,width:40}))}),elements={},clock={now}
  const el=()=>({setAttribute:noop,style:{setProperty:noop},classList:{toggle:noop},getContext:()=>ctx,width:220,height:220,innerHTML:'',textContent:''})
  const math=Object.create(Math);math.random=random
  const env={Math:math,Date:{now:()=>clock.now},document:{getElementById:id=>elements[id]??=el(),createElement:el},location:{search,pathname:'/',assign(to){env.left=to},reload(){env.reloads=(env.reloads||0)+1}},URLSearchParams,localStorage:store,
    innerWidth:393,innerHeight:852,devicePixelRatio:1,performance,requestAnimationFrame:noop,console:{...console,warn:noop},createScene(){throw Error("2D")},...extra}
  const code=open?source.replace('open:false','open:true'):source
  vm.createContext(env);vm.runInContext(patch(smallMap?code.replace("crossing?.journey?'4'","crossing?.journey?'1'"):code),env)
  if(dev)Object.assign(env,{fetch:async f=>({ok:true,text:async()=>read(f)})}),env.document.scripts=[...read('index.html').matchAll(/<script (?:data-dev )?src="([^"]+)"/g)].map(m=>({getAttribute:()=>m[1].split('?')[0]}))
  if(dev)for(const f of tools)vm.runInContext(read(f),env)
  return Object.assign(code=>vm.runInContext(code,env),{store,elements,env,clock})
}
// A hero as the game would read him from a store, in one piece and with the number of a plain text, so it can be put into a slot again. copy: the older generation.
function heroIn(store,slot='1',{space='bur',copy=false}={}){
  const env={localStorage:store};vm.runInNewContext(read('save-format.js')+'\n'+read('storage.js')+'\n;this.places=heroStorage('+JSON.stringify(space)+')',env)
  const found=copy?{hero:env.places.readCopy(slot),state:'copy'}:env.places.read(slot);if(!found.hero)throw Error('no hero: '+found.state)
  return {...JSON.parse(JSON.stringify(found.hero)),v:2}
}
module.exports={load,seeded,heroIn}
