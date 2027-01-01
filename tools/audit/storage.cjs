// CORE-13B. How large a save grows after 100, 500 and 1000 hours, now and with a far larger game, at two paces of a player.
// Sizes are of real JSON made of things the game itself generates. node tools/audit/storage.cjs     → docs/data/core13/storage.json
const fs=require('node:fs'),path=require('node:path'),{load,seeded}=require('../../tests/runtime.js')
const g=load({search:'?journey=1',random:seeded(77),now:1.8e12});g.json=c=>JSON.parse(g('JSON.stringify('+c+')'))
const len=o=>JSON.stringify(o).length,PACE=[160,338],HOURS=[100,500,1000]
g("hide();s.lv=45;var foes=mobs.filter(u=>!u.pack)")
// What an enemy leaves, thrown by the game: items for one victory and characters for one item.
const sample=p=>g.json(`(()=>{const was=lootSettings.profile;lootSettings.profile='${p}';const v=[];for(let i=0;i<6000;i++)v.push(...lootFrom(foes[i%foes.length],lootSeed(i)));lootSettings.profile=was;return v})()`)
const drops=Object.fromEntries(['development','release'].map(p=>{const v=sample(p);return [p,{perVictory:v.length/6000,chars:len(v)/v.length}]}))
const thing=i=>g.json(`({...generateItem({quality:${3+i%3},slot:${i%6},level:45,ilvl:52},${i}),plus:6,wear:41,protected:true})`)
const big=n=>Array.from({length:n},(_,i)=>thing(i))
// Today: full bag, chest and belt, everything opened, every enemy dead at the moment of saving.
const today=(k)=>({a:[40,40,40,40,40,40],eq:[...[0,1,2,3,4,5].map(j=>g.json(`({...generateItem({quality:5,slot:${j},level:45},${j}),plus:6,wear:41})`)),{j:6,q:3,n:30,level:30,belt:'warlord'}],potions:Array(16).fill('superior'),potion:'superior',bag:big(36),storage:big(36),lv:60,xp:123456,points:0,gold:1234567,k,deaths:900,boss:400,v:2,difficulty:2,place:2,
 skills:{axe:100,sword:100,parry:100,stamina:100,recovery:100},found:Array.from({length:40},(_,i)=>i),quests:g.json('s.quests'),down:Object.fromEntries(Array.from({length:137},(_,i)=>['0:'+i,1800000000000+i])),fortune:[41234,32345,23456],
 hunts:{silver:{wins:400,left:1199.983333,misses:2,found:['silverfang','silverhide','silverstep']},bell:{wins:400,left:1199.983333,misses:2,found:['lastpeal','bellseal','bellvow']}},
 stats:{v:1,since:{level:2,victories:20},purse:1234567,n:Object.fromEntries(g.json('[...statKeys]').map((x,i)=>[x,1234567.123456789/(i+1)]))},hunt:g.json('hunt'),embers:'done',pendingDrops:[],played:1800000000000})
// The scenarios of CORE-13E, written the way the game writes such things now. Not a plan, only a size.
const future=(k)=>{const o=today(k);return {...o,a:Array(6).fill(66),
 found:Array.from({length:400},(_,i)=>i),quests:{...o.quests,...Object.fromEntries(Array.from({length:200},(_,i)=>['quest'+i,{stage:4,done:true,paid:true}]))},
 down:Object.fromEntries(Array.from({length:1370},(_,i)=>[Math.floor(i/137)+':'+i%137,1800000000000+i])),
 hunts:Object.fromEntries(Array.from({length:50},(_,i)=>['boss'+i,{wins:40,left:1199.983333,misses:2,found:['trophyaa'+'abc'[i%3],'trophybb','trophycc']}])),
 book:Array.from({length:1000},(_,i)=>'item'+i),runes:Object.fromEntries(Array.from({length:40},(_,i)=>['rune'+i,{level:12,uses:5123}])),
 storage:big(360),effects:[{id:'frost',left:3.2},{id:'bleed',left:1.1}],
 // Statistics by place and by band of ten levels: ten places, ten bands.
 atlas:Object.fromEntries(Array.from({length:100},(_,i)=>[(i%10)+':'+Math.floor(i/10),{time:36000.123,victories:5123,deaths:4,gold:51234,loot:[900,800,400,90,20,9]}]))}}
const parts=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,len(v)]).sort((a,b)=>b[1]-a[1]))
const rows=[]
for(const [game,make] of [['зараз',today],['велика гра',future]])for(const pace of PACE)for(const hours of HOURS){const base=len(make(pace*hours));for(const profile of ['development','release']){const queue=pace*hours*drops[profile].perVictory*(drops[profile].chars+1);rows.push({game,pace,hours,profile,collected:base,items:Math.round(pace*hours*drops[profile].perVictory),untouched:Math.round(base+queue)})}}
// A save goes to the disk twice, and every victory saves about twice: how long one save takes at each size.
const times=[];for(const items of [0,300,3000,30000]){const o=today(1e5);o.pendingDrops=big(Math.min(items,600));while(o.pendingDrops.length<items)o.pendingDrops.push(...o.pendingDrops.slice(0,items-o.pendingDrops.length));g.env.probe=JSON.stringify(o);const t=g.json("(()=>{const h=JSON.parse(probe),v=[];for(let i=0;i<30;i++){const a=performance.now();validateHero({...h});const x=JSON.stringify(h);v.push(performance.now()-a)}v.sort((a,b)=>a-b);const b=performance.now();validateHero(decodeHeroData(probe));return {save:v[15],load:performance.now()-b}})()");times.push({items,chars:len(o),saveMs:+t.save.toFixed(2),loadMs:+t.load.toFixed(2)})}
const out={drops,parts:{now:parts(today(1e5)),future:parts(future(1e5))},rows,times,
 // A player who never touches the queue: hours until the recovery copy no longer fits beside the hero, and until the hero himself does not.
 // 5.2 million characters is what Chrome gives (measured by device.cjs); 2.6 million where the same five megabytes are counted two bytes a character.
 hoursToFull:PACE.flatMap(pace=>['development','release'].flatMap(profile=>[5.2e6,2.6e6].map(quota=>{const hour=pace*drops[profile].perVictory*(drops[profile].chars+1),own=len(today(1e5));return {pace,profile,quota,copyLost:Math.round((quota/2-own)/hour),saveFails:Math.round((quota-own)/hour)}})))}
fs.mkdirSync(path.join(__dirname,'../../docs/data/core13'),{recursive:true});fs.writeFileSync(path.join(__dirname,'../../docs/data/core13/storage.json'),JSON.stringify(out,null,1)+'\n')
if(process.argv.includes('--show'))console.log(JSON.stringify(out,null,1))
