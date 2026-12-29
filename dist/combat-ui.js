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
    const active=u===focus||(!focus&&u===goal)
    const title=active||u.raiser||u.thief||u.crowned||u.i||u.leader?u.name+' · '+Math.ceil(u.hp):''
    const w=title?Math.max(76,Math.ceil(c.measureText(title).width)+16):36
    const b=combatSlot(used,x,y,w,title?24:6,W,H)
    if(!b)return
    const mid=b.x+w/2
    if(y-b.y-b.h>5||Math.abs(x-mid)>5){
      c.strokeStyle='#182630bb';c.lineWidth=1.5
      c.beginPath();c.moveTo(mid,b.y+b.h);c.lineTo(x,y);c.stroke()
    }
    c.fillStyle='#10212bee'
    c.beginPath();c.roundRect(b.x,b.y,w,b.h,3);c.fill()
    if(title){
      c.fillStyle=active?'#ffdb93':'#f4f7fa'
      c.fillText(title,mid,b.y+10)
    }
    c.fillStyle=active?'#ffb54a':'#ed705c'
    c.fillRect(b.x+2,b.y+b.h-4,Math.max(1,(w-4)*u.hp/u.max),2.5)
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
    crossing.reserved=['hud','mini','drops','gearButton','mapZoom','dropNotice','techniques','hint'].filter(id=>!$(id).hidden).map(id=>{
      const r=$(id).getBoundingClientRect()
      return {x:r.left,y:r.top,w:r.width,h:r.height}
    })
  }
  crossing.measureHud=measure
  if(typeof ResizeObserver!=='undefined'){
    const observer=new ResizeObserver(measure)
    for(const id of ['hud','mini','drops','dropNotice','techniques','hint','gearButton','mapZoom'])observer.observe($(id))
  }
  window.addEventListener('resize',measure)
  measure()
}
