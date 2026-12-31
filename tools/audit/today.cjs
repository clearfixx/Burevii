// CORE-08.3. The same bot on the map that the campaign has now: what the extension itself changes.
// node tools/audit/today.cjs     → docs/data/expedition-today.json
const {game,arg,write,BASE}=require('./common.cjs'),x=require('./expeditions.cjs')
const seeds=+arg('seeds',10),PLACES={'Руїни вежі':[-131,-855],'Вовчий брід':[-1960,-640],'Хребет Вітрів':[-740,-1290]},rows=[]
const g=x.world('?art=light&world=west&march=1&view=free&ux=hud')
for(const place in PLACES)for(const lv of [5,10,15,20,30])for(const difficulty of [0,2]){
 const runs=Array.from({length:seeds},(_,k)=>x.trip(g,{lv,gear:1,difficulty,place,to:PLACES[place],seed:k+1}))
 rows.push({place,lv,gear:1,difficulty,mode:'clear',...x.summary(runs)})
}
write('expedition-today.json',{base:BASE,seeds,mobs:g('mobs.length'),rows})
