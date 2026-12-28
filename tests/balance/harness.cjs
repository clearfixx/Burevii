'use strict'
// Запускає код гри v9 (main 8e4803c) у node:vm без браузера: саме її досліджував аудит CORE-00.
// Копія у fixtures незмінна, тому зміни в dist/ не ламають доказ паритету.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'fixtures/game-v9',f),'utf8')
function load(random){
  const noop=()=>{},ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>({addColorStop:noop}))})
  const el=()=>({style:{},getContext:()=>ctx,width:220,height:220,innerHTML:'',textContent:''})
  const math=Object.create(Math);math.random=random
  const env={Math:math,document:{getElementById:el,createElement:el},location:{search:''},URLSearchParams,
    localStorage:{},innerWidth:393,innerHeight:852,devicePixelRatio:1,performance,
    requestAnimationFrame:noop,console:{...console,warn:noop}}
  const source=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1])
    .filter(f=>f!=='three.min.js'&&f!=='scene.js').map(read).join('\n')
  vm.createContext(env)
  vm.runInContext(source,env)
  return code=>vm.runInContext(code,env)
}
module.exports={load}
