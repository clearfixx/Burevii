// WORLD-01B. Keep one CPU copy per face. Three uploads only resident sectors.
// The orthographic camera projects a vertex to (x, .8*z - .6*y).
function partitionLand(xyz,rgb,sun,bend){
  const bins=new Map(),size=320
  const sx=sun[0]/sun[1],sz=sun[2]/sun[1]
  function key(i){
    const x=xyz[i],z=xyz[i+2]
    // Broad foundation triangles must not pin an entire forest to the scene.
    if(Math.abs(x-xyz[i+3])>size||Math.abs(x-xyz[i+6])>size||
       Math.abs(z-xyz[i+5])>size||Math.abs(z-xyz[i+8])>size)return 'base'
    return Math.floor(x/size)+','+Math.floor(.8*z/size)
  }
  for(let i=0;i<xyz.length;i+=9){
    const id=key(i)
    if(!bins.has(id))bins.set(id,{id,length:0,left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity})
    const b=bins.get(id)
    b.length+=9
    // Linear RGB. Keep HDR pigments in float, never clamp them.
    for(let j=i;j<i+9;j++)if(rgb[j]<0||rgb[j]>1)b.hdr=true
  }
  for(const b of bins.values()){
    b.position=new Float32Array(b.length)
    b.color=b.hdr?new Float32Array(b.length):new Uint16Array(b.length)
    if(bend)b.bend=new Uint8Array(b.length/3)
    b.offset=0
  }
  for(let i=0;i<xyz.length;i+=9){
    const b=bins.get(key(i))
    if(bend)for(let k=0;k<3;k++)b.bend[b.offset/3+k]=bend[i/3+k]
    for(let j=i;j<i+9;j++){
      b.position[b.offset]=xyz[j]
      b.color[b.offset++]=b.hdr?rgb[j]:Math.round(rgb[j]*65535)
    }
    for(let j=i;j<i+9;j+=3){
      const x=xyz[j],y=xyz[j+1],z=xyz[j+2]
      const shadowX=x-sx*y,shadowY=.8*(z-sz*y)
      b.left=Math.min(b.left,x,shadowX)
      b.right=Math.max(b.right,x,shadowX)
      b.top=Math.min(b.top,.8*z-.6*y,shadowY)
      b.bottom=Math.max(b.bottom,.8*z-.6*y,shadowY)
    }
  }
  return [...bins.values()]
}

function streamLand(T,scene,renderer,bins,wind){
  const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true})
  if(wind)bindForestWind(material,wind)
  const stats={total:bins.length,active:0,triangles:0,loads:0,releases:0}
  let retained=0,unpacked=0,recipes=0
  for(const b of bins){
    if(b.items){recipes+=b.items.length;continue}
    b.bytes=b.position.byteLength+b.color.byteLength+(b.bend?.byteLength||0)
    retained+=b.bytes
    unpacked+=b.length*8+(b.bend?.byteLength||0)
  }
  Object.assign(stats,{recipes,retained,unpacked,residentBytes:0,scans:0})
  let lastX,lastY,lastW,lastH,slack=0
  function update(x,y,width,height){
    // Max distance the viewport may move before any load or release is possible.
    if(width===lastW&&height===lastH){
      const moved=Math.max(Math.abs(x-lastX),Math.abs(y-lastY))
      if(!moved||moved<slack)return
    }
    lastX=x;lastY=y;lastW=width;lastH=height
    stats.scans++
    slack=Infinity
    const l=x-width/2,r=x+width/2,t=y-height*.53,d=y+height*.47
    let refreshTips=false
    for(const b of bins){
      // Hysteresis prevents repeated GPU uploads on small reversals.
      const margin=b.mesh?176:80
      const gap=Math.max(l-b.right,b.left-r,t-b.bottom,b.top-d)
      const needed=gap<=margin
      slack=Math.min(slack,needed?176-gap:gap-80)
      if(needed===Boolean(b.mesh))continue
      if(needed){
        if(b.items){
          growForest(T,b,wind)
          b.bytes=b.position.byteLength+b.color.byteLength+(b.bend?.byteLength||0)
          stats.retained+=b.bytes
          stats.unpacked+=b.length*8+(b.bend?.byteLength||0)
          refreshTips=true
        }
        const geo=new T.BufferGeometry()
        geo.setAttribute('position',new T.BufferAttribute(b.position,3))
        geo.setAttribute('color',new T.BufferAttribute(b.color,3,!b.hdr))
        if(b.bend)geo.setAttribute('treeBend',new T.BufferAttribute(b.bend,1,true))
        geo.computeVertexNormals()
        if(!b.sphere){
          geo.computeBoundingSphere()
          if(b.bend)geo.boundingSphere.radius+=10
          b.sphere=geo.boundingSphere
        }else geo.boundingSphere=b.sphere
        stats.residentBytes+=b.bytes+geo.attributes.normal.array.byteLength
        b.mesh=new T.Mesh(geo,material)
        b.mesh.name='land:'+b.id
        b.mesh.castShadow=b.mesh.receiveShadow=true
        scene.add(b.mesh)
        stats.active++;stats.loads++;stats.triangles+=b.length/9
        renderer.shadowMap.needsUpdate=true
      }else{
        scene.remove(b.mesh)
        stats.residentBytes-=b.bytes+b.mesh.geometry.attributes.normal.array.byteLength
        b.mesh.geometry.dispose()
        b.mesh=null
        if(b.items){
          stats.retained-=b.bytes
          stats.unpacked-=b.length*8+(b.bend?.byteLength||0)
          b.position=b.color=b.bend=b.tips=null
          refreshTips=true
        }
        stats.active--;stats.releases++;stats.triangles-=b.length/9
      }
    }
    if(refreshTips&&wind){
      wind.tips.length=0
      for(const b of bins)if(b.tips)wind.tips.push(...b.tips)
    }
  }
  return {update,stats}
}
