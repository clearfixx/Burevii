// CORE-07. Synthetic open worlds for load tests. The real map is never changed: the extra land exists only inside a test copy of the game.
// The pass and its western land stay where they are; the west grows until the whole area is `area` times the real one.
const {load,seeded}=require('../../tests/runtime.js')
const SEARCH='?art=light&world=west&ux=hud&view=free&march=1&lv=30'
// Width and height of the western land for ×4 and ×9. ×1 is the untouched map.
const LAND={1:null,4:{left:-4654,top:-2635},9:{left:-6854,top:-4295}}
const build=`(area,count,land,mix)=>{
 hide();crossing.paused=false
 const real=calc;calc=(...a)=>Object.assign(real(...a),{hp:1e9});hero.hp=1e9;wearGear=()=>{};collectDrop=()=>{};save=()=>true
 const free=(x,y)=>!blocked(x,y)&&[[30,0],[-30,0],[0,30],[0,-30]].every(([i,j])=>!blocked(x+i,y+j))
 const props=solids.length,floor=3.514e6
 if(land){
  Object.assign(west,{left:land.left,top:land.top,bottom:365})
  // Trees and rocks as dense as on the real map, jittered over a grid, clear of the river crossings.
  for(let x=-2900;x>land.left;x-=900)world.river.crossings.push([x,40])
  const extra=Math.round(props*(area-1)),W=-354-land.left,H=365-land.top,cell=Math.sqrt(W*H/extra)
  for(let i=0;i*cell<W;i++)for(let j=0;j*cell<H;j++){
   const x=land.left+(i+.15+.7*rand())*cell,y=land.top+(j+.15+.7*rand())*cell
   if(x>-2850&&y>-1450&&y<-380||world.river.crossings.some(([a])=>D(x-a,y+755)<130)||D(x+354,y)<120)continue
   solids.push([x,y,16+rand()*26])
  }
 }
 // Old inhabitants first: their places in the list are their names in the respawn clock.
 const kinds=['boar','spirit','knight','bear'],base=k=>mobs.find(m=>m.western&&m.kind===k),stock=Object.fromEntries(kinds.map(k=>[k,base(k)]))
 const L=west.left+60,T=west.top+60,B=west.bottom-60
 mobs.length=Math.min(mobs.length,count)
 for(let tries=0;mobs.length<count&&tries<count*400;tries++){
  const x=L+rand()*(-420-L),y=T+rand()*(B-T)
  if(!free(x,y)||Math.abs(y+755)<90)continue
  if(tries<count*200&&mobs.some(m=>D(m.x-x,m.y-y)<48))continue
  const n=mobs.length
  if(mix&&n%5===4){
   // Patrols that walk a square and act as a band of two.
   const path=[[x,y],[x+90,y],[x+90,y+70],[x,y+70]];if(!path.every(([a,b])=>free(a,b)&&free(a+30,b+16)&&Math.abs(b+755)>60))continue
   for(const k of [0,1])if(mobs.length<count)mobs.push({name:'Гоблін',kind:'goblin',i:0,cd:0,dir:1,x:x+k*30,y:y+k*16,offset:[k*30,k*16],route:path,band:'b'+n,land:[west.left,west.top,-355,365]})
  }else{const o={...stock[kinds[n%4]],x,y,home:[x,y]};delete o.dead;delete o.wind;mobs.push(o)}
 }
 for(const m of mobs)fitFoe(m,true)
 return [mobs.length,solids.length,Math.round(land?708*1545+(-354-land.left)*(365-land.top):floor)]
}`
function world({area=1,foes=100,seed=1,mix=true}={}){
 const g=load({search:SEARCH,random:seeded(seed*7919+13)})
 g.built=g(`(${build})(${area},${foes},${JSON.stringify(LAND[area])},${mix})`)
 return g
}
module.exports={world,LAND,SEARCH}
