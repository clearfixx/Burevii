const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync(__dirname+'/../dist/'+name,'utf8')
const clips=JSON.parse(read('audio-bank.json'))
const button={setAttribute(k,v){this[k]=v}},events={},sources=[]
let fetched=0,active=false,master
class AudioContext {
 currentTime=0
 resume(){active=true}
 suspend(){active=false}
 createGain(){const level={gain:{setTargetAtTime(v){this.value=v}},connect(target){this.target=target},disconnect(){}}; master??=level.gain; return level}
 decodeAudioData(bytes){
   const key=Object.keys(clips).find(k=>Buffer.from(bytes).toString('base64')===clips[k])
   assert(key&&bytes.byteLength>2000)
   return key
 }
 createBufferSource(){
   return {playbackRate:{},connect(level){this.level=level},start(){sources.push(this)},stop(){this.onended?.()},disconnect(){}}
 }
}
const env={river:{half:35},AudioContext,atob,D:Math.hypot,hero:{x:0,y:158,walk:true},world:{id:0},crossing:{mode:'light'},time:2,
 document:{createElement:()=>button,addEventListener(k,v){events[k]=v}},
 fetch:async()=>{fetched++;return {ok:true,json:async()=>clips}},say:assert.fail}
const sound=vm.runInNewContext(read('sound.js')+'\ninstallSound({append(){}})',env)
async function test(){
 assert.equal(fetched,0)
 await button.onclick()
 assert(active);assert.equal(sources.length,4)
 const volume=name=>sources.find(n=>n.buffer===name).level.gain.value
 assert(volume('fire')>0);assert.equal(volume('cave'),0)
 sound.move(11);sound.move(11)
 assert.equal(sources.at(-1).buffer,'step')
 env.hero.walk=false;sound.move(23)
 assert.equal(sources.length,5)
 env.hero.y=-95;sound.move(0);assert.equal(volume('fire'),0)
 env.crossing.fire=[-65,-590]
 env.world.river={y:-755}
 env.hero.x=-65;env.hero.y=-590;sound.move(0)
 assert(volume('fire')>0)
 const bank=volume('river')
 env.hero.y=-755;sound.move(0)
 assert(volume('river')>bank&&bank>0)
 env.world={id:1,river:{y:-400}};sound.transition()
 assert.equal(volume('river'),0)
 env.hero.y=-400;sound.move(0)
 assert(volume('river')>0);assert.equal(volume('fire'),0)
 env.hero.x=0;env.hero.y=-95
 env.world={id:2,halls:[]};sound.transition()
 assert.equal(volume('river'),0)
 assert(volume('cave')>0);assert.equal(volume('wind'),0)
 sound.strike(env.hero,true,false);assert.equal(sources.at(-1).buffer,'hit')
 sound.strike(env.hero,false,true);assert.equal(sources.at(-1).buffer,'block')
 env.document.hidden=true;await events.visibilitychange();assert(!active)
 env.document.hidden=false;await events.visibilitychange();assert(active)
 await button.onclick();assert(!active)
 sound.strike(env.hero,true,false);assert.equal(sources.length,7)
 await button.onclick();assert.equal(fetched,1);assert.equal(sources.length,7)
 const wolf={pack:true,x:0,y:-95},bear={kind:'bear',x:0,y:-95}
 sound.enemy(wolf);sound.enemy(bear)
 assert.equal(sources.length,8);assert.equal(sources.at(-1).buffer,'wolf')
 env.time+=3;sound.enemy(wolf);sound.enemy(bear)
 assert.equal(sources.length,9);assert.equal(sources.at(-1).buffer,'bear')
 env.time+=3;sound.enemy({...bear,kind:'mage'})
 assert.equal(sources.at(-1).buffer,'troll')
 env.time+=3;sound.enemy({...bear,kind:'goblin'})
 assert.equal(sources.at(-1).buffer,'goblin')
 for(const key of ['chest','coin','forge','level']){
   sound.cue(key);assert.equal(sources.at(-1).buffer,key)
 }
 env.crossing.journey='1'
 env.crossing.menuOpen=true
 await sound.refresh()
 assert(!active);assert.equal(master.value,0)
 env.document.hidden=true;await events.visibilitychange()
 env.document.hidden=false;await events.visibilitychange()
 assert(!active)
 sound.strike(env.hero,true,false);sound.cue('coin');sound.enemy({...wolf})
 assert.equal(sources.length,15)
 env.bureviiPrefs={volume:35,ambience:0,effects:65}
 env.crossing.menuOpen=false
 await sound.refresh()
 assert(active);assert.equal(master.value,.35)
 for(const node of sources){
   assert.equal(node.level.target.gain.value,node.loop?0:.65)
   assert.equal(node.level.target.target.gain,master)
 }
 env.bureviiPrefs={volume:70}
 await sound.refresh()
 assert(sources.every(node=>node.level.target.gain.value===1))
 // Without StereoPanner the old graph is retained even for off-axis hits.
 const left={x:-80,y:-95},right={x:80,y:-95}
 sound.strike(left,false,false,env.hero)
 assert.equal(sources.at(-1).level.target.gain.value,1)
 AudioContext.prototype.createStereoPanner=()=>({
   pan:{},connect(level){this.target=level},disconnect(){this.disposed=true}
 })
 sound.strike(env.hero,false,true,left)
 const incoming=sources.at(-1)
 assert.equal(incoming.level.pan.value,-.72)
 incoming.stop()
 assert(incoming.level.disposed)
 sound.strike(right,true,false,env.hero)
 assert.equal(sources.at(-1).level.pan.value,.72)
 env.time+=8
 sound.enemy({...left,pack:true})
 assert.equal(sources.at(-1).level.pan.value,-.72)
 sound.strike({x:12,y:-95},false,false,env.hero)
 assert(Math.abs(sources.at(-1).level.pan.value-.18)<1e-6)
 sound.cue('coin')
 assert.equal(sources.at(-1).level.pan,undefined)
 env.hero.walk=true
 const step=(x,y,key)=>{
   Object.assign(env.hero,{x,y})
   const before=sources.length
   sound.move(22)
   assert.equal(sources.length,before+1)
   assert.equal(sources.at(-1).buffer,key)
   sources.at(-1).stop()
 }
 step(0,0,'stone')
 env.world={id:1,river:{y:-400,crossings:[[-70,42],[262,46]]}}
 sound.transition()
 step(-70,-360,'step')
 step(-70,-361,'wood')
 step(262,-400,'wood')
 step(308,-438,'wood')
 step(309,-438,'step')
 step(262,-440,'step')
 env.world={id:0,river:{y:-755,crossings:[[0,40]]}}
 step(0,-755,'wood')
 for(const key of ['cleave','whirl']){
   sound.cue(key)
   assert.equal(sources.at(-1).buffer,key)
   sources.at(-1).stop()
 }
 const count=sources.length
 await button.onclick();sound.cue('coin');assert.equal(sources.length,count)
 env.crossing.menuOpen=true;await sound.refresh()
 env.crossing.menuOpen=false;await sound.refresh()
 assert(!active);assert.equal(fetched,1)
 console.log('sound passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
