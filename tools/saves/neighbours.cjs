// CORE-14C. This game and an older one side by side over the same storage. OLD=/folder/with/dist/and/tests node tools/saves/neighbours.cjs
// The folder: git archive <commit> dist tests/runtime.js | tar -x -C /folder
const assert=require('node:assert/strict'),path=require('node:path'),now=require('../../tests/runtime.js'),was=require(path.resolve(process.env.OLD,'tests/runtime.js')),KEY='bur.hero.1'
const go=(m,store,slot='1')=>m.load({store,search:'?journey='+slot,random:m.seeded(4),now:1.8e12}),count="[...s.eq,...s.bag,...s.storage||[],...pendingDrops].filter(Boolean).length",sum=g=>g(`[s.gold,s.lv,s.k,${count}].join()`)
const store={},a=go(was,store);a("hide();crossing.paused=false;s.gold=321;for(let i=0;i<9;i++)hit(hero,mobs.filter(u=>!u.dead)[0],1e9);for(let i=0;i<240;i++)pendingDrops.push({j:i%6,q:1,n:9,level:1});save()")
const text=store[KEY],b=go(now,store);assert.equal(sum(b),sum(a));assert.equal(store['bur.before.1'],text);b('s.gold++;save()');const kept=JSON.stringify(store)
const c=go(was,store);assert.equal(c('journeyFailed'),true);c('s.gold=0;save();hide()');assert.equal(JSON.stringify(store),kept);console.log('стара гра не відкриває новий запис і не змінює його')
const file=b("heroFile(heroStorage().read('1').hero)"),old={};const d=go(was,{});d.env.text=file;d('parseBackup(text)');old[KEY]=JSON.stringify(JSON.parse(file).hero);assert.equal(sum(go(was,old)),sum(b));console.log('стара гра читає файл нової')
assert.equal(sum(go(was,{...Object.fromEntries(Object.entries(store).filter(([k])=>k.startsWith('bur.part.'))),[KEY]:store['bur.before.1']})),sum(a));console.log('запис до переходу відкривається старою грою як був')
