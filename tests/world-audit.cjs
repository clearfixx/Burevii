// CORE-08. The audit tools play the real game, repeat themselves exactly and leave the game as it was.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {game,BUILDS,LEVELS,spread}=require('../tools/audit/common.cjs'),{arena,series}=require('../tools/audit/combat.cjs')
const {world,trip}=require('../tools/audit/expeditions.cjs'),{curve}=require('../tools/audit/progression.cjs')
const {randomOrders,ids,saves,REWARD}=require('../tools/audit/migration.cjs'),{SETUP}=require('../tools/audit/density.cjs')
const data=name=>JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/data',name),'utf8')),stale=[]
assert.deepEqual(spread([3,1,null,2]),{median:2,min:1,max:3,n:3})

// ---- Heroes of the simulations are heroes the game would allow.
{
 const g=game()
 for(const lv of LEVELS)for(const gear of [0,1,2])for(const build in BUILDS){
  const r=g.json(`(()=>{const h=heroOf(${lv},${gear},${JSON.stringify(BUILDS[build])});Object.assign(s,h,{k:9});return {worn:h.eq.every(o=>!o||allows(o)&&!itemFaults(o).length),points:h.a.reduce((x,y)=>x+y,0),left:practice(),choices:choices()}})()`)
  assert(r.worn&&r.points===3*(lv-1)&&r.left>=0&&r.choices>=0,JSON.stringify([lv,gear,build,r]))
 }
}
// ---- Fights: the same seed is the same fight, even after others have been fought on the same map.
{
 const c={lv:10,gear:1,difficulty:0,foe:'Сиволап',build:'врівноважений',fights:20},g=arena(),first=series(g,c)
 series(g,{...c,foe:'Зграя Сивогрива',lv:30,gear:2});assert.deepEqual(series(g,c),first);assert.deepEqual(series(arena(),c),first)
 assert(first.win===1&&first.kill.min<=first.kill.median&&first.kill.median<=first.kill.max)
 const kept=data('combat-balance.json').rows.find(r=>r.table==='герої'&&r.lv===10&&r.gear===1&&r.difficulty===0&&r.foe==='Сиволап')
 if(JSON.stringify(kept.kill)!==JSON.stringify(first.kill))stale.push('combat-balance.json')
 // A harder game is harder, better gear is better.
 const share=o=>series(g,{...c,foe:'Вартовий ×1,2',...o}).lostHealth.median
 assert(share({difficulty:2})>share({difficulty:0})&&share({gear:0})>share({gear:2}))
}
// ---- A trip: leaves, comes back, counts only what the fallen left. The generous profile stays on.
{
 const g=world(),c={lv:10,gear:1,difficulty:0,place:'Лісопильня',seed:1},r=trip(g,c)
 assert(r.home&&!r.dead&&r.kills>5&&r.xp>0&&r.coins>0&&r.repair>0,JSON.stringify(r))
 assert.deepEqual(trip(g,c),r,'the same seed is the same trip')
 assert.equal(r.loot.development.items,r.kills,'the generous profile: one thing from everybody');assert(r.loot.release.items<r.kills*.6)
 assert.equal(g('lootSettings.profile'),'development');assert.equal(game()('lootSettings.profile'),'development')
 assert(data('expedition-economy.json').rows.every(x=>x.returned+x.died<=x.n&&x.time.min>0))
}
// ---- The map: everybody is in place and nobody can reach the camp.
{
 const g=game();g(SETUP)
 assert.equal(g('mobs.length'),137);assert.equal(g('[[0,216],[-150,100],[150,320],[-195,55],[195,330]].reduce((n,[x,y])=>n+wakers(x,y).length,0)'),0)
 const d=data('world-density.json');assert.equal(d.foes.length,137);assert.equal(d.regions.reduce((n,r)=>n+r.foes,0),137)
}
// ---- Strength grows with level and with gear.
{
 const c=curve();for(const gear of [0,1,2]){const v=c.filter(r=>r.gear===gear);assert(v.every((r,i)=>!i||r.edge>v[i-1].edge))}
}
// ---- Four stories in any order, with deaths, caves and waiting: paid once each.
{
 const r=randomOrders(15);assert.deepEqual(r.bad,[])
 const i=ids();assert(i.orderKept,'today’s enemies and chests keep their places in the lists of the extended map')
 // Known gaps of a future campaign, docs/WORLD_MIGRATION_AUDIT.md. When one is closed, run tools/audit/migration.cjs again.
 const s=saves();assert(s.opens.valid&&s.opens.level===12&&s.allDown.opens&&s.backToSmallMap.opens,'old saves open')
 const open=[s.repeated.payments.slice(1).every(n=>n===REWARD)&&'нагороди повторюються після перезавантаження',!s.namedEnemies['Сиволап'].reloadAfter5s.counted&&'перемога над іменними забувається',i.clashes.length&&'номери скринь збігаються з Чорнолісом'].filter(Boolean)
 console.log('Відкриті прогалини міграції: '+(open.join('; ')||'немає'))
}
if(stale.length)console.log('Дані аудиту старші за гру: '+stale.join(', '))
console.log('World audit tools passed')
