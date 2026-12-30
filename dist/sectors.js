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
    bins.get(id).length+=9
  }
  for(const b of bins.values()){
    b.position=new Float32Array(b.length)
    b.color=new Float32Array(b.length)
    if(bend)b.bend=new Uint8Array(b.length/3)
    b.offset=0
  }
  for(let i=0;i<xyz.length;i+=9){
    const b=bins.get(key(i))
    if(bend)for(let k=0;k<3;k++)b.bend[b.offset/3+k]=bend[i/3+k]
    for(let j=i;j<i+9;j++){
      b.position[b.offset]=xyz[j]
      b.color[b.offset++]=rgb[j]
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
  function update(x,y,width,height){
    const l=x-width/2,r=x+width/2,t=y-height*.53,d=y+height*.47
    for(const b of bins){
      // Hysteresis prevents repeated GPU uploads on small reversals.
      const margin=b.mesh?176:80
      const needed=b.right>=l-margin&&b.left<=r+margin&&b.bottom>=t-margin&&b.top<=d+margin
      if(needed===Boolean(b.mesh))continue
      if(needed){
        const geo=new T.BufferGeometry()
        geo.setAttribute('position',new T.BufferAttribute(b.position,3))
        geo.setAttribute('color',new T.BufferAttribute(b.color,3))
        if(b.bend)geo.setAttribute('treeBend',new T.BufferAttribute(b.bend,1,true))
        geo.computeVertexNormals()
        geo.computeBoundingSphere()
        if(b.bend)geo.boundingSphere.radius+=10
        b.mesh=new T.Mesh(geo,material)
        b.mesh.name='land:'+b.id
        b.mesh.castShadow=b.mesh.receiveShadow=true
        scene.add(b.mesh)
        stats.active++;stats.loads++;stats.triangles+=b.length/9
        renderer.shadowMap.needsUpdate=true
      }else{
        scene.remove(b.mesh)
        b.mesh.geometry.dispose()
        b.mesh=null
        stats.active--;stats.releases++;stats.triangles-=b.length/9
      }
    }
  }
  return {update,stats}
}
