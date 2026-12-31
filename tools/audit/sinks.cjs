// CORE-09.5. Research only: how much gold a hero has to spare and what could take it. Nothing here is in the game.
// node tools/audit/sinks.cjs     → docs/data/core09/gold-sinks.json. Needs expedition-economy.json and progression.json of the same folder.
const path=require('node:path'),fs=require('node:fs'),{game,write,middle,round}=require('./common.cjs')
process.env.AUDIT_DIR='docs/data/core09'
const dir=path.join(__dirname,'../../docs/data/core09'),E=JSON.parse(fs.readFileSync(path.join(dir,'expedition-economy.json')))
const LANDS={5:['Лісопильня'],10:['Лісопильня','Старі вуглярні','Хребет Вітрів'],15:['Хребет Вітрів','Глухий бір','Біла Варта'],20:['Біла Варта','Східний увал','Пролом'],25:['Пролом','Долина полеглих'],30:['Пролом','Долина полеглих']}
const PACE=1.75 // a living player against the bot: an assumption, the middle of 1.5 and 2
const g=game(),one=code=>g.json(code)
// Chance that one new roll of both affixes gives exactly the wanted pair, slot by slot.
const pairs=one('[0,1,2,3,4,5].map(j=>1/(affixFits(prefix,j).length*affixFits(suffix,j).length))')
const rows=Object.entries(LANDS).map(([l,places])=>{
 const lv=+l,of=(profile,k)=>middle(places.map(p=>E.rows.find(r=>r.place===p&&r.lv===lv&&r.gear===1&&r.difficulty===0&&r.mode==='clear')).map(k(profile)))
 const hour=r=>3600/(r.time.median+45+3*(r.profiles.proposal.q[2]+r.profiles.proposal.q[3]+r.profiles.proposal.q[4]+r.profiles.proposal.q[5]))
 const net=of('proposal',p=>r=>r.profiles[p].netHour.median),coins=of('',()=>r=>r.coins.median*hour(r)),loot=of('proposal',p=>r=>r.profiles[p].value.median*hour(r)),repair=of('',()=>r=>r.repair.median*hour(r)),dev=of('development',p=>r=>r.profiles[p].netHour.median)
 const piece=one(`pieceValue(${lv})`),forge=one(`[0,1,2,3,4,5].reduce((n,j)=>{const o={j,q:4,level:${lv},set:0};for(let k=0;k<forgeCap(o);k++){o.plus=k;n+=forgePrice(o)}return n},0)`)
 const player=net/PACE,spare=player-piece // one set piece an hour is the goal of docs/GOLD.md
 return {lv,bot:{net,coins,loot,repair,development:dev},player,piece,excess:player/piece,sparePerHour:spare,forgeSet:forge,forgeHours:forge/player,
  // What each idea would cost and how many hours of the spare gold it takes. Prices are shares of a set piece.
  ideas:{
   repairDouble:{perHour:repair/PACE,share:repair/PACE/spare,breaks:net-repair<0},
   coinsHalf:{perHour:coins/2/PACE,share:coins/2/PACE/spare},
   lootSaleHalf:{perHour:loot/2/PACE,share:loot/2/PACE/spare},
   reforge:{price:piece*.12,tries:round(middle(pairs.map(p=>1/p)),0),perItem:piece*.12*middle(pairs.map(p=>1/p)),perSet:pairs.reduce((n,p)=>n+piece*.12/p,0)},
   sockets:{price:piece*.5,perSet:piece*.5*(lv<10?0:lv<20?3:6)},
   enchant:{price:piece*.3,perSet:piece*.3*6},
   respec:{perPoint:piece*.02,all:piece*.02*3*(lv-1)}}}
})
// Income of the whole band of five levels against a basket bought once in it. Hours come from the simulated growth, slowed to a player.
const grow=JSON.parse(fs.readFileSync(path.join(dir,'progression.json'))).grow,at=(profile,l)=>middle(grow.filter(r=>r.profile===profile).map(r=>r.marks[l]/3600))
for(const r of rows){const i=r.ideas,from=Math.max(3,r.lv-5),hours=(at('proposal',r.lv)-at('proposal',from))*PACE,income=r.player*hours
 r.band={from,hours,income,forge:r.forgeSet/income,reforgeOne:i.reforge.perItem/income,sockets:i.sockets.perSet/income,enchant:i.enchant.perSet/income,respec:i.respec.all/income,all:(r.forgeSet+i.reforge.perItem+i.sockets.perSet+i.enchant.perSet+i.respec.all)/income}}
const purse=['development','proposal'].map(profile=>({profile,left:middle(grow.filter(r=>r.profile===profile).map(r=>r.gold)),repairs:middle(grow.filter(r=>r.profile===profile).map(r=>r.repairs))}))
write('gold-sinks.json',{pace:PACE,pairs,purse,rows})
for(const r of rows)console.log(r.lv,'net/h bot',r.bot.net|0,'player',r.player|0,'piece',r.piece|0,'x'+r.excess.toFixed(1),'forge set',r.forgeSet|0,'| repair x2',r.ideas.repairDouble.perHour|0,'coins/2',r.ideas.coinsHalf.perHour|0,'reforge set',r.ideas.reforge.perSet|0,'sock',r.ideas.sockets.perSet|0,'ench',r.ideas.enchant.perSet|0,'respec',r.ideas.respec.all|0)
