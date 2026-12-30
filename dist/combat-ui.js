// UX-00. Screen-space layout shared by WebGL and the Canvas scene.
function combatSlot(used,x,y,w,h,width,height){
  if(w+8>width||x<0||x>width||y<0||y>height)return
  const left=Math.max(4,Math.min(width-w-4,x-w/2))
  for(let row=0;row<6;row++){
    const top=y-h-row*(h+4)
    if(top<4)return
    if(used.some(b=>left<b.x+b.w+3&&left+w+3>b.x&&top<b.y+b.h+3&&top+h+3>b.y))continue
    const box={x:left,y:top,w,h}
    used.push(box)
    return box
  }
}

function combatOverlay(){
  const X=x=>W/2+(x-cx)*Z,Y=y=>H*.53+(y-cam)*Z
  const focus=mobs.find(u=>!u.dead&&D(u.x-hero.x,u.y-hero.y)<70)
  const mini=Math.max(85,Math.min(125,W*.23))
  const used=crossing.reserved?.slice()||[{x:0,y:0,w:W,h:96},{x:W-mini-14,y:100,w:mini+14,h:mini+6}]
  const maxHP=calc().hp
  c.save()
  c.font='600 12px system-ui'
  c.textAlign='center'
  c.textBaseline='middle'
  function bar(u){
    const distance=D(u.x-hero.x,u.y-hero.y)
    if(u.dead||crossing.mode==='snow'&&!world.halls&&!u.wind&&u!==goal&&distance>165)return
    const x=X(u.x),y=Y(u.y-(u.raiser||u.kind==='troll'?78:u.kind==='bear'?83:u.i?94:u.crowned?76:53))
    if(x<0||x>W||y<0||y>H)return
    const active=u===focus||(!focus&&u===goal)
    const title=active||u.raiser||u.thief||u.crowned||u.i||u.leader?u.name+' · '+Math.ceil(u.hp):''
    const level=title&&u.lv?String(u.lv):''
    const badge=level?26:0
    const w=title?Math.min(W-10,Math.max(84,Math.ceil(c.measureText(title).width)+16)+badge):36
    const b=combatSlot(used,x,y,w,title?28:7,W,H)
    if(!b)return
    const mid=b.x+w/2
    if(y-b.y-b.h>5||Math.abs(x-mid)>5){
      c.strokeStyle='#182630bb';c.lineWidth=1.5
      c.beginPath();c.moveTo(mid,b.y+b.h);c.lineTo(x,y);c.stroke()
    }
    c.fillStyle='#10212bee'
    c.beginPath();c.roundRect(b.x,b.y,w,b.h,3);c.fill()
    if(title){
      if(level){
        const l=b.x+3,t=b.y+2
        c.beginPath();c.moveTo(l,t);c.lineTo(l+22,t);c.lineTo(l+21,t+15)
        c.lineTo(l+11,t+20);c.lineTo(l+1,t+15);c.closePath()
        c.fillStyle=u.lv>s.lv+2?'#942f29':active?'#76502d':'#344959';c.fill()
        c.strokeStyle=active?'#e6ba76':'#ab9571';c.lineWidth=1;c.stroke()
        c.fillStyle='#fff2cd';c.fillText(level,l+11,t+9,19)
      }
      c.fillStyle=active?'#ffdb93':'#f4f7fa'
      c.fillText(title,mid+badge/2,b.y+11,w-badge-8)
    }
    c.fillStyle=active?'#ffb54a':'#ed705c'
    c.fillRect(b.x+2,b.y+b.h-5,Math.max(1,(w-4)*clamp(u.hp/u.max,0,1)),3)
  }
  if(focus)bar(focus)
  for(const u of mobs)if(u!==focus)bar(u)
  if(!hero.dead&&(focus||hero.hp<maxHP)){
    const b=combatSlot(used,X(hero.x),Y(hero.y+15)+8,54,7,W,H)
    if(b){
      c.fillStyle='#10212b';c.fillRect(b.x,b.y,54,7)
      c.fillStyle='#5ddda8';c.fillRect(b.x+2,b.y+2,50*hero.hp/maxHP,3)
    }
  }
  c.font='bold 15px system-ui'
  for(let i=fx.length-1;i>=0;i--){
    const f=fx[i]
    const b=combatSlot(used,X(f.x),Y(f.y)-(.8-f.t)*52,c.measureText(f.txt).width+6,19,W,H)
    if(!b)continue
    c.globalAlpha=Math.min(1,f.t*5)
    c.lineWidth=3;c.strokeStyle='#12232c';c.fillStyle=f.col
    c.strokeText(f.txt,b.x+b.w/2,b.y+10)
    c.fillText(f.txt,b.x+b.w/2,b.y+10)
  }
  if(crossing.queue)drawGroundDrops(used,X,Y,!!focus||!!hero.wind||!!joy?.drag)
  c.restore()
}

// UX-00B. Keep the bars in CSS pixels at either camera zoom.
function compactVitals(state,hp,max,xpGoal,rage=0){
  const percent=(n,total)=>Math.max(0,Math.min(100,100*n/total))
  const life=percent(hp,max)
  return `<div class="portrait" style="--life:${life}%;--rage:${rage}%;--tone:${life<=25?'#ff6653':'#da413c'}">
    ${state.points?'<span class="pointBadge">+'+state.points+'</span>':''}
    <div class="face" role="img" aria-label="Варвар"></div>
    <div class="level" aria-label="Рівень ${state.lv}">${state.lv}</div>
    </div>
    <div class="vitals">
      <div class="vrow"><strong aria-label="Здоров’я">♥ ${Math.ceil(hp)} / ${max}</strong>
        <span class="money" aria-label="Золото ${state.gold}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <defs><linearGradient id="mint" x2=".65" y2="1"><stop stop-color="#fff3ae"/><stop offset=".46" stop-color="#ffc455"/><stop offset="1" stop-color="#be731e"/></linearGradient></defs>
        <circle cx="12" cy="13" r="10.5" fill="#79421d"/><circle cx="12" cy="11" r="10" fill="url(#mint)" stroke="#ffd47d"/>
        <circle cx="12" cy="11" r="7.4" fill="none" stroke="#a75b16"/>
        <path fill="#87430f" d="m13 4-6 8h4l-1 6 7-9h-5z"/></svg>${state.gold}</span>
      </div>
      <div class="experience" style="--earned:${percent(state.xp,xpGoal)}%"></div>
      <div class="progress">${state.xp} / ${xpGoal} XP</div>
    </div>`
}

function installCompactHud(bar){
  const root=document.documentElement
  const toggle=document.createElement('button')
  toggle.style.cssText='padding:5px 6px;font-size:12px'
  function apply(){
    root.classList.toggle('compact',crossing.compact)
    if(crossing.queue)$('heroButton').hidden=!crossing.compact
    toggle.textContent=crossing.compact?'HUD до':'HUD після'
    toggle.setAttribute('aria-pressed',String(crossing.compact))
    for(const a of bar.querySelectorAll('a')){
      const url=new URL(a.href)
      if(url.searchParams.has('art')&&url.searchParams.get('ux')!=='old'){
        url.searchParams.set('ux',crossing.compact?'hud':'combat')
        a.href=url.href
      }
    }
    crossing.sample?.(null)
  }
  toggle.onclick=()=>{
    crossing.compact=!crossing.compact
    apply()
    const url=new URL(location.href)
    url.searchParams.set('ux',crossing.compact?'hud':'combat')
    history.replaceState(null,'',url)
    toggle.blur()
  }
  bar.append(toggle)
  apply()
  // Reserve actual bounds including safe-area insets, only on layout changes.
  const measure=()=>{
    crossing.reserved=['hud','mini','setBadge','drops','gearButton','mapZoom','dropNotice','techniques','hint'].filter(id=>!$(id).hidden).map(id=>{
      const r=$(id).getBoundingClientRect()
      return {x:r.left,y:r.top,w:r.width,h:r.height}
    })
  }
  crossing.measureHud=measure
  if(typeof ResizeObserver!=='undefined'){
    const observer=new ResizeObserver(measure)
    for(const id of ['hud','mini','setBadge','drops','dropNotice','techniques','hint','gearButton','mapZoom'])observer.observe($(id))
  }
  window.addEventListener('resize',measure)
  measure()
}

// Drop coordinates are display-only. The queue remains the sole inventory source.
const groundDrops=new Map(),dropTargets=[]
function markDrop(o,at){
 groundDrops.set(o,{x:at.x,y:at.y,place:world.id,start:time,name:title(o)+' +'+o.n})
}
function groundHit(x,y){
 return dropTargets.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)?.item
}
// Local coordinates around the resting point. No image loading in the frame loop.
const lootShapes=[
 [-8,7,2,-5,-2,-8,1,-9,8,-5,5,2,1,-2,-6,9],
 [-8,-6,-3,-9,0,-5,3,-9,8,-6,5,0,6,7,0,9,-6,7,-5,0],
 [-8,-6,0,-9,8,-6,7,3,0,9,-7,3],
 [-6,-8,3,-8,2,1,8,4,8,8,-6,8,-5,1],
 [-6,-9,-3,-9,0,-3,3,-9,6,-9,3,-2,6,3,4,8,-4,8,-6,3,-3,-2],
 [-8,6,-8,-3,-5,-7,0,-9,5,-7,8,-3,8,6,3,9,3,0,-3,0,-3,9]
]
const lootSword=[-8,7,-4,2,-7,-1,-5,-3,-2,0,5,-8,9,-9,8,-5,0,2,3,5,1,7,-2,4,-6,9]
function drawLootSymbol(item,x,y,color){
 const shape=item.j===0&&item.weapon==='sword'?lootSword:lootShapes[item.j]
 if(!shape)return
 c.save();c.translate(x,y);c.lineJoin='round';c.lineWidth=1.8;c.strokeStyle='#101722'
 c.beginPath();c.moveTo(shape[0],shape[1])
 for(let i=2;i<shape.length;i+=2)c.lineTo(shape[i],shape[i+1])
 c.closePath();c.fillStyle=color;c.fill();c.stroke();c.restore()
}
// Use one line when the full caption would obscure a nearby actor or HUD.
function dropSlot(used,x,y,w,h,gap){
 const above=combatSlot(used,x,y-gap,w,h,W,H)
 if(above){
   if(y-above.y<=115)return above
   used.pop()
 }
 const box={x:clamp(x-w/2,4,W-w-4),y:y+10,w,h}
 if(box.y+h>=H||used.some(a=>box.x<a.x+a.w+3&&box.x+w+3>a.x&&box.y<a.y+a.h+3&&box.y+h+3>a.y))return
 used.push(box)
 return box
}
function drawGroundDrops(used,X,Y,busy){
 dropTargets.length=0
 if(!groundDrops.size||hero.dead)return
 const visible=[]
 for(const [item,p] of groundDrops){
   if(p.place!==world.id)continue
   const x=X(p.x),y=Y(p.y)
   if(x<8||x>W-8||y<22||y>H-8)continue
   const distance=D(hero.x-p.x,hero.y-p.y)
   if(crossing.mode==='snow'&&!world.halls&&distance>165)continue
   visible.push({item,p,x,y,distance})
 }
 if(!visible.length)return
 visible.sort((a,b)=>b.item.q-a.item.q||a.distance-b.distance)
 for(const u of [hero,...mobs,...people]){
   if(u.dead)continue
   const w=(u.raiser||u.kind==='troll'||u.kind==='bear'?82:56)*Z
   used.push({x:X(u.x)-w/2,y:Y(u.y)-w,w,h:w*1.3})
 }
 if(joy?.drag)used.push({x:joy.x-56,y:joy.y-56,w:112,h:112})
 c.save()
 c.globalAlpha=1;c.font='600 13px Georgia,serif';c.textAlign='center';c.textBaseline='middle'
 for(const {item,p,x,y} of visible.slice(0,12)){
   const color=colors[item.q],age=time-p.start,rare=item.q>=2
   const bounce=stillAir?0:Math.sin(Math.PI*clamp(age/.45,0,1))*12
   const lift=rare&&!stillAir?1-clamp(age/1.35,0,1):0
   const top=y-20-bounce-lift*35
   if(!used.some(b=>x+11>b.x&&x-11<b.x+b.w&&y+5>b.y&&top<b.y+b.h)){
     used.push({x:x-11,y:top,w:22,h:y+5-top})
     c.fillStyle='#131824aa';c.beginPath();c.ellipse(x,y,9,3,0,0,7);c.fill()
     if(lift){
       const ray=c.createLinearGradient(x,top,x,y)
       ray.addColorStop(0,color+'00');ray.addColorStop(1,color+'aa')
       c.fillStyle=ray;c.fillRect(x-3,top,6,y-top)
     }
     drawLootSymbol(item,x,y-9-bounce,color)
   }
   if(busy||dropTargets.length>=3)continue
   const detail=slots[item.j]+' · Рівень '+gearLevel(item)
   const nameWidth=Math.ceil(c.measureText(p.name).width)
   const fullWidth=Math.min(216,W-12,Math.max(nameWidth,Math.ceil(c.measureText(detail).width))+26)
   const b=dropSlot(used,x,y,fullWidth,44,24)||dropSlot(used,x,y,Math.min(204,W-12,nameWidth+32),34,22)
   if(!b)continue
   const w=b.w
   const mid=b.x+w/2
   c.beginPath();c.roundRect(b.x,b.y,w,b.h,5);c.fillStyle='#101923ed';c.fill()
   c.fillStyle=color;c.fillRect(b.x+3,b.y+6,2,b.h-12)
   c.fillText(p.name,mid+1,b.y+(b.h===44?14:b.h/2),w-17)
   if(b.h===44){c.save();c.font='11px system-ui';c.fillStyle='#e1d9c7'
   c.fillText(detail,mid+1,b.y+30,w-17);c.restore()}
   dropTargets.push({...b,item})
 }
 c.restore()
}
