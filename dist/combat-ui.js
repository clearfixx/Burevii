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
  const used=[{x:0,y:0,w:W,h:96},{x:W-mini-14,y:100,w:mini+14,h:mini+6}]
  const maxHP=calc().hp
  c.save()
  c.font='600 12px system-ui'
  c.textAlign='center'
  c.textBaseline='middle'
  function bar(u){
    const distance=D(u.x-hero.x,u.y-hero.y)
    if(u.dead||crossing.mode==='snow'&&!u.wind&&u!==goal&&distance>165)return
    const x=X(u.x),y=Y(u.y-(u.i?94:53))
    const active=u===focus||(!focus&&u===goal)
    const title=active||u.i||u.leader?u.name+' · '+Math.ceil(u.hp):''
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
