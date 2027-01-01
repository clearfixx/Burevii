const places=[['Табір Вільних',0,158],['Стежка',-57,-82],['Хата',-257,-320],['Улоговина',-105,-550],['Озеро Тиша',223,-500],['Міст',0,-755],['Руїни',-215,-945],['Брама',55,-1050]]
const atlasView=frame=>frame?[-408,.5]:west?.valley?[-2068,.184]:west?.north?[-1092,.26]:west?.ford?[-512,.26]:west?[-512,.51]:[-408,.59]
let [atlasY,atlasScale]=atlasView()
if(west)places.push(['Хребет Вітрів',-760,-1290],['Завал',...sealedGate],['Намети',...bivouac],['Переправа',-740,-755],['Згарище',...ashes])
if(west?.ford)places.push(['Вовчий брід',west.ford,-755],['Кам’яні зуби',-2670,-1160],['Соснова коса',-2550,-610])
if(west?.north)places.push(['Біла Варта',-1550,-2220],['Глухий бір',-2340,-1680],['Круча',-740,-2310])
if(west?.south)places.push(['Лісопильня',-1270,5],['Вуглярні',-2360,-30])
if(west?.valley)places.push(['Увал',-100,-2860],['Пролом',-1540,-3440],['Могильники',-2310,-3750],['Каплиця',-1530,-4130])
let terrainCache
function atlas(canvas,full=false,bake=false,focus=null,view=null){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,z=view?.z??(full?atlasScale:.4)
 const X=x=>w/2+(x-(view?.x??(full||bake?(west?west.center:0):hero.x)))*z,Y=y=>h/2+(y-(view?.y??(full||bake?atlasY:hero.y)))*z
 function oval(x,y,a,b,color){g.beginPath();g.ellipse(X(x),Y(y),a,b,0,0,7);g.fillStyle=color;g.fill()}
 function dot(x,y,r,col){oval(x,y,r+2,r+2,'#102933');oval(x,y,r,r,col)}
 function path(points,col,t){g.strokeStyle=col;g.lineWidth=t;g.beginPath();for(let [x,y] of points)g.lineTo(X(x),Y(y));g.stroke()}
 if(!full&&!bake){
  if(!terrainCache){
   terrainCache=document.createElement('canvas')
   terrainCache.width=west?.ford?1536:west||world.frame?816:544;terrainCache.height=west?.valley?2200:west?.north?1472:880
   atlas(terrainCache,false,true)
  }
  g.drawImage(terrainCache,X(west?west.center:0)-terrainCache.width/2,Y(atlasY)-terrainCache.height/2)
 }else{
 g.fillStyle='#163342';g.fillRect(0,0,w,h)
 if(world.plan)planMap(g,X,Y,z)
 else{
 g.fillStyle='#547576';g.fillRect(X(-354),Y(-1180),708*z,1545*z)
 if(west){
   g.fillRect(X(west.left),Y(west.top),((west.valley?354:-354)-west.left)*z,(west.bottom-west.top)*z)
   if(west.ford){
     path(west.march,'#dbc49e',3);path(west.spur,'#c2ab85',2)
   }
   if(west.valley){
     for(const trail of west.valley.trails)path(trail,'#e3c69d',3)
     for(const [x,y] of west.valley.walls)oval(x,y,22*z,11*z,'#243139')
   }
   if(west.south)for(const trail of west.south.trails)path(trail,'#d9b184',3)
   if(west.north)for(const trail of west.north.trails)path(trail,'#e9d4ab',3)
   path(west.ridge,'#cab898',3)
   path(west.trail,'#ddc396',4)
   for(const [x,y] of woodlandStands)if(x< -354||y< -1180)oval(x,y,15*z,22*z,'#284c50')
 }
 for(let i=0;i<370;i++){let x=330*Math.sin(i*13.12),y=-1150+(i*157)%1490;oval(x,y,z*18,z*11,i%2?'#57797b':'#507073')}
 for(let i=0;i<140;i++){
 let x=(i%2?1:-1)*(295+44*Math.sin(i*47)),y=-1150+i*10.7;if(west&&x<0&&worldLeft(y)< -354)x+=west.left+354
 g.fillStyle=i%3?'#284c50':'#3b6161';g.beginPath();g.moveTo(X(x),Y(y)-9);g.lineTo(X(x)-6,Y(y)+5);g.lineTo(X(x)+6,Y(y)+5);g.fill()
 }
 const start=west?west.left:-354,n=Math.ceil((354-start)/6)
 g.beginPath()
 for(const side of [-1,1])for(let i=0;i<=n;i++){
   const x=start+(354-start)*(side<0?i:n-i)/n,bank=sectionAt(x)
   g.lineTo(X(x),Y(bank.y+side*bank.half))
 }
 g.fillStyle='#204c65';g.fill()
 if(west?.valley){
   tishaBand(g,X,Y,1,'#30819b')
   tishaBand(g,X,Y,.85,'#74b8c7')
 }else{
 oval(226,-500,143*z,145*z,'#30819b');oval(226,-500,119*z,122*z,'#63a5b3')
 }
 path([[0,250],[0,0],[-57,-82],[23,-247],[-43,-480],[29,-650],[0,-750],[0,-865],[55,-1050]],'#ddc396',5)
 path([[-257,-320],[23,-247]],'#bea985',3);path([[-215,-945],[0,-865]],'#bea985',3)
 for(const [x] of world.river.crossings)path([[x,-796],[x,-714]],'#ac7451',46*z)
 }
 for(let [x,y] of tents){g.fillStyle='#deb785';g.fillRect(X(x)-5,Y(y)-4,10,8)}
 for(let [name,x,y] of world.spots||places){
 dot(x,y,full?8:5,'#ffcc76')
 if(full&&!west?.valley){g.font='bold 27px Georgia,serif';g.textAlign=x>180?'right':x< -180?'left':'center';g.strokeStyle='#163342';g.lineWidth=6;g.strokeText(name,X(x),Y(y)-17);g.fillStyle='#fff8de';g.fillText(name,X(x),Y(y)-17)}
 }
 if(west)dot(digger.x,digger.y,5,'#8df2b5')
 for(let p of people)dot(p.x,p.y,4,'#8df2b5')
 for(let p of gates())dot(p.x,p.y,6,'#d9c48c')
 if(bake)return
 }
 const quest=focus||storyTarget()
 if(quest)dot(quest.x,quest.y,full?11:7,"#ffe485")
 for(let u of mobs)if(!u.dead&&(!u.silver||D(u.x-hero.x,u.y-hero.y)<150))dot(u.x,u.y,u.leader||u.i?8:5,'#ff775f')
 for(let b of boxes)if(!b.id||s.found.includes(b.id))dot(b.x,b.y,4,'#e3c297')
 let p=goal;while(p?.next)p=p.next
 if(p)dot(p.x,p.y,9,'#fff')
 dot(hero.x,hero.y,10,'#40e8ff');oval(hero.x,hero.y,4,4,'white')
 if(full&&west?.valley)canvas.titles=placeTitles(g,X,Y,w,h,quest,view?.local)
 if(full&&quest){
   const x=X(quest.x),y=Y(quest.y)
   g.beginPath();g.moveTo(x,y-32);g.lineTo(x+25,y);g.lineTo(x,y+32);g.lineTo(x-25,y);g.lineTo(x,y-32)
   g.strokeStyle='#392316';g.lineWidth=11;g.stroke()
   g.strokeStyle='#ffdc78';g.lineWidth=6;g.stroke()
 }

}
function fieldEntries(){
 const own=westernLand&&bookEntry()
 if(!west)return own?[own]:[]
 const memory={
   new:['Чутка','Досліди згарище за західним мостом.',hearth],
   search:['Пошук','Оглянь згасле багаття біля покинутих наметів.',letter],
   return:['Повернення','Передай лист Марти привидові на згарищі.',hearth],
   done:['Виконано','Привид дізнався, що його родина врятувалася.',null]
 }[embers]
 const crown=hunt.paid?['Виконано','Остап почув історію про бій на озері.',null]:
   hunt.won?['Нагорода','Повернися до Остапа в Табір Вільних.',people.find(p=>p.role==='guide')]:
   ['Полювання','Здолай Вінець Бурі на озері Тиша під час вечірньої завірюхи.',{x:195,y:-478}]
 return [...(west.bell?[bellEntry()]:[]),['Незгасла пам’ять',50,...memory],['Корона на льоду',60,...crown],...(west.coal?.seen?[coalEntry()]:[]),...(west.tracking&&(west.tracking.won||s.found.includes(west.tracking.cache.id))?[trackingEntry()]:[]),...(west.caravan?.sites.some(p=>p.seen)?[caravanEntry()]:[]),...(own?[own]:[])]
}
function journalMark(kind){
 const paths={
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17 M15 5v17',
  book:'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15 M5 8l4 1 M15 9l4-1 M5 12l4 1',
  pin:'M12 22Q4 13 4 10a8 8 0 1 1 16 0q0 3-8 12z M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  ash:'M11 2Q13 8 6 11L5 8C-2 24 23 27 20 12l-3-5-1 5Q16 6 11 2z M10 21q-2-4 3-7l2 6',
  crown:'M4 16L2 6l6 5 4-8 4 8 6-5-2 10z M5 20h14 M12 13v-1',
  done:'M3 12l6 6L21 5'
 }
 return enamel('journalMark','<path fill="none" stroke="currentColor" stroke-width="1.8" d="'+paths[kind]+'"/>')
}
function fieldTabs(book){
 if(!westernLand)return ''
 return '<nav class="fieldTabs"><button class="sub" aria-pressed="'+!book+'" onclick="showMap(-1,true)">' + journalMark('map') + 'Карта</button><button class="sub" aria-pressed="'+book+'" onclick="fieldJournal(true)">' + journalMark('book') + 'Журнал</button></nav>'
}
function fieldJournal(swap=false){
 if(!westernLand||hero.dead||(modal&&!swap))return
 const pages=fieldEntries().map(([name,gold,state,line,target],i)=>({i,done:!target,html:
   `<section class="fieldPage${target?'':' finished'}">
      <span class="seal" aria-hidden="true">${journalMark(!target?'done':name==='Незгасла пам’ять'?'ash':name==='Корона на льоду'?'crown':'book')}</span>
      <div><small>${state}</small><h3>${name}</h3><p>${line}</p>
      <div class="reward"><b>${coinArt()}${target?'':'Отримано '}${gold}</b>
      ${target?`<button class="sub" onclick="showMap(${i},true)">${journalMark('pin')}На карті</button>`:''}</div></div>
    </section>`}))
 const chapter=done=>pages.filter(p=>p.done===done).map(p=>p.html).join('')
 const history=chapter(true),active=chapter(false)
 openPanel('Журнал завдань',fieldTabs(true)+'<button class="trophyLink" onclick="trophyBook()">Книга трофеїв · '+hunting.getBosses().reduce((n,b)=>n+b.found,0)+'/6</button><div class="chronicle">'+active+
   (history?'<details '+(active?'':'open')+'><summary>Завершені · '+pages.filter(p=>p.done).length+'</summary>'+history+'</details>':'')+'</div>')
}
function showMap(index=-1,swap=false){
 if((modal&&!swap)||hero.dead)return
 const entry=fieldEntries()[index],focus=entry?.[4]
 const caption=focus?'<b>'+entry[0]+'</b> · '+entry[3]+'<button id="fieldGo">'+journalMark('pin')+'Вирушити до цілі</button>':'Торкнися карти, щоб вирушити до вибраного місця.'
 const inspect=west?.valley?'<nav class="fieldTabs"><button id="atlasAll" class="sub" aria-pressed="true">Перевал</button><button id="atlasNear" class="sub" aria-pressed="false">'+(focus?'Біля цілі':'Околиці')+'</button></nav>':''
 const origin=focus||hero
 const risk=hasRegions()?'<div class="regionBar"><div id="atlasArea" aria-live="polite">'+regionLabel(origin)+'</div><button class="sub" id="atlasRisk" aria-pressed="false">Оглянути</button></div>':''
 openPanel(world.name,fieldTabs(false)+inspect+risk+'<div class="fieldChart"><canvas id="atlas" width="'+(west||world.frame?880:490)+'" height="980" style="width:min(100%,'+(west||world.frame?51:29)+'dvh);height:auto;cursor:crosshair"></canvas></div>'+
   '<div class="fieldKey"><span style="color:#67e6fa">● Герой</span><span style="color:#ff9680">● Ворог</span><span style="color:#8df2b5">● Мешканець</span>'+(west?'<span style="color:#ffdc78">⚑ Ціль</span>':'')+'</div>'+
   '<div class="fieldNote" id="atlasNote">'+caption+'</div><small>Схованки · '+foundHere()+'/'+boxes.filter(b=>b.id).length+'</small>')
 const el=$('atlas')
 let preview=false
 if(risk)$('atlasRisk').onclick=()=>{
   preview=!preview
   $('atlasRisk').setAttribute('aria-pressed',String(preview))
   $('atlasRisk').textContent=preview?'До руху':'Оглянути'
   $('atlasNote').hidden=preview
   $('atlasArea').innerHTML=preview?'Торкнися місця на карті, щоб оцінити небезпеку':regionLabel(origin)
 }
 let view
 function draw(local){
   view=atlasWindow(local,focus||hero)
   atlas(el,true,false,focus,view)
   if(inspect){
     $('atlasAll').setAttribute('aria-pressed',String(!local))
     $('atlasNear').setAttribute('aria-pressed',String(local))
   }
 }
 if(inspect){
   $('atlasAll').onclick=()=>draw(false)
   $('atlasNear').onclick=()=>draw(true)
 }
 draw(false)
 if(focus)$('fieldGo').onclick=()=>{hide();if(crossing)crossing.paused=false;walkTo(focus)}
 el.onclick=e=>{
   const b=el.getBoundingClientRect(),px=(e.clientX-b.left)*el.width/b.width,py=(e.clientY-b.top)*el.height/b.height
   const dest=atlasTap(el,view,px,py)
   if(preview){$('atlasArea').innerHTML=regionLabel(dest);return}
   hide();if(crossing)crossing.paused=false
   walkTo(dest)
 }
}
let prints=[],lastPrint=null,foot=1
function tracks(){
 if(render3d&&crossing?.articulated&&crossing.light&&west?.valley)return winterMarks()
 if(hero.walk&&!hero.dead&&(!lastPrint||D(hero.x-lastPrint.x,hero.y-lastPrint.y)>14)){
  foot*=-1;lastPrint={x:hero.x,y:hero.y,t:time,dir:hero.heading||0,foot};prints.push(lastPrint)
 }
 prints=prints.filter(p=>p.t>time-6)
 for(let p of prints){
  c.save();c.translate(p.x,p.y);c.rotate(-p.dir);c.globalAlpha=.35*(1-(time-p.t)/6);oval(6*p.foot,0,3,5,'#466780');c.restore()
 }
}

// A full map owns its projection. Do not mutate the minimap cache on zoom.
function atlasWindow(local,center){
 if(!local)return {x:west?west.center:0,y:atlasY,z:atlasScale,local:false}
 const z=.52,dx=410/z,dy=455/z
 return {x:clamp(center.x,west.left+dx,354-dx),y:clamp(center.y,west.top+dy,365-dy),z,local:true}
}
function atlasTap(el,view,px,py){
 const hit=el.titles?.find(t=>Math.abs(t.x-px)<=t.w/2&&Math.abs(t.y-py)<=t.h/2)
 if(hit)return hit.dest
 const y=clamp((py-el.height/2)/view.z+view.y,west?west.top:-1180,365)
 const x=clamp((px-el.width/2)/view.z+view.x,worldLeft(y),worldRight(y))
 if(west?.valley){
   const near=places.find(([,a,b])=>Math.hypot(x-a,y-b)*view.z<=15)
   if(near)return approachPlace(...near)
 }
 return {x,y}
}
function approachPlace(name,x,y){
 const offset={'Табір Вільних':60,'Хата':75,'Улоговина':75,'Завал':75,'Намети':30,'Лісопильня':130,'Вуглярні':50,'Каплиця':140}
 return {x,y:y+(offset[name]||0)}
}
function placeTitles(g,X,Y,w,h,quest,local){
 const marks=places.map(([name,x,y])=>({name,x:X(x),y:Y(y),dest:approachPlace(name,x,y)}))
 const occupied=marks.map(p=>({...p,w:24,h:24}))
 occupied.push({x:X(hero.x),y:Y(hero.y),w:36,h:36},{x:w-42,y:45,w:84,h:90})
 if(quest)occupied.push({x:X(quest.x),y:Y(quest.y),w:70,h:84})
 const enemies=mobs.filter(u=>!u.dead&&!u.silver).map(u=>[X(u.x),Y(u.y)])
 const titles=[]
 g.save()
 g.font='bold 31px Georgia,serif'
 g.textAlign='center';g.textBaseline='middle'
 for(const p of marks){
   if(p.x<0||p.x>w||p.y<0||p.y>h)continue
   if(!local&&['Стежка','Улоговина','Хата','Міст','Руїни','Намети','Соснова коса','Завал','Брама'].includes(p.name))continue
   const title=!local&&p.name==='Озеро Тиша'?'Тиша':p.name
   const width=Math.ceil(g.measureText(title).width)+14
   let best,score=Infinity
   for(const [dx,dy] of [[0,-38],[0,38],[1,0],[-1,0],[1,-32],[-1,-32],[1,32],[-1,32],[0,-64],[0,64],[1,60],[-1,60],[1,-60],[-1,-60],[0,-91],[0,91],[-1.4,0],[-1.4,51],[-1.4,-51],[0,49],[0,-49],[1.5,0]]){
     const x=clamp(p.x+dx*(width/2+17),width/2+6,w-width/2-6),y=p.y+dy
     if(y<26||y>h-26||occupied.some(r=>Math.abs(r.x-x)<(r.w+width)/2+3&&Math.abs(r.y-y)<r.h/2+23))continue
     const cost=Math.hypot(x-p.x,y-p.y)+enemies.filter(([a,b])=>Math.abs(a-x)<width/2+6&&Math.abs(b-y)<25).length*90
     if(cost<score){best={x,y,w:width,h:42,name:p.name,dest:p.dest};score=cost}
   }
   if(!best)continue
   occupied.push(best);titles.push(best)
   g.lineWidth=7;g.lineJoin='round';g.strokeStyle='#112936';g.fillStyle='#fff1ce'
   g.strokeText(title,best.x,best.y);g.fillText(title,best.x,best.y)
 }
 g.restore()
 return titles
}

const terrainRisk={calm:'Нижче твого рівня',fair:'За твоїм рівнем',risky:'Небезпечно',deadly:'Смертельна небезпека'}
function regionBadge(r){
 return r?'<small class="landRisk '+r.danger+'">Рівні '+r.min+'–'+r.max+' · '+terrainRisk[r.danger]+'</small>':''
}
function regionLabel(point){
 const r=regionInfo(point.x,point.y)
 return r?'<b>'+r.name+'</b>'+regionBadge(r):''
}
let knownLand,nextLand,sinceLand,remainingLand=0
function announceRegion(dt=0){
 const r=regionAt(hero.x,hero.y),banner=$('regionBanner')
 if(!r||!banner)return
 if(nextLand!==r){nextLand=r;sinceLand=time}
 if(knownLand!==r&&(!knownLand||time-sinceLand>=.4)){
   knownLand=r
   banner.innerHTML=regionLabel(hero)
   remainingLand=3
   banner.hidden=false
 }
 if(!banner.hidden&&(hero.dead||(remainingLand-=dt)<=0||mobs.some(m=>!m.dead&&D(hero.x-m.x,hero.y-m.y)<90)))banner.hidden=true
}

// The articulated stance starts at phase ¼ (left) and ¾ (right).
let frostPuffs=[],nextExhale=0
function winterContact(rig,v,before,phase,stride,turn,travel){
 if(hero.dead||hero.spawn||travel>=30){
   frostPuffs.length=0
   nextExhale=time+.35
   return
 }
 if(!stillAir&&time>=nextExhale){
   rig.head.localToWorld(v.set(0,3,9))
   frostPuffs.push({x:v.x,y:v.z*.8-v.y*.6,t:time,dir:turn})
   nextExhale=time+(stride?1.38:2.37)
 }
 if(!stride)return
 for(const leg of rig.legs){
   const contact=(leg.side<0?.5:1.5)*Math.PI
   if(!(before<=phase?before<contact&&contact<=phase:before<contact||contact<=phase))continue
   leg.foot.localToWorld(v.set(0,-4,1))
   const x=v.x,y=v.z*.8
   if(Math.hypot((x-226)/156,(y+500)/152)<1||Math.abs(y+755)<66&&bridgeDistance(x)<62)continue
   prints.push({x,y,t:time,dir:turn+leg.side*.1,foot:leg.side,boot:true})
 }
}
function winterMarks(){
 const trail=render3d?.wildTracks
 if(trail?.length){
  const duration=crossing.mode==='snow'?3:9
  while(trail.length&&time-trail[0].t>=duration)trail.shift()
  c.save()
  for(const p of trail){
   if(Math.abs(p.x-cx)>W/Z/2+14||Math.abs(p.y-cam)>H/Z*.55+12||D(p.x-hero.x,p.y-hero.y)<14)continue
   c.globalAlpha=.48*(1-(time-p.t)/duration)
   if(p.angle!=null){
    c.save();c.translate(p.x,p.y);c.scale(1,.8);c.rotate(-p.angle)
    if(p.bear){
     oval(0,-1,4.5,3.8,'#52687b')
     for(let j=-2;j<=2;j++)oval(j*2.45,4-j*j*.42,1.12,1.65,'#40586c')
    }else{
     for(const side of [-1,1])oval(side*1.65,0,1.3,3.6,'#435970')
    }
    c.restore();continue
   }
   for(const side of [-1,1]){
    const y=p.y+side*(p.hoof?1.25:3)
    oval(p.x+1,y+1,3,1.4,'#f2fbff')
    oval(p.x,y,2.7,1.15,'#435970')
   }
   if(!p.hoof)oval(p.x+6,p.y,1.9,1.6,'#435970')
  }
  c.restore()
 }
 const storm=crossing.mode==='snow',life=storm?3:7
 while(prints.length&&time-prints[0].t>=life)prints.shift()
 while(frostPuffs.length&&time-frostPuffs[0].t>=.92)frostPuffs.shift()
 c.save()
 for(const p of prints){
   const age=time-p.t
   if(!p.boot||age<0||D(hero.x-p.x,hero.y-p.y)<11)continue
   c.save();c.translate(p.x,p.y);c.scale(1,.8);c.rotate(-p.dir)
   if(!render3d?.bootLayer){
   c.globalAlpha=.46*(1-age/life)
   oval(1,2,3.7,5.1,'#f5fcff')
   oval(0,2,3.3,4.5,'#465f76')
   oval(0,-4,2.9,2.1,'#52687b')
   }
   if(!stillAir&&age<.32){
     const t=age/.32
     c.globalAlpha=.85*(1-t)
     for(let i=0;i<5;i++){
       const a=i*2.4
       oval(Math.sin(a)*(3+11*t),-5-t*(9+i*3)+Math.cos(a)*4,1.6-t,.95,'#f5fbff')
     }
   }
   c.restore()
 }
 if(!hero.dead&&!stillAir)for(const p of frostPuffs){
   const t=(time-p.t)/.92
   for(let i=0;i<3;i++){
     const a=t-i*.085
     if(a<=0)continue
     const d=6+21*a,r=3+10*a
     const x=p.x+Math.sin(p.dir)*d+a*a*(storm?41:8)
     const y=p.y+.8*Math.cos(p.dir)*d-17*a*a
     const fog=c.createRadialGradient(x,y,0,x,y,r)
     fog.addColorStop(0,'#f4fbff');fog.addColorStop(1,'#e5f4ff00')
     c.fillStyle=fog;c.globalAlpha=.37*Math.sin(Math.PI*t)
     c.fillRect(x-r,y-r,2*r,2*r)
   }
 }
 c.restore()
}
