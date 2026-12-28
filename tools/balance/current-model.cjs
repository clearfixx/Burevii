'use strict'
// Точна копія формул dist/game.js, dist/items.js, dist/frontier.js (main 8e4803c).
// Відповідність оригіналу перевіряє tests/balance/parity.test.cjs.
const PREFIX=[['armor',2],['atk',4],['speed',12],['hp',24]]
const SUFFIX=[['crit',4],['regen',2],['pierce',3],['power',18]]
const UNIQUE=[['leech',9],['hp',80],['block',14],['speed',36],['crit',15],['pierce',12]]
const FOES={
  fang:{name:'Іклан',x:-57,y:-82,hp:61,atk:9,armor:2,delay:7,xp:40,boss:0},
  wolf:{name:'Вовк',x:-142,y:-565,hp:44,atk:7,armor:1,delay:24,xp:20,boss:0},
  leader:{name:'Сивогрив',x:-90,y:-565,hp:145,atk:15,armor:5,delay:36,xp:85,boss:1},
  boar:{name:'Вепр',x:-213,y:-232,hp:88,atk:12,armor:3,delay:16,xp:40,boss:0},
  spirit:{name:'Крижаний дух',x:259,y:-505,hp:134,atk:17,armor:4,delay:16,xp:40,boss:0},
  knight:{name:'Вартовий руїн',x:-209,y:-912,hp:230,atk:26,armor:7,delay:16,xp:40,boss:0},
  guardian:{name:'Вартовий криги',x:55,y:-1050,hp:950,atk:68,armor:19,delay:15,xp:120,boss:1,heavy:true}
}
function hero({a,eq=[]}){
  const [m,v,d,p,r,w]=a,n=Array.from({length:6},(_,i)=>eq[i]?.n||0)
  const s={hp:110+14*v+n[1]*4,atk:17+m*3+n[0],pierce:m,armor:r*2+n[5],rate:1.15+d*.05,
    speed:140+d*2+n[3]*3,crit:Math.min(80,6+p*3+n[4]),power:155+p*4,
    block:Math.min(60,r+n[2]),regen:3+.3*v+.8*w,leech:Math.min(40,w)}
  let set=0
  for(const o of eq)if(o){
    if(o.pre!=null)s[PREFIX[o.pre][0]]+=PREFIX[o.pre][1]
    if(o.post!=null)s[SUFFIX[o.post][0]]+=SUFFIX[o.post][1]
    if(o.q===5)s[UNIQUE[o.j][0]]+=UNIQUE[o.j][1]
    if(o.q===4)set++
  }
  if(set>=2)s.hp+=40
  if(set>=4)s.atk+=12
  if(set===6)s.regen+=6
  s.crit=Math.min(80,s.crit);s.block=Math.min(60,s.block);s.leech=Math.min(40,s.leech)
  return s
}
const strike=(s,foe,crit)=>Math.max(2,Math.round((s.atk-Math.max(0,foe.armor-s.pierce))*(crit?s.power/100:1)))
const taken=(s,foe,blocked)=>blocked?0:Math.max(1,foe.atk-s.armor)
const leech=(s,damage)=>damage*s.leech/100
const combatRegen=s=>s.regen*.25
function roll(rng,{lv,boss=0,firstKill=false}){
  if(firstKill)return {j:0,n:8,q:1,pre:1}
  const r=rng(),j=Math.floor(rng()*6)
  const q=boss?(r<.12?5:r<.44?4:r<.67?3:2):r<.002?5:r<.017?4:r<.04?3:r<.15?2:r<.46?1:0
  const o={j,q,n:3+q*2+Math.floor(rng()*4)+Math.floor(lv/2),level:Math.max(1,lv-1,q-1),stat:[0,1,4,2,5,3][j],min:Math.max(0,q-2)}
  if(q&&q!==5)o.pre=Math.floor(rng()*4)
  if(q>=2&&q!==5)o.post=Math.floor(rng()*4)
  return o
}
const need=lv=>40+(lv-1)*15
const sellPrice=o=>o.n*3
const forgeCost=o=>o.n*2
const foe=key=>({key,...FOES[key]})
const xpFor=f=>f.xp
const dropChance=()=>1
module.exports={id:'current',FOES,hero,strike,taken,leech,combatRegen,roll,need,sellPrice,forgeCost,foe,xpFor,dropChance}
