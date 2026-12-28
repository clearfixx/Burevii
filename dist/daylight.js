// ART-04A. Orthographic camera is 1000 units from the player's ground plane.
// Keep the first 130 map units of the northern approach clear.
const daylight = Object.freeze({
  fill:1.48, direct:2.18, shadows:.32, fire:1,
  sun:0xffdda6, sky:0xd2e4ff, bounce:0x9184ae, air:0xc2d6e4,
  near:1098, far:1630, towardSun:[-870,930,510]
})

const atmosphere = Object.freeze(crossing?.mode==='evening' ? {
  sun:0xff9753, sky:0x9eaff4, bounce:0x836594, air:0x958aa8,
  near:1085, far:1530, towardSun:[-970,530,340],
  fill:1.04, direct:1.36, shadows:.44, fire:1.8
} : crossing?.mode==='snow' ? {
  sun:0xe0edff, sky:0xd1deef, bounce:0x9cabc2, air:0xc9d8e6,
  near:1070, far:1410, towardSun:[-720,1040,460],
  fill:1.84, direct:.77, shadows:.15, fire:1.15
} : daylight)

function daylightGround(wash,fire){
  // Fixed in map space: the pools of light must not follow the camera.
  if(crossing.mode==='evening'){
    wash(-185,-690,370,112,'#f79759',.54,-.35)
    wash(176,-851,355,141,'#705182',.45,-.35)
    for(const x of [-160,-100])wash(x,-612,38,23,'#ff9839',.89,0)
    wash(...fire,91,68,'#ff973e',.85)
    return
  }
  if(crossing.mode==='snow'){
    wash(164,-772,319,159,'#95abc5',.27,-.34)
    wash(...fire,62,47,'#ffbd64',.48)
    return
  }
  wash(-96,-603,296,123,'#ffdfad',.33,-.41)
  wash(209,-617,205,105,'#7384ac',.21,-.41)
  wash(-187,-942,238,112,'#ffebc5',.30,-.41)
  wash(174,-937,298,120,'#8596be',.28,-.41)
  wash(18,-842,260,49,'#f8ebcf',.26,-.41)
  for(const x of [-160,-100])wash(x,-612,27,13,'#ffb25b',.47,0)
  wash(...fire,65,48,'#ffbd64',.55)
}

// Canvas fallback only. Rasterise the same static silhouettes once on a
// temporary mask so overlapping triangles never compound the shadow opacity.
function bakeDayShadows(surface,vertices){
  const {canvas,width,height,left,top}=surface
  const mask=document.createElement('canvas')
  mask.width=mask.height=512
  const g=mask.getContext('2d')
  g.scale(mask.width/width,mask.height/height)
  g.translate(-left,-top)
  const [x,y,z]=atmosphere.towardSun
  const sx=x/y,sz=z/y
  g.fillStyle=g.strokeStyle='#344b80'
  g.lineWidth=1.45;g.lineJoin='round'
  for(let i=0;i<vertices.length;i+=9){
    if(Math.max(vertices[i+1],vertices[i+4],vertices[i+7])<7)continue
    if(vertices[i+2]<-1560||vertices[i+2]>-355)continue
    g.beginPath()
    for(let j=i;j<i+9;j+=3){
      const altitude=Math.max(0,vertices[j+1])
      g.lineTo(vertices[j]-sx*altitude,.8*(vertices[j+2]-sz*altitude))
    }
    g.closePath();g.fill();g.stroke()
  }
  const c=canvas.getContext('2d')
  c.save();c.setTransform(1,0,0,1,0,0)
  c.globalAlpha=atmosphere.shadows
  c.drawImage(mask,0,0,canvas.width,canvas.height)
  c.restore()
  mask.width=mask.height=1
}

// Approximate depth falloff on the cached background only. Dynamic actors,
// nameplates and combat effects retain their full foreground contrast.
function canvasAir(ctx,x,y,w,h){
  if(crossing.mode!=='light'){
    ctx.save()
    ctx.fillStyle=crossing.mode==='evening'?'#28205188':'#acbfd633'
    ctx.fillRect(x-w/2,y-h*.53,w,h)
    ctx.restore()
  }
  const rgb=atmosphere.air
  const reach=h*.53
  const start=(atmosphere.near-1000)/.75
  if(reach<=start)return
  const tint=ctx.createLinearGradient(0,y-start,0,y-reach)
  for(let i=0;i<=8;i++){
    const depth=1000+.75*(start+(reach-start)*i/8)
    const u=Math.min(1,Math.max(0,(depth-atmosphere.near)/(atmosphere.far-atmosphere.near)))
    tint.addColorStop(i/8,'rgba('+(rgb>>16)+','+((rgb>>8)&255)+','+(rgb&255)+','+(u*u*(3-2*u))+')')
  }
  ctx.save();ctx.fillStyle=tint
  ctx.fillRect(x-w/2,y-reach,w,reach-start);ctx.restore()
}

// Draw on the existing effects canvas, below targeting and health labels.
// Independent of the loot RNG and the paused combat clock.
const stillAir=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
function drawAir(ctx,seconds){
  const dusk=crossing.mode==='evening'
  if(!dusk&&crossing.mode!=='snow')return
  ctx.save()
  if(dusk){
    ctx.globalCompositeOperation='screen'
    for(const [x,y,r] of [[-160,-622,38],[-100,-622,38],[-65,-602,76]]){
      const glow=ctx.createRadialGradient(x,y,1,x,y,r)
      glow.addColorStop(0,'#ffb44cb0')
      glow.addColorStop(.38,'#fa712247')
      glow.addColorStop(1,'#eb561500')
      ctx.fillStyle=glow
      ctx.fillRect(x-r,y-r,2*r,2*r)
    }
  }else{
    const t=stillAir?0:seconds
    const width=W+24,height=H+24
    const count=Math.min(98,Math.ceil(W*H/6400))
    ctx.fillStyle='#fff'
    for(let layer=0;layer<3;layer++){
      const speed=24+layer*23, radius=(.78+layer*.52)/Z
      ctx.globalAlpha=.49+layer*.16
      ctx.beginPath()
      for(let i=0;i<count-layer*count*.23;i++){
        const phase=i*7.137+layer*43
        const drift=t*speed*.42+11*Math.sin(t*1.3+phase)
        const dx=width*Math.sin(phase*43.8)*531+drift-cx*Z
        const dy=height*Math.cos(phase*17.1)*323+t*speed-cam*Z
        const x=cx+(((dx%width)+width)%width-width/2)/Z
        const y=cam+(((dy%height)+height)%height-12-H*.53)/Z
        ctx.moveTo(x+radius,y)
        ctx.arc(x,y,radius,0,Math.PI*2)
      }
      ctx.fill()
    }
  }
  ctx.restore()
}
