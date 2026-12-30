// CORE-07.2. Who and what stands nearby, without asking everyone in the world. No drawing, no rules, nothing to save.
// Both indexes only narrow the search: exact distances are still checked by the caller, in the order of the original lists.
const space={
 cell:96,      // obstacles: side of a square
 margin:16,    // an obstacle is also listed in squares this close to it, so a body pushed out of it needs no second look
 yard:64,      // bodies: side of a square
 slack:32,     // farther than anybody moves within one tick
 few:64        // up to this many bodies a plain walk through the list is the fastest index
}
// ---- Obstacles. They stand still, so the squares are filled once and again only after the list has changed.
// An obstacle may shrink in place, but one that moves or grows must be put into the list anew.
const ground={cells:new Map(),count:-1,stale:true,built:0}
const nothing=Object.freeze([])
// Exact for any world up to half a million units across. No two squares share a key.
const square=(a,b)=>(a+8192)*16384+b+8192
for(const name of ['push','pop','shift','unshift','splice','sort','reverse'])Object.defineProperty(solids,name,{configurable:true,writable:true,value(...args){
 ground.stale=true
 return Array.prototype[name].apply(this,args)
}})
function surveyGround(){
 const {cell,margin}=space
 ground.cells.clear()
 for(const o of solids){
  const [x,y,r]=o,m=r+margin
  for(let a=Math.floor((x-m)/cell);a<=Math.floor((x+m)/cell);a++)for(let b=Math.floor((y-m)/cell);b<=Math.floor((y+m)/cell);b++){
   const k=square(a,b),list=ground.cells.get(k)
   if(list)list.push(o);else ground.cells.set(k,[o])
  }
 }
 ground.count=solids.length;ground.stale=false;ground.built++
}
// Everything that may touch the point, in the order of the list.
function solidsAt(x,y){
 if(ground.stale||ground.count!==solids.length)surveyGround()
 return ground.cells.get(square(Math.floor(x/space.cell),Math.floor(y/space.cell)))||nothing
}
// Everything that may touch the box, each once, in the order of the list.
function solidsIn(x0,y0,x1,y1){
 if(ground.stale||ground.count!==solids.length)surveyGround()
 const {cell}=space,a0=Math.floor(Math.min(x0,x1)/cell),a1=Math.floor(Math.max(x0,x1)/cell),b0=Math.floor(Math.min(y0,y1)/cell),b1=Math.floor(Math.max(y0,y1)/cell)
 if(a0===a1&&b0===b1)return ground.cells.get(square(a0,b0))||nothing
 const found=new Set()
 for(let a=a0;a<=a1;a++)for(let b=b0;b<=b1;b++)for(const o of ground.cells.get(square(a,b))||nothing)found.add(o)
 return found.size<2?[...found]:solids.length<found.size*8?solids.filter(o=>found.has(o)):[...found].sort((p,q)=>solids.indexOf(p)-solids.indexOf(q))
}

// ---- Bodies. Filled at the start of a tick; within it nobody moves farther than the slack. Outside a tick the whole list answers.
const yard={at:null,list:null,size:-1,heads:new Int32Array(2048),next:new Int32Array(0)}
const slot=(a,b)=>(Math.imul(a,73856093)^Math.imul(b,19349663))&2047
function musterBodies(){
 const n=mobs.length
 if(n<=space.few){yard.at=null;return}
 if(yard.next.length<n)yard.next=new Int32Array(n*2)
 yard.heads.fill(-1)
 for(let i=0;i<n;i++){
  const u=mobs[i]
  if(u.dead)continue
  const k=slot(Math.floor(u.x/space.yard),Math.floor(u.y/space.yard))
  yard.next[i]=yard.heads[k];yard.heads[k]=i
 }
 yard.at=time;yard.list=mobs;yard.size=n
}
// Somebody has just been set down elsewhere: until the next tick the squares are not to be trusted.
function scatterBodies(){yard.at=null}
// Living bodies that may be within r of the point, in the order of mobs. The caller measures.
function bodiesNear(x,y,r){
 if(yard.at!==time||yard.list!==mobs||yard.size!==mobs.length)return mobs
 const m=r+space.slack,side=space.yard,found=[],seen=[]
 for(let a=Math.floor((x-m)/side);a<=Math.floor((x+m)/side);a++)for(let b=Math.floor((y-m)/side);b<=Math.floor((y+m)/side);b++){
  const k=slot(a,b)
  if(seen.includes(k))continue
  seen.push(k)
  for(let i=yard.heads[k];i>=0;i=yard.next[i]){
   const u=mobs[i]
   if(Math.abs(u.x-x)<=m+space.slack&&Math.abs(u.y-y)<=m+space.slack)found.push(i)
  }
 }
 found.sort((p,q)=>p-q)
 for(let i=0;i<found.length;i++)found[i]=mobs[found[i]]
 return found
}
