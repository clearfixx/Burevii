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
console.log('pause passed')
