// Run with node tests/crossing.cjs. No GPU or DOM is required.
// Exercise scene construction with a recording renderer, not shader compilation.
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
const three = require('../dist/three.min.js')
const read = file => fs.readFileSync(path.join(__dirname,'../dist',file),'utf8')
const source = [...read('index.html').matchAll(/<script src="([^"]+)"/g)]
  .map(m=>m[1].split('?')[0]).filter(s=>s!=='three.min.js').map(read).join('\n')
  // These checks count ordinary drops. The special channel adds its own by chance: tests/fortune.cjs covers it.
  +'\nfortuneFrom=()=>[]\n'
function run(search) {
  let scene, reads=0, writes=0
  class Renderer {
    info={}
    shadowMap={}
    setSize(){}
    setPixelRatio(){}
    render(world){scene=world}
  }
  const noop=()=>{}
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),measureText:t=>({width:t.length*7}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop})
  const canvas=()=>({setAttribute:noop,style:{setProperty(k,v){this[k]=v}},getContext:()=>ctx,width:220,height:220})
  const storage={get bur1(){reads++;return ''}, set bur1(value){writes++}}
  const elements={}
  const env={THREE:{...three,WebGLRenderer:Renderer},document:{getElementById:id=>elements[id]??=canvas(),createElement:canvas},
    location:{search},localStorage:storage,innerWidth:393,innerHeight:852,devicePixelRatio:3,
    requestAnimationFrame:noop,URLSearchParams,console,performance}
  const state=vm.runInNewContext(source+'\nrender3d(.016);save();({hero,mobs,seed,solids,crossing})',env)
  if(search.includes('injuryTest')){
    const frame=vm.runInNewContext(`(()=>{
      hero.spawn=0;hero.walk=false;hero.flash=hero.swing=hero.wind=0
      const max=calc().hp
      return (pct,n,attack=false)=>{
        hero.hp=max*pct;hero.swing=attack?.36:0
        for(let i=0;i<n;i++)draw(.05)
        return hero.hp/max
      }
    })()`,env)
    const head=scene.getObjectByName('barbarian-head')
    const blade=scene.getObjectByName('edge')
    const left=head.parent.children.find(o=>o.position.x===-12.4).children[0].children[0]
    const point=o=>o.getWorldPosition(new three.Vector3())
    frame(.26,1)
    const base=point(left)
    frame(.26,1,true)
    const hit=point(blade)
    assert.equal(frame(.25,24),.25)
    const hand=head.parent.worldToLocal(point(left))
    assert(head.rotation.x>.12&&hand.x> -11&&hand.x< -5&&hand.y>3&&hand.z>6)
    frame(.25,1,true)
    assert(point(blade).distanceTo(hit)<.001)
    frame(.1,20)
    frame(.8,26)
    assert(point(left).distanceTo(base)<.01)
    return
  }
  if(search.includes('battleTest')){
    const step=vm.runInNewContext(`(()=>{
      const foe=mobs.find(u=>u.kind==='knight')
      hero.x=cx=foe.x-30;hero.y=cam=foe.y
      time=0;foe.dead=0;foe.hp=5;foe.delay=25;render3d(.016)
      hit(hero,foe,10)
      return t=>{time=t;foe.dead=Math.max(.01,25-t);render3d(.016)}
    })()`,env)
    const here=()=>scene.children.find(o=>o.userData.fieldEnemy&&o.position.x===state.hero.x+30&&o.position.z===state.hero.y/.8)
    step(.1);assert(scene.children.some(o=>o.name==="battle-snow"&&o.visible))
    step(1);assert(here()?.visible)
    assert(here().getObjectByName('watch-sword'))
    const batch=scene.children.find(o=>o.isInstancedMesh&&o.instanceMatrix.count===192)
    assert.equal(batch.count,6)
    step(13);assert(!here()?.visible);assert.equal(batch.count,6)
    step(91);assert.equal(batch.count,0)
    return
  }
  if(search.includes("sealTest")){
    const frame=vm.runInNewContext('(u)=>{cx=u.x;cam=u.y;render3d(.016)}',env)
    const bosses=vm.runInNewContext('mobs.filter(hasBossSeal)',env)
    assert(bosses.length>=2)
    const marks=()=>{const list=[];scene.traverseVisible(o=>{if(o.name==='boss-seal')list.push(o)});return list}
    let geo
    for(const u of bosses){
      frame(u)
      const seal=marks().find(o=>o.parent.position.x===u.x&&o.parent.position.z===u.y/.8)
      assert(seal&&seal.material.depthTest&&!seal.material.depthWrite)
      if(geo)assert.equal(geo,seal.geometry)
      geo=seal.geometry
      const cue=seal.getObjectByName('boss-windup')
      assert(cue&&!cue.visible)
      const before={wind:u.wind,duration:u.duration,stun:u.stun,spawn:u.spawn}
      Object.assign(u,{wind:.4,duration:.4,stun:0,spawn:0})
      frame(u);assert(cue.visible)
      const start=cue.scale.x
      u.wind=.05;frame(u);assert(cue.scale.x<start)
      u.stun=.1;frame(u);assert(!cue.visible)
      u.stun=0;u.wind=0;frame(u);assert(!cue.visible)
      Object.assign(u,before)
      u.dead=u.delay||3;frame(u);assert(!marks().includes(seal))
      u.dead=0;frame(u);assert(marks().includes(seal))
    }
    frame(state.hero);assert.equal(marks().length,0)
    return
  }
  if(search.includes("march=4")){
    assert.equal(state.mobs.length,137)
    vm.runInNewContext('west.coal.step=3',env)
    const frame=vm.runInNewContext('(x,y,z)=>{cx=x;cam=y;Z=z;render3d(1/60)}',env)
    for(const [x,y,z] of [[0,-99,1],[-145,160,2],[-1090,-1700,1],[-1540,-3096,2],[-235,17,1],[-1730,-2410,2],[-1333,219,1],[-22,-2540,1],[-219,-2610,2],[-2718,-1730,1],[-2680,-2310,2],[-2360,0,2],[62,-486,2],[116,-2460,1],[125,-4040,2],[-1630,-2420,1],[-1540,-3250,2],[-2220,-3750,1],[-1530,-3990,1],[-1530,-3990,2],[0,218,1]]){
      frame(x,y,z)
      const stats=state.crossing.landStats
      assert(stats.active>0&&stats.active<stats.total)
      assert.equal(stats.loads-stats.releases,stats.active)
      const sun=scene.children.find(o=>o.isDirectionalLight)
      assert(Math.abs(sun.target.position.z-y/.8)<=384)
    }
    assert.equal(writes,0)
    return
  }
  if(search.includes("march=3")){
    assert.equal(state.mobs.length,78)
    const frame=vm.runInNewContext('(x,y,z)=>{cx=x;cam=y;Z=z;render3d(1/60)}',env)
    for(const [x,y,z] of [[0,218,1],[-560,58,2],[-1270,135,1],[-2270,-105,1],[-1960,-755,2],[-1550,-2080,1],[0,218,1]]){
      frame(x,y,z)
      const stats=state.crossing.landStats
      assert(stats.active>0&&stats.active<stats.total)
      assert.equal(stats.loads-stats.releases,stats.active)
      assert.equal(scene.children.filter(o=>o.userData.fieldEnemy).length,scene.children.filter(o=>o.name==='field-shadow').length)
    }
    assert.equal(writes,0)
    return
  }
  if(search.includes("march=2")){
    assert.equal(state.mobs.length,58)
    const frame=vm.runInNewContext('(x,y,z)=>{cx=x;cam=y;Z=z;render3d(1/60)}',env)
    for(const [x,y,z] of [[-740,-1560,1],[-1550,-2080,2],[-2580,-2360,1],[0,218,1]]){
      frame(x,y,z)
      const stats=state.crossing.landStats
      assert(stats.active>0&&stats.active<stats.total)
      assert.equal(stats.loads-stats.releases,stats.active)
      const sun=scene.children.find(o=>o.isDirectionalLight)
      assert(Math.abs(sun.target.position.z-y/.8)<=384)
    }
    return
  }
  if(search.includes("poolTest=1")){
    const frame=vm.runInNewContext('(x,y,z)=>{cx=x;cam=y;Z=z;render3d(1/60)}',env)
    const roots=()=>scene.children.filter(o=>o.userData.fieldEnemy)
    const shadows=()=>scene.children.filter(o=>o.name==='field-shadow')
    const camp=roots().length
    assert(camp<state.mobs.length)
    const a=state.mobs.find(u=>u.kind==='bear')
    assert(a)
    const b={...a,x:20000,y:0,dead:0,walk:false,heading:1}
    state.mobs.push(b)
    frame(b.x,0,2)
    const rig=roots()[0],shadow=shadows()[0]
    assert(rig&&shadow)
    frame(30000,0,2)
    assert.equal(roots().length+shadows().length,0)
    const other={...b,x:30000,heading:-1,wind:.2,duration:.5}
    state.mobs.push(other)
    frame(other.x,0,1)
    assert.equal(roots()[0],rig)
    assert.equal(shadows()[0],shadow)
    assert.equal(rig.rotation.y,-1)
    assert.equal(shadow.position.x,other.x)
    other.dead=other.delay=5
    frame(other.x,0,1)
    assert(rig.visible)
    other.dead=4
    frame(other.x,0,1)
    assert.equal(roots().length+shadows().length,0)
    other.dead=0;other.spawn=.8
    frame(other.x,0,2)
    assert.equal(roots()[0],rig)
    assert(rig.scale.x>0&&rig.scale.x<1)
    console.log('VIS-06 camp',camp,'of',state.mobs.length-2)
    return
  }
  if(search.includes("march=1")){
    assert(scene);assert.equal(state.crossing.backend,"WebGL")
    vm.runInNewContext("hero.x=cx=-1960;hero.y=cam=-755;render3d(.016);draw(.016)",env)
    assert(scene.getObjectByName("edge"));return
  }
  if(search.includes('outfit=')){
    for(const set of [1,2,3,1,0]){
      vm.runInNewContext('s.eq.forEach(o=>o.set='+set+');render3d(.016)',env)
      const seen=new Set()
      scene.traverseVisible(o=>{if(o.name.startsWith('outfit-')){
        if(set)assert.equal(+o.name.split('-')[1],set)
        else assert(/^outfit-(steel-2|hunter-[015])$/.test(o.name))
        assert(o.geometry.attributes.position.array.every(Number.isFinite))
        seen.add(o.name)
      }})
      assert.equal(seen.size,set?6:4)
    }
    for(const relic of ['silverfang','silverhide','silverstep','lastpeal','bellseal','bellvow']){
      env.relicId=relic
      vm.runInNewContext('s.eq.fill(null);var constSlot=uniques[relicId].slot;s.eq[constSlot]={j:constSlot,q:5,n:12,relic:relicId};render3d(.016)',env)
      const visible=[]
      scene.traverseVisible(o=>{if(o.name.startsWith('outfit-')){
        assert(o.geometry.attributes.position.array.every(Number.isFinite))
        visible.push(o.name.split('-')[1])
      }})
      assert.deepEqual([...new Set(visible)],[relic])
    }
    return
  }
  const initialLocation=[state.hero.x,state.hero.y]
  if(search.includes('sheet=loot')){
    env.verify=assert
    vm.runInNewContext(`
      cx=hero.x;cam=hero.y
      draw(.016)
      verify.equal(groundDrops.size,3)
      verify.equal(dropTargets.length,3)
      const star=dropTargets[0]
      verify(star.item.storm)
      const touch={clientX:star.x+star.w/2,clientY:star.y+16,pointerId:1}
      cv.setPointerCapture=()=>{}
      cv.onpointerdown(touch);cv.onpointermove({...touch,clientX:touch.clientX+18});cv.onpointerup()
      verify(!modal)
      cv.onpointerdown(touch);cv.onpointerup()
      verify.equal(loot,star.item)
      act(-1,1);verify.equal(groundDrops.size,2)
      verify(!groundDrops.has(star.item))
      const savedPlace=world
      world=worlds[2];combatOverlay();verify.equal(dropTargets.length,0);world=savedPlace
      drawGroundDrops([],x=>x,y=>y,true);verify.equal(dropTargets.length,0)
      packDrops();verify.equal(groundDrops.size,0);verify.equal(s.bag.length,3)
    `,env)
    return
  }
  if(search.includes('sheet=compare')){
    const html=elements.panel.innerHTML
    for(const label of ['tier3','art6','art0','Втратиться','2/6 → 1/6'])assert(html.includes(label),label)
    assert(!html.includes('onclick="act('))
    env.verify=assert
    vm.runInNewContext(`
      verify(!s.eq.slice(0,6).some(Boolean)&&!s.bag.length)
      const snapshot=JSON.stringify(s)
      compareExample()
      verify.equal(JSON.stringify(s),snapshot)
      verify(itemIdentity({j:1,n:5,q:0}).includes('+20'))
      verify(itemIdentity({j:0,n:9,q:3,pre:4,level:30}).includes('Атак/с'))
      verify.match(itemIdentity({j:3,n:5,q:0}),/Швидкість<.span><b>.[1-9]/)
      verify(itemIdentity({j:4,n:6,q:5,storm:true}).includes('Подих зими'))
      verify(gearChanges(calc(),calc()).includes('не зміняться'))
      verify(gearChanges({rate:1.15},{rate:1.19}).includes('+0,04'))
    `,env)
    return
  }
  if(search.includes('caveTest')){
    const pass=scene
    const game=code=>vm.runInNewContext(code,env)
    if(!search.includes('preview'))game('setBook(2);passInside(2);render3d(.016)')
    assert(scene.getObjectByName('recipe-book').visible)
    assert(scene.getObjectByName('mage'))
    // Regional batches: more than one region, one material, a bounded number of draw calls.
    const batches=scene.children.filter(o=>o.isInstancedMesh)
    assert(batches.length>4&&batches.length<=90,batches.length)
    assert.equal(new Set(batches.map(o=>o.material)).size,1)
    game('cx=150;cam=-1115;draw(.016);setBook(3);render3d(.016)')
    assert(!scene.getObjectByName('recipe-book').visible)
    scene.updateMatrixWorld(true)
    scene.traverse(o=>assert(o.matrix.elements.every(Number.isFinite)))
    if(!search.includes('preview')){
      game('passInside(0);render3d(.016)')
      assert.equal(scene,pass)
      assert.equal(game('bookStage()'),3)
    }
    return
  }
  if(search.includes('demo=protect')){
    env.verify=assert
    vm.runInNewContext(`
      const keptItem=s.bag[0],duplicate=s.bag[1]
      verify.equal(inventoryRows(3).length,1)
      inspectGear(0,false)
      verify(!$('panel').innerHTML.includes('Продати'))
      verify(!$('panel').innerHTML.includes('Викинути'))
      act(0,2);act(0,3);viewOffer('sell',0);acceptOffer()
      verify.equal(s.bag[0],keptItem);verify.equal(s.gold,0)
      viewOffer('sell',1);acceptOffer()
      verify.equal(s.gold,27);verify(!s.bag.includes(duplicate))
      act(0,0);verify.equal(s.eq[0],keptItem)
      viewOffer('forge',0);acceptOffer()
      verify.equal(keptItem.n,10);verify(keptItem.protected)
      take(0);viewOffer('store',1);acceptOffer()
      verify.equal(s.storage[0],keptItem)
      viewOffer('takeOut',0);acceptOffer()
      verify.equal(s.bag[1],keptItem)
      inspectGear(1,false);toggleProtection(1,false)
      verify(!keptItem.protected);verify.equal(inventoryRows(3).length,0)
      viewOffer('sell',1);keptItem.protected=true;acceptOffer()
      verify.equal(s.gold,8);verify.equal(s.bag[1],keptItem)
      inspectGear(1,false);toggleProtection(1,false);act(1,2);verify.equal(s.gold,8);viewOffer("sell",1);acceptOffer()
      verify.equal(s.gold,38);verify.equal(s.bag.length,1)
    `,env)
    return
  }
  if(search.includes('demo=vault')){
    env.verify=assert
    vm.runInNewContext(`
      verify($('panel').innerHTML.includes('vaultBoard'))
      const vaultFirst=vaultRows(s.storage)[0]
      verify(vaultFirst.i!==0)
      showVault(1)
      const vaultSample=vaultRows(s.storage)[12]
      viewOffer('takeOut',vaultSample.i);cancelOffer()
      verify.equal(vaultPage,1)
      viewOffer('takeOut',vaultSample.i);acceptOffer();acceptOffer()
      verify.equal(s.storage.length,14)
      verify.equal(s.bag[3],vaultSample.o)
      verify($('panel').innerHTML.includes('arrived'))
      const vaultRare=s.bag[0]
      viewOffer('store',0);acceptOffer()
      verify.equal(vaultPage,0)
      verify.equal(vaultRows(s.storage)[0].o,vaultRare)
      verify.equal(s.storage.length,15)
      verify.equal(s.bag.length,3)
    `,env)
    return
  }
  if(search.includes('demo=forge')||search.includes('demo=trade')){
    env.verify=assert
    vm.runInNewContext(`
      verify.equal(s.gold,80)
      const demoForge=location.search.includes('demo=forge')
      viewOffer(demoForge?'forge':'buy',0)
      verify($('panel').innerHTML.includes('Залишиться'))
      acceptOffer()
      verify.equal(s.gold,demoForge?53:60)
      if(demoForge)verify.equal(s.eq[0].plus,2)
      else verify.equal(s.bag.length,1)
    `,env)
    return
  }
  if(search.includes('servicesTest')){
    env.verify=assert
    vm.runInNewContext(`
      const heardCues=[]
      gameSound={cue:key=>heardCues.push(key)}
      verify($('panel').innerHTML.includes('bust lada'))
      viewOffer('buy',0);acceptOffer()
      verify.equal(s.bag.length,0)
      s.gold=100
      browseService('buy','',0,1)
      verify.equal(($('panel').innerHTML.match(/stockRow/g)||[]).length,stock.filter(o=>o.j===0).length)
      viewOffer('buy',6,1)
      verify($('panel').innerHTML.includes('Залишиться'))
      verify.equal(s.gold,100)
      verify($('panel').innerHTML.includes('Якщо спорядити'))
      acceptOffer();acceptOffer()
      verify.equal(s.gold,80)
      verify.equal(s.bag.length,1)
      const blade=s.bag[0]
      verify.equal(blade.weapon,'sword')
      viewOffer('sell',0);cancelOffer();acceptOffer()
      verify.equal(s.gold,80)
      vault();viewOffer('store',0);acceptOffer()
      verify.equal(s.storage[0],blade)
      s.bag=Array(36).fill(stock[1])
      viewOffer('takeOut',0);acceptOffer()
      verify.equal(s.storage.length,1)
      s.bag=[]
      viewOffer('takeOut',0);acceptOffer()
      verify.equal(s.bag[0],blade)
      s.eq[0]=s.bag.pop()
      smith();verify($('panel').innerHTML.includes('bust danylo'))
      for(let n=0;n<4;n++){viewOffer('forge',0);acceptOffer()}
      verify.equal(heardCues.join(','),'coin,forge,forge,forge')
      verify.equal(blade.n,8);verify.equal(blade.plus,3)
      verify.equal(s.gold,23)
      verify($('panel').innerHTML.includes('3/3'))
      s.bag.push(blade);s.eq[0]=null
      viewOffer('sell',0);acceptOffer();acceptOffer()
      verify.equal(s.gold,47)
      verify.equal(heardCues.join(','),'coin,forge,forge,forge,coin')
      interact(boxes[1]);hide();interact(boxes[1])
      verify.equal(heardCues.slice(5).join(','),'chest,coin')
      gain(need());gain(0)
      verify.equal(heardCues.slice(7).join(','),'level')
      verify.equal(s.bag.length,0)
      s.storage=Array(36).fill(stock[1]);s.bag=[blade]
      viewOffer('store',0);acceptOffer()
      verify.equal(s.bag[0],blade)
      viewOffer('sell',0);hide();shop();acceptOffer()
      verify.equal(s.bag[0],blade)
    `,env)
    return
  }
  if(search.includes('sheet=')){
    const html=elements.panel.innerHTML
    assert(html.includes('heroArt')&&html.includes('banner'))
    assert(elements.hud.innerHTML.includes('portrait'))
    if(search.includes('sheet=gear')){
      assert(html.includes('loadout'))
      vm.runInNewContext('openInventory(false)',env)
      assert(elements.panel.innerHTML.includes('satchel'))
      vm.runInNewContext('inventoryView.list=true;openInventory(false)',env)
      assert(elements.panel.innerHTML.includes('Сітка'))
    }else assert(html.includes('champion'))
    return
  }
  if(search.includes('skillTest')){
    env.verify=assert
    vm.runInNewContext(`
      verify.equal(choices(),1)
      verify.equal(practice(),0)
      verify.equal(Object.keys(s.skills).length,0)
      openCharacter();sheetPage(1);skillSheet(true)
      verify($('panel').innerHTML.includes('Парирування'))
      askTraining('sword');skillSheet()
      confirmTraining();verify.equal(choices(),1)
      askTraining('sword');confirmTraining();confirmTraining()
      verify.equal(choices(),0)
      const plain=(eq=s.eq)=>{const k=s.skills;s.skills={};const v=calc(eq);s.skills=k;return v}
      verify(calc().atk>plain().atk&&calc().crit>plain().crit)
      verify.equal(calc().rate,plain().rate) // tempo belongs to gear
      verify.equal(weaponType(s.eq),'sword')
      render3d(.016)
      askTraining('axe');confirmTraining();verify(!s.skills.axe)
      s.lv=3;s.points=6
      adjustPoint(0,1);sheetPage(1)
      askTraining('sword');confirmTraining()
      verify.equal(practice(),1)
      verify.equal(s.points,6)
      verify.equal(remainingPoints(),5)
      askTraining('axe');confirmTraining()
      const rise=eq=>calc(eq).atk/plain(eq).atk
      const axeHand=[{j:0,n:5}],swordHand=[{j:0,n:5,weapon:'sword'}]
      verify(Math.abs(rise(axeHand)-(1+.4/41))<1e-9)
      verify(Math.abs(rise(swordHand)-(1+.3*2/42))<1e-9)
      verify.equal(weaponType(s.eq),'sword')
      s.lv=6
      askTraining('parry');confirmTraining()
      verify(calc().block>plain().block)
      verify.equal(choices(),0)
      verify.equal(practice(),4)
      s.skills={stamina:1,recovery:1}
      verify(calc().hp>plain().hp&&calc().regen>plain().regen)
      for(const id of ['axe','stamina','parry','recovery'])s.skills[id]=100
      verify(calc(axeHand).atk<plain(axeHand).atk*1.4&&calc().hp<plain().hp*1.35&&calc().block<=60)
      sheetPage(2);verify($('panel').innerHTML.includes('Вихор'))
    `,env)
    assert(scene.getObjectByName('training-sword').visible)
    return
  }
  if(search.includes('furyTest')){
    env.verify=assert
    vm.runInNewContext(`
      crossing.paused=false
      hero.x=0;hero.y=80
      const [one,two,far]=mobs
      for(const u of mobs)u.dead=999
      for(const [u,x] of [[one,50],[two,-50],[far,105]]){
        Object.assign(u,{dead:0,x,y:80,pack:false,armor:0,max:500,hp:500,cd:10})
      }
      chooseStrike('cleave')
      verify.equal(fury.queued,null)
      const swings=[]
      gameSound={cue(key){if(techniques[key])swings.push(key)},strike(){},move(){},enemy(){},transition(){}}
      const statsForHit={...calc(),crit:0}
      barbarianStrike(one,statsForHit);barbarianStrike(one,statsForHit)
      verify.equal(fury.value,30)
      onkeydown({code:'KeyQ'})
      verify.equal(fury.queued,'cleave')
      chooseStrike('cleave')
      verify.equal(fury.queued,null)
      chooseStrike('cleave')
      verify.equal(swings.length,0)
      const before=one.hp
      barbarianStrike(one,statsForHit)
      verify(Math.abs(before-one.hp-2.3*strikeDamage(statsForHit,one,false))<=1)
      verify.equal(two.hp,500);verify.equal(fury.value,0)
      hit(one,hero,3);verify.equal(fury.value,5)
      fury.value=99;barbarianStrike(one,statsForHit)
      verify.equal(fury.value,100)
      chooseStrike('whirl')
      one.x=160;two.x=-160;tick(1/60)
      verify.equal(fury.queued,null);verify.equal(fury.value,100)
      one.x=50;two.x=-50;one.hp=two.hp=1
      onkeydown({code:'KeyR'})
      verify.equal(fury.queued,'whirl')
      for(let i=0;i<60&&!one.dead;i++)tick(1/60)
      verify.equal(swings.join(','),'cleave,whirl')
      gameSound=undefined
      verify(one.dead&&two.dead)
      verify.equal(pendingDrops.length,2)
      verify.equal(fury.value,55)
      verify.equal(far.hp,far.max)
      verify.equal(fx.filter(f=>f.contact?.fall).length,2)
      drawStrike()
      hit(far,hero,1,false,true)
      verify.equal(fx.at(-1).contact.style,'guard')
      hit(hero,far,1,true)
      const spark=fx.at(-1).contact
      verify.equal(spark.style,'critical')
      far.x+=10;verify.equal(spark.x,far.x-10)
      miss(hero,far);verify(!fx.at(-1).contact)
      const snapshot=JSON.stringify([s,fx,pendingDrops,hero.hp,far.hp])
      drawStrike();drawStrike()
      verify.equal(JSON.stringify([s,fx,pendingDrops,hero.hp,far.hp]),snapshot)
      fx.forEach(f=>f.t=.37);drawStrike()
      for(const circle of [true,false]){
        const duration=circle?.38:.32
        fury.pulse={x:0,y:0,t:time-duration+.01,angle:Math.PI/4,circle}
        drawStrike();verify(fury.pulse)
        fury.pulse.t-=.02
        drawStrike();verify.equal(fury.pulse,null)
      }
      hit(far,hero,900)
      verify.equal(fury.value,0)
    `,env)
    return
  }
  if(search.includes('patrolTest')){
    // Inspect rendered joints, not only the state flags, while coming to rest.
    for(const kind of ['bear','knight']){
      const u=state.mobs.find(o=>o.western&&o.kind===kind)
      const original={...u}
      env.subject=u
      const frame=vm.runInNewContext('cx=subject.x;cam=subject.y;()=>render3d(1/60)',env)
      Object.assign(u,{walk:true,gait:1,stride:1.3})
      frame()
      const root=scene.children.find(o=>o.isGroup&&o.position.x===u.x&&o.position.z===u.y/.8)
      const limb=root.children[0].children.find(o=>o.isGroup&&o.position.y>15-1&&o.position.x!==0)
      for(let i=0;i<20;i++)frame()
      const moving=Math.abs(limb.rotation.x)
      assert(moving>.1)
      u.walk=false
      frame()
      assert(Math.abs(limb.rotation.x)>0&&Math.abs(limb.rotation.x)<moving)
      for(let i=0;i<30;i++)frame()
      const rest=kind==='knight'?-Math.acos(28/30):0
      assert(Math.abs(limb.rotation.x-rest)<1e-6)
      frame();assert(Math.abs(limb.rotation.x-rest)<1e-6)
      Object.assign(u,original)
    }
    env.verify=assert
    vm.runInNewContext(`
      const locals=mobs.filter(m=>m.western)
      for(const u of locals){
        const [x,y]=u.home
        for(const other of locals)other.dead=other===u?0:999
        hero.x=x+235;hero.y=y
        let moved=false,paused=false,returned=false
        let pivoted=false
        for(let frame=0;frame<360;frame++){
          const ox=u.x,oy=u.y,phase=u.stride||0
          westernPatrol(1/30)
          if(u.pivot>0){pivoted=true;verify(!u.walk&&u.x===ox&&u.y===oy)}
          if(!u.walk)verify.equal(u.stride||0,phase)
          else verify.equal(u.gait,1)
          verify(!blocked(u.x,u.y),u.name+' hit obstacle')
          verify(u.intent!=='chase')
          const d=D(u.x-x,u.y-y)
          if(d>12)moved=true
          if(d>12&&!u.walk)paused=true
          if(paused&&d<1)returned=true
        }
        verify(pivoted&&moved&&paused&&returned,u.kind+' '+x+' patrol failed')
        hero.x=0;hero.y=220
        for(let frame=0;frame<90;frame++)westernPatrol(1/30)
        verify(!u.walk&&D(u.x-x,u.y-y)<1)
      }
    `,env)
    return
  }
  if(state.crossing?.view==='bear'){
    env.verify=assert
    assert(scene.getObjectByName('ridge-bear'))
    vm.runInNewContext(`
      const bear=mobs.find(m=>m.kind==='bear')
      verify(!blocked(hero.x,hero.y))
      crossing.paused=false
      const initial=hero.hp
      for(let i=0;i<45;i++)tick(1/60)
      verify(bear.wind>0&&bear.stride>0)
      verify.equal(hero.hp,initial)
      keys.KeyS=true
      for(let i=0;i<20;i++)tick(1/60)
      stop()
      verify.equal(bear.wind,0)
      verify.equal(hero.hp,initial)
      hero.x=-685;hero.y=-1080
      for(let i=0;i<70;i++)westernPatrol(1/60)
      verify(D(bear.x-bear.home[0],bear.y-bear.home[1])<1)
      hero.x=bear.x+60;hero.y=bear.y
      for(let i=0;i<62;i++)tick(1/60)
      verify(hero.hp<initial&&bear.swing>0)
      hit(hero,bear,999)
      verify(bear.dead&&pendingDrops.length===1)
      bear.dead=.01;tick(1/60)
      verify(bear.dead>0&&bear.hp===0)
      hero.x=0;hero.y=218;tick(1/60)
      verify.equal(bear.dead,0)
      verify.equal(bear.hp,bear.max)
      verify.equal(pendingDrops.length,1)
    `,env)
    return
  }
  if(state.crossing?.tempest){
    env.verify=assert
    vm.runInNewContext(`
      const lake=mobs.find(u=>u.crowned)
      verify(lake&&lake.lake&&!blocked(hero.x,hero.y))
      verify.equal(mobs.filter(u=>u.lake).length,1)
      crossing.paused=false
      const guide=people.find(p=>p.role==='guide')
      interact(guide)
      verify($('panel').innerHTML.includes('До озера Тиша'))
      claimHunt()
      verify(!hunt.paid)
      hide()
      s.lv=8;s.a=[10,11,0,0,0,0];s.eq=[0,1,2,3,4,5].map(j=>({j,n:9,q:1,level:8}));for(const u of mobs)fitFoe(u,true);hero.hp=calc().hp
      for(const u of mobs)if(u!==lake)u.dead=1e6 // only the lake fight is under test
      walkTo(lake)
      for(let i=0;i<2400&&!lake.dead;i++)tick(1/60)
      verify(lake.dead>0,'lake fight failed '+[hero.x,hero.y,hero.hp,lake.hp,s.deaths])
      verify.equal(pendingDrops.length,1)
      const before=s.gold
      verify(hunt.won)
      verify.equal(fieldEntries()[1][4],guide)
      stop()
      followStory()
      for(let i=0;i<900&&!modal;i++)tick(1/60)
      verify(modal&&$('panel').innerHTML.includes('Отримати 60'))
      claimHunt();claimHunt()
      verify.equal(s.gold,before+60)
      verify.equal(fieldEntries()[1][4],null)
      const charm=pendingDrops[0]
      verify.equal(title(charm),'Око завірюхи')
      verify(allows(charm))
      verify(calc([null,null,null,null,charm,null]).regen>calc().regen)
      lake.dead=.01;tick(1/60)
      verify.equal(lake.hp,lake.max)
      verify.equal(lake.dead,0)
      verify.equal(pendingDrops.length,1)
      lakeSpawn(lake,()=>.2)
      verify(!lake.crowned&&!enemyReward(lake).storm)
      lakeSpawn(lake,()=>.19)
      verify(lake.crowned)
    `,env)
    return
  }
  assert(!state.mobs.some(u=>u.crowned||u.lake))
  if(state.crossing?.west){
    env.verify=assert
    if(state.crossing.landStats){
      const stats=state.crossing.landStats
      const resident=()=>scene.children.filter(o=>o.name.startsWith('land:'))
      console.log('West start',JSON.stringify(stats))
      assert(stats.active<stats.total)
      const initial=stats.triangles
      const counts=resident().reduce((n,m)=>n+m.geometry.attributes.position.count/3,0)
      assert.equal(counts,initial)
      let disposed=0
      for(const o of resident())o.geometry.addEventListener('dispose',()=>disposed++)
      vm.runInNewContext(`
        const victim=mobs.find(m=>m.western)
        const alive=victim.dead
        victim.dead=12
        pendingDrops.push({j:0,n:8,q:1})
        s.found.push(4)
        const sectorSnapshot=JSON.stringify([s,mobs,pendingDrops])
        const startCam=[cx,cam,Z]
        for(const [x,y,z] of [[0,158,2],[0,-755,1],[-740,-755,1],[-740,-622,2],[-700,-1250,2]]){
          cx=x;cam=y;Z=z
          render3d(0)
          console.log('Camera',x,y,z,crossing.landStats.triangles)
        }
        verify.equal(JSON.stringify([s,mobs,pendingDrops]),sectorSnapshot)
        victim.dead=alive
        pendingDrops.pop()
        s.found.pop()
        ;[cx,cam,Z]=startCam
        render3d(0)
      `,env)
      assert(disposed>0)
      assert.equal(stats.active,resident().length)
      assert.equal(stats.loads-stats.releases,stats.active)
    }
    vm.runInNewContext(`
      verify.equal(mobs.filter(m=>m.western).length,9)
      for(const u of mobs.filter(m=>m.western))verify(!blocked(u.x,u.y),u.name+' '+u.x)
      verify(!blocked(hero.x,hero.y))
      verify(blocked(-600,-755))
      verify(blocked(-760,-300))
      verify(!blocked(-740,-755))
      for(const [x,y] of [[-737,-926],[-747,-446],[0,218],ashes])verify(!blocked(x,y))
      verify(blocked(ashes[0]-65,ashes[1]))
      verify(blocked(...bivouac))
      verify.equal(boxes.length,6)
      const hunter=mobs.find(o=>o.western)
      const savedX=hero.x,savedY=hero.y
      hero.x=hunter.x+100;hero.y=hunter.y
      westernPatrol(.05)
      verify(hunter.x>hunter.home[0])
      hero.x=0;hero.y=80
      westernPatrol(.05)
      verify.equal(hunter.x,hunter.home[0])
      hero.x=savedX;hero.y=savedY
      fieldJournal();verify(modal);verify.equal(fieldEntries()[0][4],hearth);verify.equal(fieldEntries()[1][4].x,195)
      showMap(1,true);verify(modal);hide()
      showMap()
      const mapEl=$('atlas')
      mapEl.width=880
      mapEl.height=980
      mapEl.getBoundingClientRect=()=>({left:0,top:0,width:880,height:980})
      mapEl.onclick({clientX:440+(-740-west.center)*atlasScale,clientY:490+(-895-atlasY)*atlasScale})
      let lastNode=goal
      while(lastNode.next)lastNode=lastNode.next
      verify(Math.abs(lastNode.x+740)<.001&&Math.abs(lastNode.y+895)<.001)
      verify(!crossing.paused)
      stop()
      const simulateRoute=(x,y)=>{
        walkTo({x,y})
        for(let i=0;i<1400&&D(hero.x-x,hero.y-y)>22;i++)tick(1/60)
        verify(D(hero.x-x,hero.y-y)<23,'stalled at '+hero.x+','+hero.y+' heading to '+x+','+y)
      }
      verify(blocked(...sealedGate))
      verify(!blocked(230,-172))
      hero.x=230;hero.y=-172
      const oldTarget=findTarget(digger.x,digger.y-28)
      verify.equal(oldTarget,digger)
      walkTo(oldTarget)
      for(let i=0;i<100&&!modal;i++)tick(1/60)
      verify(modal)
      verify($("panel").innerHTML.includes("Приходь пізніше"))
      hide();hero.x=savedX;hero.y=savedY;stop()
      const remembered=mobs.map(u=>({...u}))
      for(const u of mobs)u.dead=999
      const questTest=()=>{
        const gold=s.gold,bag=s.bag
        s.bag=Array(36).fill({j:0,q:0,n:3})
        const travel=(expected)=>{
          followStory()
          for(let i=0;!modal&&i<1000;i++)tick(1/60)
          verify(modal,'quest stalled at '+hero.x+','+hero.y+' going to '+expected)
          verify.equal(embers,expected)
          verify.equal(fieldEntries()[0][4],expected==='search'?letter:hearth)
          hide()
        }
        hero.x=-737;hero.y=-926
        verify.equal(findTarget(ashes[0],ashes[1]-35),hearth)
        travel('search')
        travel('return')
        travel('return')
        verify.equal(s.gold,gold)
        followStory()
        finishEmbers();finishEmbers()
        verify.equal(s.gold,gold+50)
        verify.equal(storyTarget(),null)
        verify.equal(s.bag.length,36)
        hide()
        embers='new'
        hero.x=-747;hero.y=-446
        verify.equal(storyTarget(),letter)
        travel('return')
        travel('return')
        followStory();finishEmbers()
        verify.equal(s.gold,gold+100)
        hide()
        s.gold=gold;s.bag=bag
        hero.x=savedX;hero.y=savedY
        embers='new'
      }
      questTest()
      mobs.forEach((u,i)=>Object.assign(u,remembered[i]))
      questTest()
      for(const u of mobs)u.dead=999
      simulateRoute(-740,-895)
      verify(blocked(-520,-1400)&&blocked(-200,-1250))
      for(const [x,y] of west.ridge.slice(1))simulateRoute(x,y)
      simulateRoute(-927,-1265)
      const stash=boxes[5],prior=s.gold
      walkTo(stash)
      for(let i=0;i<100&&!modal;i++)tick(1/60)
      verify(modal&&s.found.includes(stash.id))
      hide();interact(stash);verify.equal(s.gold,prior+125)
      simulateRoute(-382,-916)
      for(const [x,y] of west.ridge.slice().reverse().slice(1))simulateRoute(x,y)
      simulateRoute(-131,-855)
      simulateRoute(0,-610)
      simulateRoute(-740,-622)
      mobs.forEach((u,i)=>Object.assign(u,remembered[i]))
      stop()
    `,env)
  }
  if(state.crossing?.light){
    assert.ok(scene.fog.near>1055 && scene.fog.far>scene.fog.near)
    assert.equal(scene.children.filter(o=>o.isLight).length,4)
    const lights=scene.children.filter(o=>o.isPointLight)
    const hearth=lights.find(o=>o.position.z>0)
    assert(hearth.intensity>12000 && hearth.distance>=200)
    assert.equal(hearth.position.z*.8,158)
    assert(lights.some(o=>o.position.z<0 && o.intensity>0))
    assert.equal(scene.children.find(o=>o.isPointLight).color.getHex(),0xff943d)
  }else assert.equal(scene.fog,null)
  const land=scene.children.find(o=>o.geometry?.attributes.color)
  if(state.crossing?.pass){
    const blocked=vm.runInNewContext('blocked',env)
    for(let y=-820;y<=-690;y+=2){
      for(const x of [-38,0,38])assert(!blocked(x,y),'bridge corridor')
    }
    for(const x of [-50,50])assert(blocked(x,-755),'open river')
    assert(!blocked(-233,-990),'arch opening')
    assert(blocked(-264,-990)&&blocked(-203,-990),'arch supports')
    for(const [x,y] of [[0,-610],[0,-755],[-131,-855],[83,-852],[-132,-558]])
      assert(!blocked(x,y),'spawn blocked '+[x,y])
    const profile=vm.runInNewContext('riverSection',env)
    const glints=vm.runInNewContext('riverGlints',env)
    const sample=t=>{
      const coords=[]
      glints({save:noop,restore:noop,fill:noop,beginPath:noop,lineTo:noop,
        moveTo(x,y){coords.push([x,y])}},t)
      assert(coords.length>0&&coords.every(([x,y])=>Math.abs(x)>49&&Math.abs(y-profile(x).y)<profile(x).half))
      return coords
    }
    assert.notDeepEqual(sample(0),sample(1))
  }
  if(state.crossing?.forest){
    const floors=scene.children.filter(o=>o.material?.map?.isCanvasTexture)
    assert.equal(floors.length,1)
    const floor=floors[0], half=floor.geometry.parameters.height*.4
    assert(floor.position.z*.8-half<=-1140 && floor.position.z*.8+half>=440)
    assert(floor.material.map.image.width*floor.material.map.image.height<=2048*1024)
  }
  if(state.crossing?.articulated){
    const edge=scene.getObjectByName('edge')
    const boots=['boot-L','boot-R'].map(name=>scene.getObjectByName(name))
    const hero=state.hero
    const render=vm.runInNewContext('render3d',env)
    const point=obj=>obj.getWorldPosition(new three.Vector3())
    for(const mob of state.mobs)mob.dead=1
    for(const fps of [30,60,120]){
      const dt=1/fps
      for(const speed of (search.includes("art=hero")?[24,60,100,150]:[100]))for(let i=0;i<8;i++){
        const angle=i*Math.PI/4
        hero.heading=angle
        hero.x=0;hero.y=-610
        for(let j=0;j<fps;j++)render(dt)
        let planted=0,prev=boots.map(point)
        for(let j=0;j<fps;j++){
          hero.x+=Math.sin(angle)*speed*dt
          hero.y+=Math.cos(angle)*speed*.8*dt
          render(dt)
          const pos=boots.map(point)
          for(const foot of pos)assert(Number.isFinite(foot.y)&&foot.y>4.53)
          if(j>fps*.5&&pos.some((p,k)=>p.distanceTo(prev[k])<.1))planted++
          prev=pos
        }
        assert(planted>fps*.26,'stance '+[angle,fps,speed,planted])
      }
      hero.x=0;hero.y=-610;hero.heading=0
      for(let j=0;j<fps;j++)render(dt)
      const base=point(edge)
      const poll=()=>edge.parent.localToWorld(new three.Vector3(0,0,26))
      assert(base.y<poll().y-6,"edge below poll in guard")
      hero.duration=.22;hero.wind=.09;render(dt)
      const wind=point(edge)
      hero.wind=0;hero.swing=.4;render(dt)
      const contact=point(edge)
      assert(contact.y<poll().y-5&&contact.z>poll().z,"edge leads the downswing")
      assert(Math.abs(contact.x)<4&&contact.z-hero.y/.8>46)
      assert(wind.y>contact.y&&contact.z>base.z)
      hero.swing=0;hero.dead=2.2;render(dt)
      assert(point(edge).y>0)
      hero.dead=0;hero.spawn=.8;render(dt);hero.spawn=0;render(dt)
      assert(point(edge).distanceTo(base)<.05)
    }
  }
  const result={reads,writes,location:initialLocation,seed:state.seed,
    layout:JSON.stringify([state.mobs,state.solids]),triangles:state.crossing?.landStats?.triangles??land.geometry.attributes.position.count/3,
    planes:scene.children.filter(o=>o.material?.map?.isCanvasTexture).length}
  if(state.crossing?.queue){
    env.check=assert
    vm.runInNewContext(`
      for(let j=0;j<6;j++)check(gearArt({j,q:1},40).includes('art'+j))
      check(gearArt(null,32,0).includes('<svg'))
      check(gearArt({j:0,q:0,weapon:'sword'},36).includes('art6'))
      check(gearArt({j:4,q:5,storm:true},36).includes('art7'))
      check(gearArt({j:4,q:5},36).includes('art4'))
      keys.KeyD=1
      const packTest=mobs.filter(o=>o.pack)
      for(const enemy of packTest)hit(hero,enemy,enemy.hp)
      check.equal(pendingDrops.length,3)
      check.equal(groundDrops.size,3)
      check.equal(modal,false)
      check.equal(keys.KeyD,1)
      check.equal($('dropCount').textContent,'Здобич · 3')
      for(const o of pendingDrops){
        check.equal($('dropTier').textContent,'['+tiers[o.q]+']')
        check.equal($('dropName').textContent,title(o))
        check.equal($('noticeArt').innerHTML,gearArt(o,36))
        check.equal($('dropNotice').style['--rarity'],colors[o.q])
        time+=2.5;advanceDrops()
      }
      check.equal($('dropNotice').hidden,true)
      check(!packTest.some(o=>o.reward>0))
      reviewDrops()
      check(modal)
      inspectDrop(0);hide()
      check.equal(pendingDrops.length,3)
      s.bag=Array(35).fill(pendingDrops[0])
      packDrops()
      check.equal(groundDrops.size,2)
      check.equal(s.bag.length,36)
      check.equal(pendingDrops.length,2)
      inspectDrop(0);act(-1,1)
      check.equal(pendingDrops.length,2)
      const price=loot.n*3, beforeGold=s.gold
      act(-1,2);act(-1,2)
      check.equal(s.gold,beforeGold);check.equal(pendingDrops.length,2);act(-1,3)
      const setTest=Array.from({length:6},(_,j)=>({j,n:4,q:4}))
      for(const n of [2,4,6]){
        check(setPreview(setTest.slice(0,n-1),setTest.slice(0,n)).includes('Додасться'))
        check(setPreview(setTest.slice(0,n),setTest.slice(0,n-1)).includes('Втратиться'))
      }
      const oldWeapon={j:0,q:0,n:4},upgrade={j:0,q:3,n:19}
      s.eq[0]=oldWeapon
      s.bag[9]=upgrade
      openInventory(false,2)
      check.equal(inventoryRows(2)[0].i,9)
      $('panel').scrollTop=90
      inspectGear(9)
      check($('panel').innerHTML.includes('→'))
      act(9,0)
      check.equal(s.eq[0],upgrade)
      check(s.bag.includes(oldWeapon))
      check.equal(inventoryView.filter,2)
      check.equal($('panel').scrollTop,90)
      openInventory(true)
      take(0)
      check.equal(s.eq[0],upgrade)
      s.bag.pop()
      take(0)
      check.equal(s.eq[0],null)
      check.equal(inventoryView.worn,true)
      check(s.bag.includes(upgrade))
      s.bag=[oldWeapon,{j:3,n:5,q:0},upgrade]
      chooseSlot(3)
      check(equipmentBoard().includes("inspectGear(1,false)"))
      check(!equipmentBoard().includes("inspectGear(2,false)"))
      chooseSlot(0)
      check(equipmentBoard().includes("inspectGear(2,false)"))
      inspectGear(2,false)
      act(2,0)
      check.equal(s.eq[0],upgrade)
      check.equal(chosenSlot,0)
      check(equipmentBoard().includes("inspectGear(0,true)"))
      s.bag=Array(36).fill(oldWeapon)
      hide()
      check.equal(pendingDrops.length,1)
      check.equal(s.bag.length,36)
      check.equal(modal,false)
      const snapshot=JSON.stringify(s)
      s.eq[1]=setTest[1]
      s.bag[0]={...setTest[0],level:99}
      item(0)
      check($('panel').innerHTML.includes('Додасться'))
      check($('panel').innerHTML.includes('✕ Рівень'))
      check($('panel').innerHTML.includes('disabled'))
      s.eq[0]=setTest[0]
      item(0,true)
      check($('panel').innerHTML.includes('Втратиться'))
      s=JSON.parse(snapshot)
      hide()
      s.points=3
      const original=s.a.slice()
      const damage=calc().atk
      stats()
      adjustPoint(0,-1)
      check.equal(remainingPoints(),3)
      adjustPoint(0,1)
      adjustPoint(1,1)
      check.equal(calc().atk,damage)
      check(calc(s.eq,allocation).atk>damage)
      check($('panel').innerHTML.includes('→'))
      adjustPoint(0,-1)
      check.equal(remainingPoints(),2)
      hide()
      applyPoints()
      check.deepEqual(s.a,original)
      check.equal(s.points,3)
      stats()
      for(let i=0;i<4;i++)adjustPoint(0,1)
      check.equal(remainingPoints(),0)
      openCharacter()
      check.deepEqual(allocation,original)
      adjustPoint(0,1)
      applyPoints()
      applyPoints()
      check.equal(s.points,2)
      check(calc().atk>damage)
      stats()
      adjustPoint(0,-1)
      check.equal(remainingPoints(),2)
      hide()
    `,env)
    assert.equal(writes,0)
  }
  return result
}
run('?world=west&art=light&view=free&ux=hud&march=4&lv=12&injuryTest=1')
run('?world=west&art=light&view=free&ux=hud&march=4&lv=12&battleTest=1')
run('?world=west&art=light&view=free&ux=hud&march=4&lv=12&sealTest=1')
run('?world=west&art=light&view=chapel&ux=hud&march=4&lv=12')
run('?world=west&art=light&view=mill&ux=hud&march=3&lv=12')
run('?world=west&art=light&view=tower&ux=hud&march=2&lv=12')
run('?world=west&art=light&view=free&ux=hud&poolTest=1')
const normal=run('')
assert.deepEqual(normal.location,[0,80])
assert.equal(normal.reads,1)
assert.equal(normal.writes,1)
assert.equal(normal.triangles,233280)
for(const [view,position] of Object.entries({bank:[0,-610],bridge:[0,-755],ruins:[-131,-855]})){
  const before=run('?art=base&view='+view)
  const after=run('?art=day&view='+view)
  for(const result of [before,after]){
    assert.deepEqual(result.location,position)
    assert.equal(result.reads+result.writes,0)
    assert.equal(result.seed,normal.seed)
  }
  assert.equal(before.layout,after.layout)
  assert.equal(before.planes,0)
  assert.equal(after.planes,1)
  assert(after.triangles+2<before.triangles)
  console.log(view, before.triangles, after.triangles+2)
}

const warrior=run('?art=hero&view=bank&zoom=2')
assert.equal(warrior.planes,1)
assert.equal(warrior.reads+warrior.writes,0)
console.log('ART-02 stance, attack, fall and respawn checks passed')
const forest=run('?art=forest')
assert.equal(forest.seed,warrior.seed)
const [pack,blocks]=JSON.parse(forest.layout)
const [original,prior]=JSON.parse(warrior.layout)
assert.deepEqual(pack,original)
assert.deepEqual(blocks.slice(0,prior.length),prior)
assert(blocks.length>prior.length)
for(const [x,y] of [[0,-610],[0,-755],[-131,-855],[83,-852]])
  assert(!blocks.some(([a,b,r])=>Math.hypot(x-a,y-b)<r))
assert.equal(forest.reads+forest.writes,0)
assert.equal(forest.planes,1)
assert(forest.triangles<warrior.triangles)
console.log('Woodland static geometry',forest.triangles+2)

const pass=run('?art=pass&view=hut')
assert.deepEqual(pass.location,[-132,-558])
assert.equal(pass.seed,forest.seed)
assert.equal(pass.planes,1)
assert.equal(pass.reads+pass.writes,0)
console.log('Pass static geometry',pass.triangles+2)
const light=run('?art=light&view=hut')
assert.deepEqual(light,pass,'Daylight must preserve layout, spawn, storage and geometry counts')
for(const mode of ['evening','snow']){
  assert.deepEqual(run('?art='+mode+'&view=hut'),pass)
}
function flakes(reduced,storm=false,low=false){
  const points=[]
  const env={bureviiPrefs:{quality:low?'low':'normal'},crossing:{mode:'snow',tempest:storm},W:393,H:852,Z:1,cx:0,cam:-610,
    matchMedia:()=>({matches:reduced})}
  const draw=vm.runInNewContext(read('daylight.js')+'\ndrawAir',env)
  const noop=()=>{}
  const ctx={save:noop,restore:noop,beginPath:noop,fill:noop,moveTo:noop,
    stroke:noop,fillRect:noop,createRadialGradient:()=>({addColorStop:noop}),
    createLinearGradient:()=>({addColorStop:noop}),
    lineTo(x,y){assert.ok(Number.isFinite(x+y));points.push([x,y])}}
  draw(ctx,0)
  const first=points.splice(0)
  const target=storm?905:680;assert(Math.abs(first.length-target*(low?.58:1))<10)
  draw(ctx,1)
  if(reduced)assert.deepEqual(points,first)
  else assert.notDeepEqual(points,first)
}
flakes(false)
flakes(true)
flakes(false,true)
flakes(true,true,true)
function testSky(reduced,quality){
 const env={crossing:{mode:'light'},W:393,H:852,Z:1,cx:-2030,cam:-750,
   bureviiPrefs:{quality},matchMedia:()=>({matches:reduced})}
 const draw=vm.runInNewContext(read('daylight.js')+'\ndrawAir',env)
 const gradients=[]
 const ctx={save(){},restore(){},fillRect(){},createLinearGradient(...args){
   assert(args.every(Number.isFinite))
   gradients.push(args)
   return {addColorStop(n){assert(n>=0&&n<=1)}}
 }}
 draw(ctx,20)
 const first=gradients.splice(0)
 assert.equal(first.length,quality==='low'?1:2)
 assert.equal(first.at(-1)[3],env.cam-112)
 draw(ctx,23)
 if(reduced||quality==='low')assert.deepEqual(first,gradients)
 else assert.notDeepEqual(first,gradients)
 env.Z=2;env.cam=250;env.cx=100;draw(ctx,25)
}
testSky(false,'normal')
testSky(true,'normal')
testSky(false,'low')
const probe=vm.runInNewContext(read('crossing.js')+'\nframeProbe',{URLSearchParams})
const reports=[]
const sample=probe(data=>reports.push(data))
sample(0)
for(let i=1;i<=120;i++)sample(i*20)
assert.equal(reports[0].fps,50)
assert.equal(reports[0].p95,20)
sample(2410)
sample(null)
assert.equal(reports[1],null)
sample(10000)
for(let i=1;i<=120;i++)sample(10000+i*10+Math.max(0,i-113)*20)
assert.equal(reports[2].p95,30)
assert.equal(reports[2].fps,90)

// A reward opens inside tick. Never restart the probe on that same frame.
const loopEnv={last:0,modal:false,impact:0,requestAnimationFrame(){},draw(){},
  crossing:{paused:false,sample},tick(){loopEnv.modal=true;sample(null)}}
const runFrame=vm.runInNewContext(read('game.js').slice(read('game.js').indexOf('function loop(t)'))+'\nloop',loopEnv)
runFrame(15000)
loopEnv.modal=false
loopEnv.tick=()=>{}
for(let i=0;i<=120;i++)runFrame(18000+i*20)
assert.equal(reports.at(-1).fps,50)
let pausedTicks=0;loopEnv.tick=()=>pausedTicks++;loopEnv.crossing.menuOpen=true;runFrame(20100);assert.equal(pausedTicks,0);loopEnv.crossing.menuOpen=false;runFrame(20120);assert.equal(pausedTicks,1)
const slot=vm.runInNewContext(read('combat-ui.js')+'\ncombatSlot')
for(const width of [320,393,1366]){
  const boxes=[]
  for(const [dx,w,h] of [[0,110,24],[-28,36,6],[28,36,6],[0,40,19],[3,40,19],[-3,40,19]]){
    const box=slot(boxes,width/2+dx,360,w,h,width,768)
    assert.ok(box)
    for(const prev of boxes.slice(0,-1))
      assert.ok(box.x+w<=prev.x||box.x>=prev.x+prev.w||box.y+h<=prev.y||box.y>=prev.y+prev.h)
  }
  assert.equal(slot([],1,240,110,24,width,768).x,4)
  assert.equal(slot([],width-1,240,110,24,width,768).x,width-114)
  assert.equal(slot([],150,10,110,24,width,768),undefined)
}
assert.deepEqual(run('?art=light&view=hut&ux=combat'),pass)

// Toggle HUD without reloading the running encounter or losing zoom and perf.
const links=['?art=snow&view=hut&zoom=2&perf=1&ux=combat','?art=snow&ux=old','/']
  .map(path=>({href:new URL(path,'https://preview.example').href}))
let compact=false,toggle
const menu={append(el){toggle=el},querySelectorAll(){return links}}
const hudEnv={
  URL,location:{href:links[0].href},history:{replaceState(_,__,url){hudEnv.location.href=url.href}},
  crossing:{compact:true},window:{addEventListener(){}},
  document:{documentElement:{classList:{toggle(_,value){compact=value}}},
    createElement(){return {style:{},setAttribute(){},blur(){}}}},
  $:()=>({getBoundingClientRect:()=>({left:10,top:10,width:210,height:57})})
}
const ui=vm.runInNewContext(read('combat-ui.js')+'\n;({installCompactHud,compactVitals})',hudEnv)
ui.installCompactHud(menu)
assert.equal(compact,true)
assert.equal(hudEnv.crossing.reserved.length,9)
toggle.onclick()
assert.equal(compact,false)
toggle.onclick()
assert.equal(compact,true)
assert.equal(links[0].href,'https://preview.example/?art=snow&view=hut&zoom=2&perf=1&ux=hud')
assert.equal(links[1].href,'https://preview.example/?art=snow&ux=old')
assert.equal(links[2].href,'https://preview.example/')
const vitals=ui.compactVitals({lv:4,xp:35,gold:123},19.2,100,70)
for(const value of ['Рівень 4','20 / 100','35 / 70 XP','Золото 123','--earned:50%','#ff6653','--life:19.2%','class="face"'])
  assert.ok(vitals.includes(value))
assert.deepEqual(run('?art=light&view=hut&ux=hud'),pass)
console.log('West',run('?art=light&world=west&view=west&ux=hud').triangles)
const fullWest=run("?art=light&world=west&view=west&sectors=0")
assert(fullWest.triangles>pass.triangles)
assert(fullWest.triangles<212855, "Keep the combined woodland below the previous full-world triangle count")
run('?art=snow&world=west&dusk=1&view=watch&ux=hud')
run('?art=light&world=west&view=bear&ux=hud&zoom=2')
run('?art=light&world=west&view=ridge&ux=hud&patrolTest')
run('?art=light&world=west&view=free&ux=hud&furyTest')
run('?art=light&world=west&view=free&ux=hud&skillTest')
for(const sheet of ['hero','gear'])run('?world=west&art=light&view=free&ux=hud&sheet='+sheet)
run('?world=west&art=light&view=free&ux=hud&lv=10&caveTest')
run('?preview=3&lv=10&caveTest')
run('?world=west&art=light&view=free&ux=hud&sheet=vault&demo=vault')
run('?world=west&art=light&view=free&ux=hud&sheet=shop&servicesTest')
run('?world=west&art=light&view=free&ux=hud&sheet=shop&demo=trade')
run('?world=west&art=light&view=free&ux=hud&sheet=smith&demo=forge')
run('?world=west&art=light&view=free&ux=hud&sheet=compare')

run('?world=west&art=light&view=free&ux=hud&sheet=gear&demo=protect')
run('?world=west&art=light&view=free&ux=hud&sheet=loot')

run('?art=light&world=west&ux=hud&view=free&zoom=2&outfit=1')
run('?art=light&world=west&ux=hud&view=free&march=1')
