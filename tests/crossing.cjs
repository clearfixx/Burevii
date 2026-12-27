// Run with node tests/crossing.cjs. No GPU or DOM is required.
// Exercise scene construction with a recording renderer, not shader compilation.
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
const three = require('../dist/three.min.js')
const read = file => fs.readFileSync(path.join(__dirname,'../dist',file),'utf8')
const source = [...read('index.html').matchAll(/<script src="([^"]+)"/g)]
  .map(m=>m[1]).filter(s=>s!=='three.min.js').map(read).join('\n')
function run(search) {
  let scene, reads=0, writes=0
  class Renderer {
    info={}
    shadowMap={}
    setSize(){}
    setPixelRatio(){}
    render(world){scene=world}
  }
  const noop=()=>{}
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop})
  const canvas=()=>({style:{},getContext:()=>ctx,width:220,height:220})
  const storage={get bur1(){reads++;return ''}, set bur1(value){writes++}}
  const env={THREE:{...three,WebGLRenderer:Renderer},document:{getElementById:canvas,createElement:canvas},
    location:{search},localStorage:storage,innerWidth:393,innerHeight:852,devicePixelRatio:3,
    requestAnimationFrame:noop,URLSearchParams,console}
  const state=vm.runInNewContext(source+'\nrender3d(.016);save();({hero,mobs,seed,solids,crossing})',env)
  const land=scene.children.find(o=>o.geometry?.attributes.color)
  return {reads,writes,location:[state.hero.x,state.hero.y],seed:state.seed,
    layout:JSON.stringify([state.mobs,state.solids]),triangles:land.geometry.attributes.position.count/3,
    planes:scene.children.filter(o=>o.material?.map?.isCanvasTexture).length}
}
const normal=run('')
assert.deepEqual(normal.location,[0,80])
assert.equal(normal.reads,1)
assert.equal(normal.writes,1)
assert.equal(normal.triangles,233280)
for(const [view,position] of Object.entries({bank:[0,-610],bridge:[0,-755],ruins:[-131,-855]})){
  const before=run('?art=base&view='+view)
  const after=run('?art=day&view='+view)
  for(const result of [before,after]){
    assert.deepEqual(result.location,position)
    assert.equal(result.reads+result.writes,0)
    assert.equal(result.seed,normal.seed)
  }
  assert.equal(before.layout,after.layout)
  assert.equal(before.planes,0)
  assert.equal(after.planes,1)
  assert(after.triangles+2<before.triangles)
  console.log(view, before.triangles, after.triangles+2)
}
