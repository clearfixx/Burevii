// CORE-03. Every combat, experience and enemy number of the game lives here.
// Mirrors tools/balance/world-model.cjs; tests/rules.cjs compares both.
const challenge=[
 {name:'Мандрівник',hp:1,attack:1,levels:0,quality:1},
 {name:'Ветеран',hp:1.27,attack:1.2,levels:3,quality:1.45},
 {name:'Буревій',hp:1.62,attack:1.45,levels:7,quality:2.1}
]
function challengeRules(){return challenge[s.difficulty||0]}
const rules=Object.freeze({
 // Attributes: effective points e(x), with mastery at 20 / 45 / 80.
 soft:30,gamma:.75,mastery:[20,45,80],masteryBonus:.3,
 atk:12,hp:100,hpLevel:4,hpItem:4,
 might:1.9,vigor:1.3,evade:1.8,pen:1.8,deft:.7,percep:3.6,critPower:3.6,resist:1.4,guard:.42,will:2.7,
 // Tempo, speed and life steal come from gear only.
 rate:[.8,2.5,110],speed:[120,80,60],leechCap:20,beltWear:false,
 pierce:[60,60],crit:[5,55,60],power:150,block:[60,60],blockCut:.5,
 dodge:55,armorCap:.75,mitigation:[45,2],
 regen:[1.5,40,200],
 // CORE-11. Shares of recovery that work in a fight: what every body has, and what gear, will and training add.
 // A fight lasts until nobody has stood within reach for `calm` seconds.
 battle:{natural:0,gained:.15,calm:4},
 item:{base:4,level:.6,quality:[1,1.06,1.12,1.18,1.18,1.25],spread:.15},
 set:{hpPct:8,atkPct:8,haste:45},
 // Learned skills: limit and the rank that gives half of it. No tempo, speed or life steal: those are gear only.
 skill:{half:40,axe:40,sword:30,swordCrit:12,parry:16,stamina:35,recovery:1.5},
 // Enemies: seconds of fight, share of health taken, armour absorption, respawn, experience.
 foes:{
  fang:[4,.12,.10,20,1],wolf:[2.5,.04,.05,45,.5],boar:[5,.18,.15,30,1.2],spirit:[6,.22,.15,30,1.5],
  leader:[10,.35,.20,90,3],knight:[12,.45,.25,60,3.5],guardian:[30,.85,.30,240,10],
  bear:[8,.30,.15,60,2],crown:[9,.30,.15,60,2.5],
  // Named ones of the stories, once in a campaign. Their whole strength is here, without might (docs/MINIBOSS_BALANCE.md).
  bell:[38,1.4,.2,30,7],silver:[28,.7,.2,60,8],
  goblin:[3,.07,.05,45,.7],thief:[8,.28,.10,180,3],troll:[12,.40,.25,180,4],mage:[11,.25,.10,300,6]
 },
 offence:[14.63,.475,.0815],defence:[134.8,13.73,.341],
 zones:[{min:1,end:15,entry:.75,dodge:0},{min:15,end:30,entry:.95,dodge:5},{min:30,end:45,entry:1,dodge:10},{min:45,end:60,entry:1.1,dodge:15},
  {min:10,end:20,entry:.9,dodge:0}],
 raise:10, // seconds between goblins raised by the troll mage,
 pace:.5,gap:.0135,gapMax:20,
 fury:{after:45,rate:.04},
 xp:{base:4,first:10,second:100,growth:1.075,flatFrom:59},cap:60,decay:.12,floor:.01
})
const share=(r,k)=>r>0?r/(r+k):0
const curve=([a,b,c],lv)=>a+b*(lv-1)+c*(lv-1)**2
function effective(x){
 return rules.soft/rules.gamma*((1+x/rules.soft)**rules.gamma-1)*(1+rules.masteryBonus*rules.mastery.filter(t=>x>=t).length)
}
const itemPower=lv=>rules.item.base+rules.item.level*lv
// Affix values are written for item level 30.
const affixScale=o=>itemPower(o.ilvl||o.level||1)/itemPower(30)
const mitigation=lv=>rules.mitigation[0]+rules.mitigation[1]*lv
const absorbed=(armor,lv)=>Math.min(rules.armorCap,share(armor,mitigation(lv)))
const evasion=(a,foe)=>rules.dodge*share(a.raw.evade,mitigation(foe.lv))

function heroStats(lv,a,eq){
 const [m,v,d,p,r,w]=a.map(effective),b={}
 const add=(k,n)=>b[k]=(b[k]||0)+n,g=k=>b[k]||0
 eq.forEach((o,j)=>{
  if(!o)return
  if(j===6)return // a belt carries flasks and gives no numbers
  add(['atk','item','block','speed','crit','armor'][j],o.n*condition(o))
  // Life steal is a plain percentage of the thing itself and does not grow with its level.
  for(const [,k,n] of mods(o))add(k,n*(k==='leech'||specials[k]?1:affixScale(o))*condition(o))
 })
 if(eq.some(o=>o?.q===4)){
   for(let id=0;id<collections.length;id++){
     const count=pieces(eq,id)
     if(count>=2)bonuses(id).forEach(([key,value],i)=>{if(count>=2*(i+1))add(key,value)})
   }
 }
 const R=rules,hp=Math.round((R.hp+R.hpLevel*(lv-1)+R.hpItem*g('item')+g('hp'))*(1+(R.vigor*v+g('hpPct'))/100))
 const exact=(R.hp+R.hpLevel*(lv-1)+R.hpItem*g('item')+g('hp'))*(1+(R.vigor*v+g('hpPct'))/100)
 const armor=R.resist*r+g('armor'),evade=R.evade*d+g('evade')
 const rate=R.rate[0]+(R.rate[1]-R.rate[0])*share(g('haste'),R.rate[2])
 const stats={hp,
  atk:(R.atk+g('atk'))*(1+(R.might*m+R.deft*d+g('atkPct'))/100),
  pierce:R.pierce[0]*share(R.pen*d+g('pierce'),R.pierce[1]),
  armor:100*absorbed(armor,lv),rate,
  speed:R.speed[0]*(1+R.speed[1]/100*share(g('speed'),R.speed[2])),
  crit:R.crit[0]+R.crit[1]*share(R.percep*p+g('crit'),R.crit[2]),
  power:R.power+R.critPower*p+g('power'),
  block:R.block[0]*share(R.guard*r+g('block'),R.block[1]),
  regen:exact*(R.regen[0]+R.regen[1]*share(R.will*w+g('regen'),R.regen[2]))/100,
  leech:Math.min(R.leechCap,g('leech')),
  dodge:R.dodge*share(evade,mitigation(lv))}
 // Ratings against enemies of another level. Hidden from the stat lists.
 Object.defineProperty(stats,'raw',{value:{armor,evade,wind:.35/rate,natural:exact*R.regen[0]/100,leech:g('leech'),...Object.fromEntries(Object.keys(specials).map(k=>[k,g(k)]))}})
 return stats
}
const strikeDamage=(a,foe,crit)=>Math.max(1,Math.round(a.atk*(crit?a.power/100:1)*(1-absorbed(foe.armor*(1-a.pierce/100),foe.lv))))
const takenDamage=(a,foe,blocked)=>Math.max(1,Math.round(foe.atk*(1-absorbed(a.raw.armor,foe.lv))*(blocked?1-rules.blockCut:1)*warded(a,foe)))
const rage=t=>1+rules.fury.rate*Math.max(0,t-rules.fury.after)

const foeKeys={'Дзвонар':'bell','Іклан':'fang','Вовк':'wolf','Сивогрив':'leader','Вепр':'boar','Крижаний дух':'spirit','Вартовий руїн':'knight','Вартовий криги':'guardian',
 'Сиволап':'silver','Бурий ведмідь':'bear','Вінець Бурі':'crown',
 'Гоблін':'goblin','Гоблін-злодій':'thief','Троль':'troll','Троль-маг':'mage',
 'Рись':'fang','Вовкулака':'wolf','Сіроманець':'leader','Ведмідь':'boar','Мара':'spirit','Кам’яний сторож':'knight','Полісун':'guardian'}
// Seconds between blows and the visible windup, by kind.
const tempo={guardian:[1.25,.65],bear:[2.15,.95],silver:[2.15,.95],troll:[1.8,.8],mage:[1.5,.6]}
const foeInterval=u=>(tempo[foeKeys[u.name]]||[1.05,.34])[0]
const foeWindup=u=>(tempo[foeKeys[u.name]]||[1.05,.34])[1]
// band: the bounds of a region (regions.js). Strength still grows from the start of the zone, so equal levels are equal everywhere.
function foeStats(key,lv,z=zoneOf(world.id),band=null){
 const Z=rules.zones[z],[ttk,loss,dr,delay]=rules.foes[key],level=band?clamp(lv,band.min,band.max):Math.max(Z.min,lv)
 // The enemy has the hero's level but grows slower than the hero, so progress is felt.
 const lead=c=>Z.entry*(curve(c,level)/curve(c,Z.min))**(1-rules.pace)
 const gap=Math.exp(rules.gap*Math.min(rules.gapMax,Math.max(0,(band||Z).min-lv))**2)
 return {lv:level,delay,dodge:Z.dodge,
  max:Math.max(1,Math.round(Math.round(ttk*curve(rules.offence,level)*(1-dr))/lead(rules.offence)*Math.sqrt(gap))),
  atk:curve(rules.defence,level)*(loss/ttk+rules.regen[0]*.25/100)*(tempo[key]||[1.05])[0]/lead(rules.defence)*gap,
  armor:mitigation(level)*dr/(1-dr)}
}
function foeReward(key,lv,z=zoneOf(world.id),band=null){
 const Z=rules.zones[z],fade=Math.max(rules.floor,Math.exp(-rules.decay*Math.max(0,lv-(band?band.max:Z.end))))
 const level=band?Math.min(clamp(lv,band.min,band.max),lv+regional.reach):Math.max(Z.min,lv)
 return Math.max(1,Math.round((rules.xp.base+level)*rules.foes[key][4]*fade))
}
function experience(lv){
 const X=rules.xp,count=lv===1?X.first:X.second*X.growth**(Math.min(lv,X.flatFrom)-2)
 return Math.round(count*(X.base+lv))
}
// Enemies keep their share of health when the hero levels up.
function fitFoe(u,full=false){
 const part=full||!u.max?1:u.hp/u.max
 const land=regionOf(u);u.region=land?.id
 Object.assign(u,u.hunted?huntStats(u,land):foeStats(foeKeys[u.name],s.lv,zoneOf(world.id),land))
 const mode=challengeRules()
 u.max=Math.round(u.max*mode.hp);u.atk*=mode.attack
 if(u.rest)u.delay=u.rest
 if(u.might){u.max=Math.round(u.max*u.might);u.atk*=u.might}
 if(!u.dead)u.hp=u.max*part
}

// Save v2: level and items stay, spent attribute points come back once.
function migrate(save){
 if((save.v||1)>=2)return 0
 const spent=save.a.reduce((n,x)=>n+x,0)
 save.points+=spent
 save.a=[0,0,0,0,0,0]
 save.xp=Math.min(save.xp,experience(save.lv)-1)
 save.v=2
 return spent
}

// Wear is missing durability in whole points. Legacy items begin intact.
function condition(o){const w=(o.wear||0)/100;return 1-w*(.4+.35*w)}
// Belts do not wear out: rules.beltWear=true brings that back, together with their repair.
const wears=o=>o.j!==6||rules.beltWear
function wearGear(damage){
 if(!(damage>0))return
 // Carry tenths across hits and saves. Only whole wear points affect stats.
 const loss=Math.min(24,3+Math.round(55*damage/calc().hp))
 let changed=false
 for(const o of s.eq)if(o&&wears(o)&&o.wear!==100){
   const sum=loss+(o.wearCarry||0)
   o.wear=Math.min(100,(o.wear||0)+Math.floor(sum/10))
   o.wearCarry=o.wear===100?0:sum%10
   if(sum>=10)changed=true
 }
 if(changed)hero.hp=Math.min(hero.hp,calc().hp)
}
