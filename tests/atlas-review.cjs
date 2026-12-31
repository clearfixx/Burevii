const {load}=require('./runtime'),assert=require('node:assert/strict')
const g=load({search:'?world=west&art=light&view=free&march=4&ux=hud'})
assert(g('places.every(p=>{const d=approachPlace(...p);return !blocked(d.x,d.y)&&findPath(hero,d,16).whole&&findPath(d,hero,16).whole})'))
const draw=g('(canvas,local,center)=>atlas(canvas,true,false,center,atlasWindow(local,center))')
const ctx=new Proxy({measureText:str=>({width:str.length*19})},{get:(o,k)=>o[k]??(()=>{})})
const c={width:880,height:980,getContext:()=>ctx}
for(const [,x,y] of g('places'))for(const local of [false,true]){
 draw(c,local,{x,y})
 assert(c.titles.length)
 for(const [i,a] of c.titles.entries()){
   assert(a.x>=a.w/2&&a.x<=880-a.w/2&&a.y>21&&a.y<959)
   for(const b of c.titles.slice(i+1))
     assert(Math.abs(a.x-b.x)>(a.w+b.w)/2||Math.abs(a.y-b.y)>42)
 }
}
g('showMap(-1,true)')
const el=g.elements.atlas
el.width=880;el.height=980
for(const width of [320,393,430,880]){
 el.getBoundingClientRect=()=>({left:11,top:45,width,height:width*980/880})
 for(const key of ['atlasNear','atlasAll']){
   g.elements[key].onclick()
   const a=el.titles.find(t=>t.name==='Табір Вільних')
   assert(a)
   el.onclick({clientX:11+a.x*width/880,clientY:45+a.y*width/880})
   assert(g('(()=>{let end=goal;while(end?.next)end=end.next;return end?.x===0&&end.y===218})()'))
 }
}
console.log(g('places.length'),'landmarks, both directions, both scales')
