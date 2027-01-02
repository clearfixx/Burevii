const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const src=fs.readFileSync(__dirname+'/../dist/crossing.js','utf8')
const handlers={}
const listen=(name,fn)=>handlers[name]=fn
const document={addEventListener:listen,hidden:false}
const drawer={open:false,contains:target=>target===drawer}
let stopped=0
const env={document,window:{addEventListener:listen},drawer,title:{focus(){}},modal:false,crossing:{},stop(){stopped++}}
vm.runInNewContext(src.slice(src.indexOf('function installJourneyPause'),src.indexOf('function crossingMenu'))+'installJourneyPause(drawer,title)',env)
document.hidden=true
handlers.visibilitychange()
assert(drawer.open&&env.crossing.menuOpen)
document.hidden=false
handlers.visibilitychange()
assert(drawer.open)
function event(type,target,repeat=false){
 let blocked=false
 handlers[type]({target,repeat,code:'Escape',preventDefault(){blocked=true},stopPropagation(){}})
 return blocked
}
for(const type of ['pointerdown','click']){
 assert(event(type,{}))
 assert(!event(type,drawer))
 assert(drawer.open)
}
assert(event('keydown'))
assert(!drawer.open)
event('keydown',null,true)
assert(!drawer.open)
env.modal=true
handlers.pagehide()
assert(!event('keydown'))
assert(!drawer.open)
env.modal=false
event('keydown')
assert(drawer.open)
assert.equal(stopped,3)
// Exercise the real pause slider without a browser or an AudioContext.
{
 const slider={},percent={},alert={}
 const label={querySelector:key=>key==='input'?slider:key==='output'?percent:alert}
 const storage={'bur.settings':'{"weather":"storm","quality":"low","volume":70}'}
 const prefs={volume:70,weather:'light'}
 const row=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/storage.js','utf8')+src.slice(src.indexOf('    const prefs=globalThis.bureviiPrefs'),src.indexOf('    const balance='))+'volumeRow',{
   document:{createElement:()=>label},localStorage:storage,bureviiPrefs:prefs
 })
 row('volume','Гучність')
 slider.value='0';slider.oninput();slider.onchange()
 assert.equal(percent.value,'0%')
 assert.deepEqual(JSON.parse(storage['bur.settings']),{weather:'storm',quality:'low',volume:0})
 row('ambience','Оточення')
 assert.equal(slider.value,100)
 slider.value='15';slider.oninput();slider.onchange()
 assert.equal(JSON.parse(storage['bur.settings']).ambience,15)
 assert.equal(JSON.parse(storage['bur.settings']).volume,0)
 row('volume','Гучність')
 storage["bur.settings"]="{"
 slider.value="55";slider.oninput();slider.onchange()
 assert.equal(prefs.volume,55);assert.match(alert.textContent,/лише/)
}
console.log('pause passed')

// Exercise the real frame loop during context loss, including a hidden restore.
{
 const game=fs.readFileSync(__dirname+'/../dist/game.js','utf8')
 const events={},on=(k,fn)=>events[k]=fn
 const resume={focus(){}},reload={},status={}
 const panel={setAttribute(){},querySelector:()=>status,querySelectorAll:()=>[resume,reload],
  showModal(){this.open=true},close(){this.open=false}}
 let lost=true,frames=0,ticks=0,saves=0
 const canvas={addEventListener:on,getContext:()=>({isContextLost:()=>lost})}
 const ctx={window:{addEventListener:on},document:{body:{append(){}},addEventListener:on,
  createElement:()=>panel,hidden:false},$:()=>canvas,gameSound:null,stop(){},journeyKey:'hero',
  save(){saves++;return true},requestAnimationFrame(){},last:10,impact:0,modal:false,crossing:{},
  render3d(dt){assert.equal(dt,0);frames++},draw(){},tick(){ticks++}}
 vm.runInNewContext(game.slice(game.indexOf('function guardDisplay'),game.indexOf('\nrequestAnimationFrame(loop)\n')),ctx)
 events.webglcontextlost({preventDefault(){}})
 ctx.loop(30000)
 assert(panel.open&&resume.hidden&&saves===1&&!ticks)
 ctx.document.hidden=true;events.visibilitychange()
 lost=false;events.webglcontextrestored()
 assert.equal(frames,0)
 ctx.document.hidden=false;events.visibilitychange()
 assert.equal(frames,1)
 ctx.loop(60000);assert(!ticks&&!resume.hidden)
 resume.onclick();ctx.loop(90000);assert(!ticks&&!panel.open)
 ctx.loop(90016);assert.equal(ticks,1)
 ctx.modal=true
 events.webglcontextlost({preventDefault(){}})
 events.webglcontextrestored();resume.onclick()
 ctx.loop(90032);assert(ctx.modal&&ticks===1)
}
