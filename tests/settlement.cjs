const assert=require('node:assert/strict')
const {load}=require('./runtime')
function sample(mode,quality){
 const g=load({search:'?art='+mode+'&world=west&view=hut&ux=hud'})
 g.env.bureviiPrefs={quality}
 const [x,y]=g('cabinPoint(-29,119,-13)')
 assert(Math.abs(x+170)<1&&Math.abs(y+728)<2)
 const points=[],noop=()=>{}
 const ctx={save:noop,restore:noop,fillRect:noop,createRadialGradient(x,y){
   points.push([x,y]);return {addColorStop:noop}
 }}
 const draw=g('chimneyAir')
 draw(ctx,1.4)
 assert.equal(points.length,quality==='low'?7:13)
 const snapshot=points.splice(0)
 draw(ctx,2)
 assert.notDeepEqual(points,snapshot)
 points.length=0;g('cam=160;cx=0');draw(ctx,1)
 assert.equal(points.length,0)
 return snapshot
}
const calm=sample('light','normal'),storm=sample('snow','normal')
assert(storm.some(([x],i)=>x>calm[i][0]+10))
sample('evening','low')
console.log('Chimney projection, wind, visibility and low quality passed')
