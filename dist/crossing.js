// ART-01. Only explicit comparison URLs enter the disposable test world.
const crossing = (() => {
  const query = new URLSearchParams(globalThis.location?.search || '')
  const journey=query.get('journey')??(query.get('classic')==='1'?'legacy':null)
  const campaign=/^(?:[1-6]|legacy)$/.test(journey)&&!query.has('art')&&!query.has('preview')
  if(campaign){
    const weather=globalThis.bureviiPrefs?.weather
    return {journey,lab:query.get('lab')==='1',west:true,day:true,light:true,pass:true,forest:true,articulated:true,sectors:true,
      queue:true,combat:true,compact:true,zoom:1,paused:false,view:'journey',start:[0,218],
      hut:[-139,-650],fire:[-65,-590],backend:'2D',tempest:weather==='storm',
      mode:weather==='storm'||weather==='snow'?'snow':weather==='evening'?'evening':'light'}
  }
  const mode = query.get('art')
  if (!['day', 'base', 'hero', 'forest', 'pass', 'light', 'evening', 'snow'].includes(mode)) return null
  const views = {bank:[0,-610], bridge:[0,-755], ruins:[-131,-855],grove:[83,-852],hut:[-132,-558]}
  const west=query.get('world')==='west'&&['light','evening','snow'].includes(mode)
  if(west)Object.assign(views,{boar:[-457,-485],bear:[-842,-1139],ridge:[-702,-1100],west:[-740,-622],ashes:[-737,-926],camp:[-747,-446],bend:[-520,-618],edge:[-64,-174],forge:[-64,278],free:[0,218],gate:[230,-172]})
  if(west)views.rim=[270,348]
  if(west)views.cabin=[-280,-229]
  if(west)views.saddle=[-700,-1160]
  if(west&&query.has('march'))views.teeth=[-2550,-1040]
  if(west)views.ridgebridge=[-740,-755]
  if(west&&query.has('march'))views.ford=[-1960,-755]
  if(west&&['2','3','4'].includes(query.get('march')))Object.assign(views,{north:[-740,-1560],tower:[-1550,-2080]})
  if(west&&['3','4'].includes(query.get('march')))Object.assign(views,{timber:[-235,17],mill:[-1270,135],coal:[-2270,-105]})
  if(west&&query.get('march')==='4')Object.assign(views,{returning:[0,-99],skins:[-145,160],brook:[-1090,-1700],flight:[-133,-2400],sign:[-235,17],shrine:[-1630,-2420],caravan:[-38,-2482],blind:[-2660,-1680],guard:[-1530,-2140],warden:[-1480,-2015],ringer:[-1390,-4090],den:[-2670,-2205],sled:[-1350,-2040],hare:[-2180,-1640],tracks:[-2160,-1650],standard:[-1622,-2920],lake:[95,-486],east:[116,-2460],valley:[-1630,-2420],breach:[-1540,-3250],chapel:[-1530,-3990],graves:[-2220,-3750]})
  const tempest=west&&mode==='snow'&&query.get('dusk')==='1'
  if(tempest)views.watch=[259,-400]
  const view = Object.hasOwn(views,query.get('view')) ? query.get('view') : 'bank'
  const light=['light','evening','snow'].includes(mode),pass=light||mode==='pass',forest=pass||mode==='forest'
  const lv=west&&+query.get('lv')>1?Math.min(60,Math.round(+query.get('lv'))):0
  return {west,tempest,lv,sectors:query.get('sectors')!=='0',queue:query.get('ux')==='hud',compact:query.get('ux')==='hud',combat:['combat','hud'].includes(query.get('ux')),perf:query.get('perf')==='1',zoom:query.get('zoom')==='2'?2:1,light, day:mode!=='base', pass, forest, articulated:mode==='hero'||forest, mode, view, start:views[view], fire:[-65,-590],
    hut:[-139,-650], paused:true, backend:'2D'}
})()

const winter = Object.freeze({
  snow:'#e4e9e5', mid:'#b9cdd9', shade:'#7985a2', pine:0x24454a,
  rock:0x596577, wood:0x76503f, ember:0xeba35d,
  sky:0xe2eaff, bounce:0x897fa5, sun:0xffdfae
})

function prepareCrossing() {
  const {start, hut, fire} = crossing
  cx=hero.x=start[0]; cam=hero.y=start[1]
  hero.spawn=0
  solids.push([...hut,62],[...fire,24])
  if(crossing.forest)solids.push(...woodlandSolids(),[-95,260,14],[-142,303,24],[-103,303,16],[-183,278,16],[-194,211,18])
  if(crossing.pass)for(const [x,y] of ruinPiers)solids.push([x,y,20])
  mobs.filter(m=>m.pack).forEach((m,i)=>{
    m.x=[94,162,-62][i]; m.y=[-656,-602,-509][i]
  })
}

// The native details toggle is asynchronous. Freeze immediately when leaving the page.
function installJourneyPause(drawer,title){
  function suspend(){
    stop()
    if(modal)return
    crossing.menuOpen=true
    drawer.open=true
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)suspend()
  })
  window.addEventListener('pagehide',suspend)
  if(document.hidden)suspend()
  document.addEventListener('keydown',e=>{
    if(modal||e.code!=='Escape')return
    e.preventDefault()
    e.stopPropagation()
    if(e.repeat)return
    if(drawer.open){
      drawer.open=false
      title.focus()
    }else{
      suspend()
      title.focus()
    }
  },true)
  // A tap on the battlefield must never double as Resume and an attack.
  function shield(e){
    if(!drawer.open||drawer.contains(e.target)||e.target?.closest?.('#displayPause'))return
    e.preventDefault()
    e.stopPropagation()
  }
  for(const type of ['pointerdown','click'])document.addEventListener(type,shield,true)
}

function crossingMenu() {
  const {mode,day,view,backend}=crossing
  const bar=document.createElement('nav')
  bar.setAttribute('aria-label','Переправа · тест без збереження')
  bar.style.cssText='position:fixed;bottom:max(12px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(97%,440px);text-align:center;background:#12222bf5;padding:7px 3px;border-radius:10px;font:12px system-ui'
  bar.innerHTML='<div>Переправа · '+(crossing.tempest?'Вечірня завірюха':mode==='evening'?'Вечір':mode==='snow'?'Снігопад':crossing.light?'Денне світло':crossing.pass?'Застава':mode==='forest'?'Ліс':mode==='hero'?'Варвар':day?'День':'База')+' · '+backend+' · без збереження</div>'
  if(crossing.perf){
    const meter=document.createElement('div')
    meter.style.color='#ffca77'
    bar.append(meter)
    crossing.sample=frameProbe(data=>{
      const calls=crossing.calls,land=crossing.landStats
      meter.textContent=data?data.fps+' FPS · p95 '+data.p95.toFixed(1)+' мс'+
        (calls==null?'':' · '+calls+' викл. WebGL')+(land?' · Сектори '+land.active+'/'+land.total:''):'Збір 120 кадрів…'
    })
    const reset=()=>crossing.sample(null)
    document.addEventListener('visibilitychange',reset)
    window.addEventListener('resize',reset)
    reset()
  }
  function link(name,url,current=false){
    const a=document.createElement('a')
    if(crossing.tempest&&url.startsWith('?art=snow&')&&!url.includes('dusk='))url+='&dusk=1'
    if(crossing.combat&&url.startsWith('?')&&!url.includes('ux='))url+='&ux=combat'
    if(crossing.perf&&url.startsWith('?'))url+='&perf=1'
    if(crossing.west&&url.startsWith('?'))url+='&world=west'+(crossing.sectors?'':'&sectors=0')
    a.href=url+(url.startsWith("?")&&crossing.zoom===2?"&zoom=2":"");a.textContent=name
    a.style.cssText='display:inline-block;padding:10px 4px 6px;color:'+(current?'#ffca77':'#edf4fa')
    if(current)a.setAttribute('aria-current','page')
    bar.append(a)
  }
  for(const [id,name] of [['bank','Берег'],['bridge','Міст'],['ruins','Руїни'],['grove','Гай']])
    link(name,'?art='+mode+'&view='+id,view===id)
  if(crossing.west)for(const [id,title] of [['ashes','Згарище'],['camp','Намети'],['free','Табір'],['gate','Завал'],['ridge','Хребет']])link(title,'?art='+mode+'&view='+id,view===id)
  if(crossing.west)link('10 рівень','?art='+mode+'&view=free&lv=10',crossing.lv===10)
  if(crossing.west)link('Захід','?art='+mode+'&view=west',view==='west')
  if(crossing.forest)link('Хата','?art='+mode+'&view=hut',view==='hut')
  if(crossing.light)link(crossing.combat?'До UX':'Бій UX','?art='+mode+'&view='+view+'&ux='+(crossing.combat?'old':'combat'))
  if(!crossing.articulated)link(day?'Сніг до':'Сніг після','?art='+(day?'base':'day')+'&view='+view)
  if(day&&!crossing.forest)link(mode==='hero'?'Старий герой':'Варвар','?art='+(mode==='hero'?'day':'hero')+'&view='+view)
  if(crossing.articulated&&!crossing.pass)link(crossing.forest?'Ліс до':'Ліс після','?art='+(crossing.forest?'hero':'forest')+'&view='+view)
  if(crossing.light){
    bar.append(document.createElement('br'))
    for(const [id,name] of [['light','День'],['evening','Вечір'],['snow','Снігопад']])
      link(name,'?art='+id+'&view='+view+(id==='snow'?'&dusk=0':''),mode===id&&!crossing.tempest)
    if(crossing.west)link('Вечірня завірюха','?art=snow&dusk=1&view='+view,crossing.tempest)
  }
  if(crossing.pass)link(crossing.light?'До':'Світло','?art='+(crossing.light?'pass':'light')+'&view='+view)
  if(crossing.forest&&!crossing.light)link(crossing.pass?'До':'Застава','?art='+(crossing.pass?'forest':'pass')+'&view='+view)
  const zoom=document.createElement('button')
  zoom.style.cssText='padding:5px 6px;font-size:12px'
  zoom.setAttribute('aria-label','Змінити масштаб')
  zoom.textContent=crossing.zoom+'×'
  zoom.onclick=()=>{
    crossing.zoom=3-crossing.zoom
    zoom.textContent=crossing.zoom+'×'
    for(const link of bar.querySelectorAll('a')){
      const url=new URL(link.href)
      if(!url.searchParams.has('art'))continue
      url.searchParams.set('zoom',crossing.zoom)
      link.href=url.href
    }
    resize()
    crossing.sample?.(null)
    zoom.blur()
  }
  bar.append(zoom)
  if(crossing.combat)installCompactHud(bar)
  if(crossing.journey){
    bar.replaceChildren()
    bar.setAttribute('aria-label','Пауза')
    bar.className='journeyPause'
    const status=document.createElement('div')
    status.setAttribute('role','status')
    crossing.refreshSave=()=>{
      status.textContent=journeyStatus()
      status.className=saveIssue?'saveError':''
    }
    const action=(label,path,run)=>{
      const button=document.createElement('button')
      button.innerHTML=`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="${path}"/></svg>${label}`
      button.onclick=run
      bar.append(button)
    }
    action('Продовжити','M6 3L20 12 6 21Z',()=>{
      const drawer=bar.closest('details')
      drawer.open=false
      drawer.querySelector('summary').focus()
    })
    action('Книга трофеїв','M6 3H18V9Q18 15 12 15Q6 15 6 9ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 15V21M7 21H17',()=>{bar.closest('details').open=false;trophyBook()})
    action('Статистика','M4 21V13H8V21ZM10 21V3H14V21ZM16 21V8H20V21Z',()=>{bar.closest('details').open=false;showLedger()})
    action('Складність','M3 3L21 21M21 3L3 21M3 14L10 21M14 21L21 14',()=>{
      bar.closest('details').open=false
      difficultyScreen()
    })
    action('Зберегти','M6 2H18V22L12 17 6 22Z M9 8H15M12 5V11',()=>{
      save()
    })
    action('Зберегти й вийти','M12 3H4V21H12 M9 12H22M16 6L22 12 16 18',()=>{
      if(save())afterSaving(()=>location.assign(location.pathname),()=>crossing.refreshSave?.())
    })
    const prefs=globalThis.bureviiPrefs??={}
    function volumeRow(key,name){
      const volume=document.createElement('label')
      volume.className='pauseVolume'
      volume.innerHTML=`<span>${name}</span><output></output><input type="range" aria-label="${name}" min="0" max="100" step="5"><span role="alert"></span>`
      const slider=volume.querySelector('input'),percent=volume.querySelector('output')
      slider.value=prefs[key]??(key==='volume'?70:100)
      percent.value=slider.value+'%'
      slider.oninput=()=>{
        prefs[key]=Number(slider.value)
        percent.value=slider.value+'%'
      }
      slider.onchange=()=>{
        const alert=volume.querySelector('[role=alert]')
        try{
          const stored=JSON.parse(shelf.get('bur.settings')||'null')||prefs
          writeNote('bur.settings',{...stored,[key]:prefs[key]})
          alert.textContent=''
        }catch{alert.textContent='Зміна гучності діє лише на цю гру.'}
      }
      return volume
    }
    const balance=document.createElement('details')
    balance.className='balance'
    balance.innerHTML='<summary>Баланс звуку</summary>'
    balance.append(volumeRow('ambience','Оточення'),volumeRow('effects','Ефекти'))
    bar.append(volumeRow('volume','Гучність'),balance,status)
  }else link('Вийти',location.pathname)
  document.querySelector('footer').style.display='none'
  let dock=bar
  if(crossing.queue){
    dock=document.createElement('div')
    dock.id='fieldMenu'
    const drawer=document.createElement('details')
    const title=document.createElement('summary')
    title.textContent=crossing.journey?'Меню':'Перевал · тест'
    drawer.append(title,bar)
    bar.style.cssText=''
    const warning=document.createElement('small')
    warning.textContent=crossing.journey?'Варвар · слот '+crossing.journey:'Перехід за посиланням скине прогрес.'
    bar.prepend(warning)
    dock.append(drawer,zoom)
    drawer.addEventListener('toggle',()=>{
      if(drawer.open){
        stop()
        if(crossing.journey){
          title.textContent='Пауза'
          warning.textContent='Варвар '+(['I','II','III'][crossing.journey-1]||'· Спадок')+' · Рівень '+s.lv+' · Золото '+s.gold
          crossing.refreshSave()
        }
      }
      if(crossing.journey&&!drawer.open)title.textContent='Меню'
      crossing.menuOpen=drawer.open
      if(crossing.journey)gameSound?.refresh()
      crossing.sample?.(null)
    })
    if(crossing.journey)installJourneyPause(drawer,title)
    else{
      document.addEventListener('pointerdown',e=>{
        if(drawer.open&&!drawer.contains(e.target))drawer.open=false
      },true)
      document.addEventListener('keydown',e=>{
        if(e.code==='Escape'&&drawer.open){drawer.open=false;title.focus()}
      })
    }
  }
  document.body.append(dock)
  const fitHint=()=>{
    $('techniques').style.bottom=$('hint').style.bottom=(innerHeight-dock.getBoundingClientRect().top+7)+'px'
    crossing.measureHud?.()
  }
  fitHint()
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(fitHint).observe(dock)
  window.addEventListener('resize',fitHint)
}

// World-space brushwork. One bake for both renderers, independent of R().
function paintCrossing(){
  const canvas=document.createElement('canvas')
  canvas.width=west?.valley?1408:west?.north?1536:west?2048:1024;canvas.height=west?.valley?2048:west?.north?1360:1024
  const ctx=canvas.getContext('2d')
  const left=west?.ford?-3105:west?-1305:-435,top=west?.valley?-4910:west?.north?-2910:west?-1540:-1160,width=west?.ford?3540:west?1740:870,height=west?.valley?4550:west?.north?2550:west?1180:800
  const fullHeight=crossing.forest?450-top:height
  ctx.scale(canvas.width/width,canvas.height/fullHeight);ctx.translate(-left,-top)
  let seed=9137
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  function wash(x,y,rx,ry,ink,alpha,angle=-.24){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(rx,ry)
    const g=ctx.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,ink);g.addColorStop(1,ink+'00')
    ctx.fillStyle=g;ctx.globalAlpha=alpha;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  function stroke(x,y,w,h,ink,a){
    ctx.save();ctx.translate(x,y);ctx.rotate(-.22+rand()*.12)
    ctx.fillStyle=ink;ctx.globalAlpha=a;ctx.beginPath()
    ctx.moveTo(-w,0);ctx.lineTo(-w*.23,-h*.7);ctx.lineTo(w,-h*rand())
    ctx.lineTo(.46*w,.25*h);ctx.lineTo(-.12*w,.43*h);ctx.fill();ctx.restore()
  }
  ctx.fillStyle='#ccdeea';ctx.fillRect(left,top,width,fullHeight)
  for(let i=0;i<72;i++)
    wash(rand()*width+left,top+rand()*height,80+rand()*150,30+rand()*90,
      [winter.snow,winter.mid,'#fff4de',winter.shade][i%4],i%4===3?.26:.67)
  for(let i=0;i<180;i++){
    const x=left+rand()*width,y=top+rand()*height
    for(let j=0;j<6;j++)stroke(x+rand()*46,y+rand()*26,10+rand()*50,2+rand()*12,
      i%3?'#fffef0':'#859bb8',.05+rand()*.12)
  }
  for(const [x,y,r] of [[-139,-650,85],[60,-550,48],[-215,-940,123],[213,-898,82],[-300,-670,77]]){
    wash(x+28,y+12,r*1.5,r*.68,winter.shade,.7)
    for(let i=0;i<26;i++)stroke(x+rand()*r,y+(rand()-.5)*r,r*rand(),10,winter.shade,.12)
  }
  // Paths meet the existing bridge at its actual collision corridor.
  function path(x0,y0,x1,y1,bend,r){
    const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/3)
    for(let i=0;i<=n;i++){
      const t=i/n,x=x0+(x1-x0)*t+bend*Math.sin(t*Math.PI),y=y0+(y1-y0)*t
      const w=r*(.91+.14*Math.sin(t*11)+rand()*.16)
      wash(x,y,w,w*.68,'#879aaa',.19)
      wash(x+5,y,w*.56,w*.51,'#b3aaa1',.16)
      if(i%4===0)stroke(x+(rand()-.5)*w,y,19+rand()*26,5+rand()*6,winter.snow,.37)
      for(let j=0;j<3;j++)stroke(x+(rand()-.5)*w*1.6,y,2+rand()*9,1+rand()*4,
        j?'#e8ede9':'#706865',.12+rand()*.22)
    }
  }
  path(0,-390,0,-709,34,39);path(0,-802,10,-1140,-31,38)
  path(0,-836,-180,-914,-12,29);path(-125,-608,18,-579,0,27)
  if(west){
    if(west.valley){
      for(let i=0;i<130;i++)wash(-370-rand()*2440,-2520-rand()*1980,80+rand()*135,32+rand()*70,i%3?winter.shade:'#fff8e1',.18)
      // Pigment below the tracks, independent of the terrain random stream.
      for(const [x,y] of woodlandStands){
        if(x< -1940&&y< -1390&&y> -2550)wash(x,y,216,132,'#224653',.42)
      }
      for(let j=0;j<15;j++){
        wash(-1540+215*Math.sin(j*8),-2340+j*44,175,15+j%4*5,'#fff9dc',.35,-.12)
        wash(-2270+160*Math.cos(j*4),-3890+j*24,134,39,'#725969',.18,.13)
      }
      wash(-1530,-4130,404,299,'#414779',.48)
      wash(-1530,-4055,65,84,'#ffb760',.54)
      for(const trail of west.valley.trails)for(let i=1;i<trail.length;i++)path(...trail[i-1],...trail[i],4,20)
      for(const [x,y] of west.valley.walls)wash(x,y,50,31,'#424058',.53)
      for(const [x,y] of west.valley.graves)wash(x,y,32,19,'#504853',.55)
      for(const [x,y] of west.valley.relics)wash(x,y,33,22,'#5b4140',.44)
      wash(...west.valley.chapel,155,124,'#63585e',.7)
    }
    if(west.south){
      for(let i=0;i<98;i++)wash(-380-rand()*2450,rand()*780-405,60+rand()*95,20+rand()*49,i%3?winter.mid:'#fff2d7',.32)
      for(const trail of west.south.trails)for(let i=1;i<trail.length;i++)path(...trail[i-1],...trail[i],6,21)
      for(const p of west.south.kilns)wash(...p,92,70,'#2f2633',.88)
      wash(...west.south.mill,160,102,'#835537',.79)
    }
    if(west.north)for(const trail of west.north.trails)for(let i=1;i<trail.length;i++)path(...trail[i-1],...trail[i],5,21)
    if(west.ford)for(const trail of [west.march,west.spur])for(let i=1;i<trail.length;i++)path(...trail[i-1],...trail[i],0,24)
    for(let i=1;i<west.trail.length;i++)path(...west.trail[i-1],...west.trail[i],0,28)
    path(-740,-890,-943,-958,9,19)
    for(let i=0;i<140;i++)stroke(-400-rand()*850,-400-rand()*740,45+rand()*60,12,winter.shade,.13)
  }
  for(const side of [-1,1])for(let i=0;i<(west?.ford?190:west?96:48);i++){
    const x=left+i*19,bank=crossing.pass?riverSection(x):{y:-755,half:35}
    wash(x,bank.y+side*(bank.half+11),43,18,winter.shade,.32)
  }
  wash(...crossing.fire,58,44,'#ffc883',.82)
  if(crossing.forest){
    for(const [x,y,h] of woodlandStands){
      wash(x+23,y+8,h*.86,h*.32,winter.shade,.56,-.08)
      for(let i=0;i<16;i++)stroke(x+rand()*h*.6,y+rand()*19,rand()*h*.39,4,winter.shade,.14)
    }
  }
  if(west){
    for(let i=1;i<west.ridge.length;i++)path(...west.ridge[i-1],...west.ridge[i],0,21)
    wash(-700,-1240,131,48,winter.shade,.54)
    if(west.valley){
      // Paired runner grooves taper into drifted snow. No extra surface meshes.
      wash(-1350,-2110,49,47,'#3a3841',.68)
      wash(-2160,-1720,72,22,'#3a343a',.65,.21)
      wash(-1608,-2984,39,23,'#423545',.55)
      for(let j=0;j<29;j++){
        const x=-1350+j*3+j*j*.045,y=-2110-j*6
        for(const side of [-1,1]){
          wash(x+side*14,y+side*4,9,3.4,'#505e73',.55-j*.014,-1.1+j*.01)
          wash(x+side*14+3,y+side*4,9,2,'#fff9dc',.44-j*.012,-1.1+j*.01)
        }
      }
      // Offset pairs of pads crossing the trail towards the broken fir.
      for(let j=0;j<17;j++){
        const x=-2260+j*8+(j%2?5:-5),y=-1488-j*13+12*Math.sin(j*.55)
        wash(x,y+3,6,5,'#fff5dc',.7)
        wash(x,y,5,6,'#374054',.77)
        for(const dx of [-2,2])wash(x+dx+2,y-5,2.4,3,'#404354',.74)
      }
    }
    wash(...ashes,111,83,'#42363a',.94)
    wash(...bivouac,97,67,'#78624a',.51)
    wash(...bivouac,38,32,'#211f25',.96)
  }
  if(crossing.forest){
    for(let i=0;i<115;i++){
      const x=rand()*870-435,y=rand()*820-370
      wash(x,y,70+rand()*125,24+rand()*46,i%3?'#fff3d9':'#6e88ab',.19)
      for(let j=0;j<6;j++)stroke(x+rand()*62,y+rand()*35,16+rand()*54,3+rand()*10,
        j%3?'#fffef0':'#728cb2',.06+rand()*.1)
    }
    for(const [x,y,h] of campSpruces){
      wash(x+12,y-8,h*.61,h*.35,'#52678d',.45)
      wash(x-10,y+7,34,12,'#fff9e8',.46)
    }
    path(0,-390,0,-28,31,36)
    for(const side of [-1,1]){
      path(0,-28,side*73,132,side*15,26)
      path(side*73,132,side*79,237,side*9,23)
      path(side*79,237,0,258,0,21)
      path(side*73,108,side*134,75,0,16)
      wash(side*138,58,95,56,'#544e4a',.43)
      wash(side*139,247,81,46,'#4c5261',.42)
    }
    wash(0,158,148,116,'#97765a',.54)
    wash(0,158,70,56,'#433735',.86)
    for(let i=0;i<120;i++){
      const a=rand()*Math.PI*2,r=rand()*70
      stroke(Math.cos(a)*r,158+Math.sin(a)*r*.79,1+rand()*4,1+rand()*3,'#49372e',.44)
    }
  }
  if(crossing.forest)for(const [x,y,size,angle,kind] of vergePatches){
    const r=kind==="log"?44:kind==="stump"?21:16
    wash(x+3,y+2,r*size,10*size,"#53637e",.47,angle)
    wash(x-4,y+7,r*size,6*size,"#f9faf2",.4,angle)
  }
  if(crossing.forest)for(const [x,y,r] of woodlandRocks){
    wash(x+r*.46,y-r*.18,r*1.75,r*.94,'#364966',.71)
    wash(x-r*.4,y+r*.43,r*1.62,r*.57,'#fff8e7',.72)
    for(let j=0;j<11;j++){
      const a=x+(rand()-.52)*r*2.8,b=y+r*(.46+rand()*.61)
      stroke(a,b,r*(.08+rand()*.16),r*.09,'#566881',.46)
      stroke(a-1,b-1,r*.13,r*.06,'#f3f6ed',.69)
    }
  }
  if(crossing.pass)for(const [x,y,r] of rimSpurs){
    wash(x+6,y-5,2.4*r,r*1.25,'#435c7a',.5)
    wash(x-5,y+3,r*1.7,r*.61,'#fffaec',.58)
  }
  if(crossing.pass){
    // Compressed, dirty snow at frequently used entrances.
    for(const [x,y,dx,dy,n] of [[-127,-598,49,14,8],[-132,78,54,44,12],
      [131,78,-38,47,11],[-119,269,-18,30,7],[-80,251,-18,38,8]]){
      wash(x+dx*.5,y+dy*.5,41,16,'#806f62',.37,Math.atan2(dy,dx))
      for(let i=0;i<n;i++){
        const a=x+i*dx/n+(i%2?3:-3)+rand()*3,b=y+i*dy/n+(i%2?-3:3)
        stroke(a,b,4,5,'#566576',.31)
        stroke(a+1,b+2,4,2,'#fffaeb',.39)
      }
    }
  }
  if(crossing.light)daylightGround(wash,crossing.fire)
  if(crossing.light&&crossing.pass)cabinYard(ctx,wash)
  if(west?.valley){
    const id=v=>v
    for(const [r,col] of [[1.025,'#c4d3db'],[1.012,'#ecf0e9'],[1,'#789dae'],[.956,'#85bac8'],[.87,'#91c8d4']])
      tishaBand(ctx,id,id,r,col)
    wash(226,-510,116,98,'#346889',.73)
    wash(193,-548,92,42,'#c7ecdf',.58)
    for(let i=0;i<145;i++){
      const a=rand()*6.28,r=Math.sqrt(rand())*.92
      stroke(...tishaShore(a,r),4+rand()*23,1+rand()*6,i%4?'#eeffff':'#467ba0',.15+rand()*.39)
    }
    for(const a of [.37,2.8,4.2,5.46]){
      ctx.beginPath()
      for(let i=0;i<9;i++)ctx.lineTo(...tishaShore(a+.05*Math.sin(i*4),.98-i*.069))
      ctx.lineWidth=2.4;ctx.strokeStyle='#d6f4f2';ctx.stroke()
    }
  }
  if(west?.brooks)paintBrooks(ctx,wash,west)
  if(west?.caravan){
    for(const [x,y,r] of [[-22,-2540,86],[-121,-2508,43],[30,-2593,35],[-219,-2610,27]])
      wash(x,y,r,r*.58,'#453b37',.58)
    for(let i=0;i<14;i++)for(const side of [-1,1])
      stroke(77-i*7,-2470-i*5+side*12,8,2,'#695747',.36)
  }
  if(west?.tracking){
    wash(-2718,-1730,100,58,'#655440',.72)
    const points=west.tracking.trail
    let foot=1
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y
      const count=Math.ceil(Math.hypot(dx,dy)/27)
      for(let j=0;j<count;j++){
        ctx.save()
        ctx.translate(x+dx*j/count,y+dy*j/count)
        ctx.rotate(Math.atan2(dy,dx)+Math.PI/2)
        ctx.translate(foot*6,0)
        foot=-foot
        const pad=(x,y,w,h)=>{
          ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill()
        }
        ctx.fillStyle='#f5f7ed';pad(0,2,6,5)
        ctx.fillStyle='#526782';pad(0,0,6,4.5)
        for(let toe=-1;toe<=1;toe++)pad(toe*4.6,-8+toe*toe*1.4,1.9,2.4)
        ctx.restore()
      }
    }
  }
  if(crossing.pass)paintRiver(ctx,wash)
  return {canvas,left,top,width,height:fullHeight}
}

// Use real frame intervals rather than the clamped simulation clock.
function frameProbe(report){
  const samples=new Float64Array(120)
  let previous,count=0,total=0
  return function sample(timestamp){
    if(timestamp==null){
      previous=undefined;count=total=0
      report(null)
      return
    }
    const elapsed=timestamp-previous
    previous=timestamp
    if(!(elapsed>0))return
    samples[count++]=elapsed
    total+=elapsed
    if(count===samples.length){
      samples.sort()
      report({fps:Math.round(count*1000/total),p95:samples[Math.ceil(count*.95)-1]})
      count=total=0
    }
  }
}

// Paint ice directly into the ground texture, leaving all crossings walkable.
function paintBrooks(ctx,wash,field){
 ctx.save()
 ctx.lineCap=ctx.lineJoin='round'
 for(const points of field.brooks){
   for(const [size,ink] of [[1.55,'#96aabc'],[1.39,'#e5ebea'],[1,'#628898'],[.81,'#8fbac6'],[.54,'#accdd2']]){
     for(let i=1;i<points.length;i++){
       const a=points[i-1],b=points[i],c=points[i+1]||b
       ctx.strokeStyle=ink
       ctx.lineWidth=(17+7*Math.sin(i*2.6)+i)*size
       ctx.beginPath()
       ctx.moveTo(...(i===1?a:[(a[0]+b[0])/2,(a[1]+b[1])/2]))
       ctx.quadraticCurveTo(...b,(b[0]+c[0])/2,(b[1]+c[1])/2)
       ctx.stroke()
     }
   }
   for(let i=1;i<points.length;i++){
     const [x,y]=points[i], [u,v]=points[i-1]
     wash((x+u)/2,(y+v)/2,16,5,'#efffff',.84)
     wash(x,y,40,21,'#f3f6f0',.55)
   }
 }
 for(const [x,y,a] of field.snags)wash(x+3,y-3,61,16,'#475975',.63,-a)
 ctx.restore()
}
