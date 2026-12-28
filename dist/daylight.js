// ART-04A. Orthographic camera is 1000 units from the player's ground plane.
// Keep the first 130 map units of the northern approach clear.
const noon = Object.freeze({
  sun:0xffdda6, sky:0xd2e4ff, bounce:0x9184ae, air:0xc2d6e4,
  near:1098, far:1630, towardSun:[-870,930,510]
})

function daylightGround(wash,fire){
  // Fixed in map space: the pools of light must not follow the camera.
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
  const [x,y,z]=noon.towardSun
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
  c.globalAlpha=.32
  c.drawImage(mask,0,0,canvas.width,canvas.height)
  c.restore()
  mask.width=mask.height=1
}

// Approximate depth falloff on the cached background only. Dynamic actors,
// nameplates and combat effects retain their full foreground contrast.
function canvasAir(ctx,x,y,w,h){
  const reach=h*.53
  const start=(noon.near-1000)/.75
  if(reach<=start)return
  const tint=ctx.createLinearGradient(0,y-start,0,y-reach)
  for(let i=0;i<=8;i++){
    const depth=1000+.75*(start+(reach-start)*i/8)
    const u=Math.min(1,Math.max(0,(depth-noon.near)/(noon.far-noon.near)))
    tint.addColorStop(i/8,'rgba(194,214,228,'+(u*u*(3-2*u))+')')
  }
  ctx.save();ctx.fillStyle=tint
  ctx.fillRect(x-w/2,y-reach,w,reach-start);ctx.restore()
}
