// ART-04A. Orthographic camera is 1000 units from the player's ground plane.
// Keep the first 130 map units of the northern approach clear.
const daylight = Object.freeze({
  fill:1.48, direct:2.18, shadows:.32, fire:1,
  sun:0xffdfa9, sky:0xc7dfff, bounce:0x9184ae, air:0xc2d6e4,
  near:1098, far:1540, towardSun:[-870,930,510]
})

const atmosphere = Object.freeze(crossing?.tempest ? {
  sun:0xffb77c, sky:0x8fabe1, bounce:0x75628d, air:0x757eaa,
  near:1060, far:1260, towardSun:[-970,530,340],
  fill:1.12, direct:.94, shadows:.24, fire:1.85
} : crossing?.mode==='evening' ? {
  sun:0xffa15c, sky:0x99b5ef, bounce:0x836594, air:0x958aa8,
  near:1098, far:1460, towardSun:[-970,530,340],
  fill:1.04, direct:1.36, shadows:.44, fire:1.8
} : crossing?.mode==='snow' ? {
  sun:0xe0edff, sky:0xd1deef, bounce:0x9cabc2, air:0xc9d8e6,
  near:1060, far:1260, towardSun:[-720,1040,460],
  fill:1.84, direct:.77, shadows:.15, fire:1.15
} : daylight)

function daylightGround(wash,fire){
  if(typeof west!=='undefined'&&west?.homeLights){
    const dusk=crossing.tempest||crossing.mode==='evening'
    for(const [x,y] of west.homeLights){
      wash(x,y,54,36,'#ffac42',dusk?.77:.18,0)
      wash(x,y,25,18,'#ffd68e',dusk?.65:.14,0)
    }
    for(const [x,y,a] of tents)if(y<200)
      wash(x+Math.sin(a)*54,y+.8*Math.cos(a)*54,41,22,'#ffac51',dusk?.83:.32,-a)
    wash(-176,98,65,14,'#544354',.56,0)
  }
  wash(-142,303,73,54,"#f78a36",.68,0)
  const night=crossing.tempest||crossing.mode==='evening'
  wash(0,158,139,106,'#ed873a',night?.64:.34,0)
  wash(0,158,70,54,'#ffbc60',night?.84:.61,0)
  // Fixed in map space: the pools of light must not follow the camera.
  if(crossing.tempest||crossing.mode==='evening'){
    wash(-185,-690,370,112,'#f79759',.54,-.35)
    wash(176,-851,355,141,'#705182',.45,-.35)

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
    if(vertices[i+2]<(west?.valley?-5900:west?.north?-3400:-1560)||vertices[i+2]>-355)continue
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
    ctx.fillStyle=crossing.tempest||crossing.mode==='evening'?'#28205188':'#acbfd633'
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
function airGust(t){return .5+.32*Math.sin(1.7*t)+.18*Math.sin(3.1*t)}
function forestGust(t){
  const storm=crossing.mode==='snow'
  return storm?.25+.75*airGust(t):.06+.32*airGust(t*.48)
}
// The fronts run across the pass in map coordinates. The gradient repeats
// at zero opacity, so crossing a cell boundary never resets the pattern.
function passSky(ctx,t,dusk){
  const w=W/Z,h=H/Z,left=cx-w/2,top=cam-h*.53
  const low=globalThis.bureviiPrefs?.quality==='low'
  ctx.save()
  if(!low){
    const span=840,offset=t*8
    const first=Math.floor((left+.46*top-offset)/span)
    const end=left+w+.46*(top+h)
    const start=first*span+offset,tiles=Math.ceil((end-start)/span)
    const dx=tiles*span/(1+.46*.46)
    const shade=ctx.createLinearGradient(start,0,start+dx,.46*dx)
    for(let i=0;i<tiles;i++){
      shade.addColorStop(i/tiles,'#23386400')
      shade.addColorStop((i+.18)/tiles,'#23386400')
      shade.addColorStop((i+.35)/tiles,dusk?'#19225027':'#203c6322')
      shade.addColorStop((i+.43)/tiles,'#263c600f')
      shade.addColorStop((i+.57)/tiles,'#23386400')
      shade.addColorStop((i+.72)/tiles,dusk?'#ffa35c1e':'#ffeab517')
      shade.addColorStop((i+.93)/tiles,'#ffeab500')
    }
    shade.addColorStop(1,'#ffeab500')
    ctx.fillStyle=shade
    ctx.fillRect(left,top,w,h)
  }
  // Only the distant northern slopes take the last light.
  const depth=h*.53-112
  if(depth>0){
    const veil=ctx.createLinearGradient(0,top,0,top+depth)
    veil.addColorStop(0,dusk?'#f29a744a':'#a4c7ea46')
    veil.addColorStop(.52,dusk?'#ab92c327':'#bcd6e91c')
    veil.addColorStop(1,dusk?'#ab92c300':'#bcd6e900')
    ctx.fillStyle=veil
    ctx.fillRect(left,top,w,depth)
  }
  ctx.restore()
}
function drawAir(ctx,seconds){
  if(crossing.mode==='light'||crossing.mode==='evening')
    passSky(ctx,stillAir?0:seconds,crossing.mode==='evening')
  if(!stillAir&&typeof west!=="undefined"&&west?.valley&&globalThis.bureviiPrefs?.quality!=="low")driftSnow(ctx,seconds)
  if(crossing.pass&&crossing.hut)chimneyAir(ctx,stillAir?1.4:seconds)
  if(typeof west!=='undefined'&&west?.homeLights&&Math.abs(cx+129)<W/Z*.5+310&&Math.abs(cam)<H/Z*.55+350)
    campLanterns(ctx,stillAir?1.4:seconds)
  if(!stillAir&&crossing.snowTips)fallingPowder(ctx,seconds,crossing.snowTips)
  if(crossing.forgeTime!=null&&Math.abs(cx+142)<W/Z*.5+95&&Math.abs(cam-267)<H/Z*.55+95)forgeAir(ctx,crossing.forgeTime)
  const dusk=crossing.tempest||crossing.mode==='evening'
  if(!dusk&&crossing.mode!=='snow')return
  ctx.save()
  if(dusk){
    ctx.globalCompositeOperation='screen'
    for(const [x,y,r] of [[0,144,88],...((crossing.pass&&crossing.hut)?[-31,31].map(x=>[...cabinPoint(x,30,45),26]):[]),[-65,-602,76]]){
      const glow=ctx.createRadialGradient(x,y,1,x,y,r)
      glow.addColorStop(0,'#ffb44cb0')
      glow.addColorStop(.38,'#fa712247')
      glow.addColorStop(1,'#eb561500')
      ctx.fillStyle=glow
      ctx.fillRect(x-r,y-r,2*r,2*r)
    }
    ctx.globalCompositeOperation='source-over'
  }
  if(crossing.mode==='snow'){
    const storm=!!crossing.tempest
    const t=stillAir?0:seconds*(storm?1:.62)
    const gust=airGust(t)
    const wind=(storm?1:.58)*(156*t-50*Math.cos(1.7*t)-16*Math.cos(3.1*t))
    const w=W/Z,h=H/Z,left=cx-w/2,top=cam-h*.53
    // Keep melee range open even when the camera is zoomed in.
    const fog=ctx.createRadialGradient(cx,cam-16,62,cx,cam-16,storm?275:330)
    for(const [at,alpha] of [[0,0],[.22,.12],[.6,.44],[1,storm?.83:.68]])
      fog.addColorStop(at,(crossing.tempest?'rgba(91,105,148,':'rgba(200,218,231,')+alpha+')')
    ctx.fillStyle=fog
    ctx.fillRect(left,top,w,h)
    // Windblown sheets cut diagonally across the field.
    const offset=90*Math.sin(.93*t)+52*Math.cos(1.6*t)
    const bands=ctx.createLinearGradient(cx,cam+(offset-300)/Z,cx-160/Z,cam+(offset+300)/Z)
    for(const [at,a] of [[0,0],[.19,.29],[.34,0],[.57,.05],[.76,.34],[1,0]])
      bands.addColorStop(at,'rgba(237,248,255,'+a+')')
    ctx.globalAlpha=(storm?.45:.22)*(1+gust)
    ctx.fillStyle=bands
    ctx.fillRect(left,top,w,h)
    const width=W+40,height=H+40
    const low=globalThis.bureviiPrefs?.quality==='low'
    const count=Math.ceil(Math.min(720,W*H/800)*(low?.58:1)*(storm?1:.75))
    ctx.strokeStyle='#fff'
    ctx.lineCap='round'
    for(let layer=0;layer<3;layer++){
      const scale=.65+layer*.57
      const length=(1.6+layer*1.7)*(1+gust)/Z
      ctx.lineWidth=(1.25+layer*.75)/Z
      ctx.globalAlpha=(.59+layer*.14)*(storm?1:.85)
      ctx.beginPath()
      for(let i=0;i<Math.ceil(count*(1-layer*.28));i++){
        const phase=i*7.137+layer*43
        const wave=Math.sin(phase+t*2.4)
        const dx=width*Math.sin(phase*43.8)*531+wind*scale+17*wave-cx*Z
        const dy=height*Math.cos(phase*17.1)*323+t*(51+layer*32)+9*Math.cos(phase+t*3)-cam*Z
        const x=left+(((dx%width)+width)%width-20)/Z
        const y=top+(((dy%height)+height)%height-20)/Z
        ctx.moveTo(x,y)
        ctx.lineTo(x+length*(storm?1:.44),y+length*((storm?.73:1.05)-.45*gust+.19*wave))
      }
      ctx.stroke()
    }
  }
  ctx.restore()
}

// Project the coals and hammer contact into the same space as the weather pass.
function forgeAir(ctx,time){
 ctx.save()
 const glow=ctx.createRadialGradient(-142,289,1,-142,289,42)
 glow.addColorStop(0,'#ffb345ad')
 glow.addColorStop(.44,'#f45e143f')
 glow.addColorStop(1,'#e84e0800')
 ctx.fillStyle=glow
 ctx.fillRect(-184,247,84,84)
 if(!stillAir){
  ctx.fillStyle='#53494a'
  for(let i=0;i<7;i++){
   const f=(time*.44+i/7)%1
   ctx.globalAlpha=.19*(1-f)
   ctx.beginPath()
   ctx.arc(-142-f*22+Math.sin(time*2+i)*3,286-f*53,4+f*8,0,Math.PI*2)
   ctx.fill()
  }
  const phase=time%4.8,t=phase<1.2?phase:phase-1.2
  if(t<.36){
   ctx.globalAlpha=1-t/.36
   ctx.fillStyle='#ffce62'
   for(let i=0;i<9;i++){
    const x=-95+Math.cos(i*2.4)*t*83,y=236-(48+i*7)*t+225*t*t
    ctx.fillRect(x,y,1.7,2.8)
   }
  }
 }
 ctx.restore()
}

// A deterministic release time keeps each plume fixed to its branch across camera cuts.
function fallingPowder(ctx,t,tips){
 const storm=crossing.mode==='snow',period=storm?5:10
 const dx=W/Z*.5+95,dy=H/Z*.53+90
 ctx.save()
 ctx.fillStyle=crossing.tempest||crossing.mode==='evening'?'#bbcfe4':'#f3fdff'
 for(const [x,y,height,phase] of tips){
  if(Math.abs(x-cx)>dx||Math.abs(y-cam)>dy)continue
  const age=(t+phase)%period
  if(age>1.26)continue
  const gust=forestGust(t-age)
  if(gust<(storm?.54:.19))continue
  const fall=Math.min(1.26,Math.sqrt(height/52))
  if(age>=fall)continue
  const fade=Math.min(1,age*10)*(1-age/fall)
  for(let i=0;i<10;i++){
   const a=i*2.4+phase
   const px=x+age*(gust*54+Math.cos(a)*17)
   const py=y+age*(age*42+Math.sin(a)*11)
   ctx.globalAlpha=fade*(i<3?.17:.84)
   ctx.beginPath()
   ctx.arc(px,py,i<3?3+age*7:1+i%3*.45,0,Math.PI*2)
   ctx.fill()
  }
 }
 ctx.restore()
}

// Local coordinates of the occupied cabin, projected by the game camera.
function cabinPoint(x,h,z){
  const c=Math.cos(.18),s=Math.sin(.18)
  return [crossing.hut[0]+x*c+z*s,crossing.hut[1]+.8*(z*c-x*s)-.6*h]
}
function chimneyAir(ctx,t,source){
  const [x,y]=source||cabinPoint(-29,119,-13)
  if(Math.abs(x-cx)>W/(2*Z)+145||Math.abs(y-cam)>H*.55/Z+96)return
  const storm=crossing.mode==='snow',night=crossing.tempest||crossing.mode==='evening'
  const count=globalThis.bureviiPrefs?.quality==='low'?7:13
  ctx.save()
  for(let i=0;i<count;i++){
    const age=(t*.29+i/count)%1,wind=forestGust(t-age/.29)
    const px=x+age*age*(21+wind*88)+Math.sin(t*1.4-age*7)*age*7
    const py=y-age*(storm?54:85)+age*age*wind*19
    const radius=4+age*21
    const cloud=ctx.createRadialGradient(px,py,0,px,py,radius)
    cloud.addColorStop(0,night?'#cad0d6':'#596579')
    cloud.addColorStop(1,night?'#cad0d600':'#59657900')
    ctx.globalAlpha=(13/count)*.38*(1-age)**1.2*Math.min(1,age*22)
    ctx.fillStyle=cloud
    ctx.fillRect(px-radius,py-radius,radius*2,radius*2)
  }
  ctx.restore()
}

// The sash divides each pool of light into four panes on the packed snow.
function cabinYard(ctx,wash){
  const dusk=crossing.tempest||crossing.mode==='evening'
  ctx.save()
  const [x,y]=crossing.hut
  ctx.translate(x,y);ctx.scale(1,.8);ctx.rotate(-.18)
  if(dusk)for(const side of [-1,1]){
    ctx.save()
    ctx.translate(side*31,48)
    ctx.transform(1,0,side*.24,1,0,0)
    const pool=ctx.createLinearGradient(0,0,0,48)
    pool.addColorStop(0,'#ffc369e0');pool.addColorStop(.7,'#ffa84182');pool.addColorStop(1,'#ffa84100')
    ctx.fillStyle=pool
    for(const pane of [-1,1])for(const [a,b] of [[0,18],[21,48]]){
      ctx.beginPath()
      ctx.moveTo(pane,a);ctx.lineTo(pane*(9+a*.19),a)
      ctx.lineTo(pane*(9+b*.19),b);ctx.lineTo(pane,b);ctx.fill()
    }
    ctx.restore()
  }
  ctx.restore()
  for(const side of [-1,1]){
    const p=cabinPoint(side*35,0,63)
    wash(...p,31,23,'#ffa349',dusk?.67:.17,0)
  }
}

// Project local tent coordinates with the same rotation as the static camp.
function tentPoint(tent,x,h,z){
 const [tx,ty,a]=tent,c=Math.cos(a),s=Math.sin(a)
 return [tx+c*x+s*z,ty+.8*(c*z-s*x)-.6*(h+3)]
}
function campLanterns(ctx,t){
 const dusk=crossing.tempest||crossing.mode==='evening'
 ctx.save()
 ctx.globalCompositeOperation='screen'
 function light(x,y,r){
   if(Math.abs(cx-x)>W/Z*.5+r||Math.abs(cam-y)>H/Z*.55+r)return
   const halo=ctx.createRadialGradient(x,y,0,x,y,r)
   halo.addColorStop(0,'#ffd589')
   halo.addColorStop(.24,'#ff9b4266')
   halo.addColorStop(1,'#da541300')
   ctx.globalAlpha=(dusk?.78:.23)*(1+.06*Math.sin(t*4+x))
   ctx.fillStyle=halo
   ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 for(const [x,y] of west.homeLights)light(x,y-38.4,26)
 for(const tent of tents)if(tent[1]<200)light(...tentPoint(tent,0,22,41),24)
 ctx.restore()
 chimneyAir(ctx,t,tentPoint(tents[0],-16,90,-13))
}

// Anchored to exposed snowfields. Fade at both ends and keep the hero clear.
const driftFields=[[-1570,-2160],[-1630,-2420],[-1622,-2920],[-1540,-3250],[-1530,-3990]]
function driftSnow(ctx,t){
 const gust=forestGust(t)
 if(gust<.13)return
 for(const [x,y] of driftFields){
   if(Math.abs(x-cx)>W/Z/2+360||Math.abs(y-cam)>H/Z*.55+125)continue
   ctx.save()
   for(let i=0;i<7;i++){
     const age=(t*(crossing.mode==='snow'?.41:.24)+i*.381)%1
     const px=x+460*(age-.5),py=y+Math.sin(i*8)*104+age*35
     const clear=Math.min(1,Math.max(0,(Math.hypot(px-cx,py-cam)-48)/86))
     if(!clear)continue
     ctx.save()
     ctx.translate(px,py);ctx.rotate(.075);ctx.scale(66+age*52,4+age*8)
     const fog=ctx.createRadialGradient(0,0,0,0,0,1)
     fog.addColorStop(0,'#e9f6ff');fog.addColorStop(1,'#e9f6ff00')
     ctx.fillStyle=fog
     ctx.globalAlpha=clear*Math.sin(age*Math.PI)*Math.min(.4,(gust-.13)*1.4)
     ctx.fillRect(-1,-1,2,2)
     ctx.restore()
   }
   ctx.restore()
 }
}
