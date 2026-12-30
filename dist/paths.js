// CORE-07.4. The way from here to there. Same lattice and same weights as before: where the old search succeeded, the route is the same.
// New: cells never share a key, places that cannot be reached are recognised at once, and the memory is reused.
const pathing={
 step:16,
 greed:1.35,    // progress toward the goal outweighs the shortest way
 most:60000,    // cells looked at in one search
 escape:400,    // a place from which one can walk this far is not a closed pocket
 look:1600,     // how far from a closed place a substitute is looked for
 detour:1600,   // a longer way round the river is walked in two legs, by the best crossing
 cells:0,probes:0 // of the last search, for the tests and the benchmark
}
// Bounds of the world the hero can walk in: left, top, right, bottom.
const walkable=()=>world.frame||(west?[west.left,Math.min(west.top,-1180),354,365]:[-354,-1180,354,365])
const slate={cost:new Float64Array(0),mark:new Uint8Array(0),state:new Uint8Array(0),
 cell:new Int32Array(4096),prev:new Int32Array(4096),price:new Float64Array(4096),score:new Float64Array(4096),heap:new Int32Array(4096)}
function widen(name,size){
 const old=slate[name]
 if(old.length>=size)return old
 const wide=new old.constructor(Math.max(size,old.length*2));wide.set(old)
 return slate[name]=wide
}
// The lattice is anchored at the walker, so that his first step is a whole one.
function lattice(x,y){
 const [left,top,right,bottom]=walkable(),{step}=pathing
 // A rim of one cell lies outside the world on every side.
 const i0=Math.ceil((left-x)/step)-1,j0=Math.ceil((top-y)/step)-1
 const cols=Math.floor((right-x)/step)-i0+2,rows=Math.floor((bottom-y)/step)-j0+2,size=cols*rows,wide=cols*2
 widen('cost',size).fill(Infinity,0,size);widen('mark',size).fill(0,0,size)
 const state=widen('state',size*4).fill(0,0,size*4)
 return {cols,size,start:-j0*cols-i0,
  x:c=>x+(c%cols+i0)*step,y:c=>y+(Math.floor(c/cols)+j0)*step,
  within:(i,j)=>i>0&&j>0&&i<cols-1&&j<rows-1,
  at:(px,py)=>[Math.round((px-x)/step)-i0,Math.round((py-y)/step)-j0],
  // The cell itself, or the middle of the step to its neighbour. Asked once, remembered for the whole search.
  shut(i,j,a,b){
   const k=(2*j+b)*wide+2*i+a
   if(!state[k])state[k]=blocked(x+(i+i0+a/2)*step,y+(j+j0+b/2)*step)?2:1
   return state[k]===2
  }}
}
// Can one walk out of here? Straight ahead first: in the open it takes a couple of dozen cells, in a pocket it runs dry.
// Marks: 1 leads out, 2 walled in, 3 being looked at.
function leadsOut(net,from){
 const {mark}=slate,{cols}=net
 if(mark[from])return mark[from]===1
 const seen=[from],stack=[from],x0=net.x(from),y0=net.y(from)
 let free=false
 mark[from]=3
 while(stack.length&&!free){
  const c=stack.pop(),i=c%cols,j=(c-i)/cols;pathing.probes++
  if(c===net.start||D(net.x(c)-x0,net.y(c)-y0)>=pathing.escape){free=true;break}
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
   const n=c+a+b*cols
   if(mark[n]===3||!net.within(i+a,j+b)||net.shut(i+a,j+b,0,0)||net.shut(i,j,a,b))continue
   if(mark[n]===1){free=true;continue}
   mark[n]=3;seen.push(n);stack.push(n)
  }
 }
 for(const c of seen)mark[c]=free?1:2
 return free
}
// The cell to walk to: null when the place itself will do, otherwise the nearest one that is not walled in.
function standIn(net,dest,radius){
 const [ci,cj]=net.at(dest.x,dest.y)
 // Square by square outwards: whoever is closer than the square already walked is surely the nearest left.
 const nearest=far=>{
  let list=[]
  for(let n=0;n<=Math.ceil(far/pathing.step);n++){
   for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j+=i===ci-n||i===ci+n?1:2*n||1)if(net.within(i,j)){
    const c=j*net.cols+i,d=D(net.x(c)-dest.x,net.y(c)-dest.y)
    if(d<far&&(c===net.start||!net.shut(i,j,0,0)))list.push([d,c])
   }
   if(!list.length)continue
   list.sort((a,b)=>a[0]-b[0])
   const sure=(n+.5)*pathing.step
   let k=0
   for(;k<list.length&&(list[k][0]<=sure||n>=far/pathing.step);k++)if(list[k][1]===net.start||leadsOut(net,list[k][1]))return list[k]
   list=list.slice(k)
  }
 }
 if(nearest(radius))return null
 return nearest(pathing.look)?.[1]??null
}
// Weighted A*. Returns the cells from the hero to the end, and how near to the place they lead.
function seek(net,dest,radius){
 const {cols}=net,{cost}=slate
 let {cell,prev,price,score,heap}=slate,made=0,held=0,end=0,best=Infinity
 const add=(c,p,g,f)=>{
  if(made===cell.length){for(const k of ['cell','prev','price','score','heap'])widen(k,made+1);({cell,prev,price,score,heap}=slate)}
  cell[made]=c;prev[made]=p;price[made]=g;score[made]=f
  let i=held++
  while(i){const up=(i-1)>>1;if(score[heap[up]]<=f)break;heap[i]=heap[up];i=up}
  heap[i]=made++
 }
 const take=()=>{
  const first=heap[0],last=heap[--held]
  if(held){
   let i=0
   while(2*i+1<held){
    let kid=2*i+1
    if(kid+1<held&&score[heap[kid+1]]<score[heap[kid]])kid++
    if(score[heap[kid]]>=score[last])break
    heap[i]=heap[kid];i=kid
   }
   heap[i]=last
  }
  return first
 }
 cost[net.start]=0;add(net.start,-1,0,0)
 let looked=0
 while(held&&looked<pathing.most){
  const n=take(),c=cell[n],g=price[n]
  if(cost[c]!==g)continue
  looked++
  const d=D(net.x(c)-dest.x,net.y(c)-dest.y)
  if(d<best){best=d;end=n}
  if(d<radius)break
  const i=c%cols,j=(c-i)/cols
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
   if(!a&&!b)continue
   const t=c+a+b*cols,sum=g+(a&&b?22.627:16)
   if(cost[t]<=sum||!net.within(i+a,j+b)||net.shut(i+a,j+b,0,0)||prev[n]>=0&&net.shut(i,j,a,b))continue
   cost[t]=sum
   add(t,n,sum,sum+pathing.greed*D(net.x(t)-dest.x,net.y(t)-dest.y))
  }
 }
 pathing.cells+=looked
 const way=[]
 for(let n=end;n>=0;n=prev[n])way.push({x:net.x(cell[n]),y:net.y(cell[n])})
 return {way:way.reverse(),best}
}
// Skip the zigzags of the lattice only when the whole shortcut stays walkable.
function straighten(way){
 const clear=(a,b)=>{
  const steps=Math.ceil(D(b.x-a.x,b.y-a.y)/5)
  for(let i=1;i<steps;i++)if(blocked(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps))return false
  return true
 }
 const kept=[]
 let end=way.length-1
 while(end>0){
  let from=end-1
  for(let skip=1;from>0;skip*=2){
   const probe=Math.max(0,from-skip)
   if(!clear(way[probe],way[end]))break
   from=probe
  }
  kept.push(way[end]);end=from
 }
 return kept.reverse()
}
// A far crossing: the river stands across the straight way, and a search would flood the whole bank before it found the bridge.
// The river may bend: then the world tells its middle and half-width at every x.
const riverAt=x=>world.river.section?.(x)||{y:world.river.y,half:river.half}
function bestCrossing(a,b){
 const r=world.river
 if(!r||world.halls||(a.y-riverAt(a.x).y)*(b.y-riverAt(b.x).y)>=0)return null
 const side=Math.sign(a.y-riverAt(a.x).y)
 let best=null,least=Infinity
 for(const [x] of r.crossings){
  const {y,half}=riverAt(x),from=y+side*(half+24),to=y-side*(half+24),l=D(a.x-x,a.y-y)+D(b.x-x,b.y-y)
  if(l<least&&!blocked(x,from)&&!blocked(x,to)){least=l;best=[{x,y:from},{x,y:to}]}
 }
 return best&&least-D(a.x-b.x,a.y-b.y)>pathing.detour?best:null
}
// Points to walk through, from the first turn to the last. `whole` tells that the place itself will be reached.
function findPath(from,dest,radius){
 pathing.cells=pathing.probes=0
 // A place far beyond the edge of the world means the edge.
 const [left,top,right,bottom]=walkable(),x=clamp(dest.x,left-400,right+400),y=clamp(dest.y,top-400,bottom+400)
 if(x!==dest.x||y!==dest.y)dest={x,y}
 const legs=bestCrossing(from,dest)
 let way=[{x:from.x,y:from.y}]
 if(legs){
  const net=lattice(from.x,from.y),{way:first,best}=net.within(...net.at(from.x,from.y))?seek(net,legs[0],16):{best:Infinity}
  if(best<16)way=[...first,...legs]
 }
 const at=way.at(-1),net=lattice(at.x,at.y)
 if(!net.within(...net.at(at.x,at.y)))return {way:[],whole:false}
 const cell=standIn(net,dest,radius),place=cell===null?dest:{x:net.x(cell),y:net.y(cell)}
 const {way:rest,best}=seek(net,place,cell===null?radius:1)
 return {way:straighten([...way,...rest.slice(1)]),whole:cell===null&&best<radius}
}
