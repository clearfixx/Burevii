// ART-02. Local +Z is forward. The feet and pelvis share a root so a
// planted foot can counter the pelvis sway independently of the spine.
function makeBarbarian(T, body, group, mesh, box, pipe, kit) {
  const skin=0xbd7049, light=0xd59266, shadow=0x914932, leather=0x563728
  const fur=0x38282a, bronze=0xc29555, wool=0x394052, steel=0x586978
  body.scale.x=1.13
  const chest=group(body,0,32,0), head=group(chest,0,23,0)
  const legs=[], arms=[]
  const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.95})
  // Each row defines height, transverse radius, depth, centre and pigment.
  function shape(parent,x,y,z,rows,n=9){
    const pos=[],rgb=[],index=[]
    rows.forEach(([height,w,d,offset,color],i)=>{
      const c=new T.Color(color)
      for(let j=0;j<n;j++){
        const angle=j*2*Math.PI/n
        pos.push(w*Math.sin(angle),height,offset+d*Math.cos(angle))
        const k=.94+.06*Math.cos(angle-.75)
        rgb.push(c.r*k,c.g*k,c.b*k)
        if(i){
          const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n
          index.push(a,b,a+n,b,b+n,a+n)
        }
      }
    })
    const top=(rows.length-1)*n
    for(let j=1;j<n-1;j++)index.push(0,j+1,j,top,top+j,top+j+1)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setIndex(index);geo.computeVertexNormals()
    const obj=new T.Mesh(geo,matte)
    parent.add(obj);obj.position.set(x,y,z)
    return obj
  }
  shape(body,0,0,0,[[24,8,6,0,wool],[29,10,7,0,wool],[34,8,6,0,leather]])
  shape(body,0,0,0,[[28.5,10.2,7.5,0,fur],[29.3,10.7,7.9,0,0x976040],[31.7,10.5,7.9,0,leather],[32.6,10.3,7.7,0,0x945939],[33,10,7.5,0,fur]])
  mesh(body,box,bronze,0,31,8,5,3.3,1.3)
  mesh(body,box,fur,0,31,8.7,2.8,1.55,.35)
  shape(chest,0,0,0,[[-2,8,6,0,shadow],[5,8.4,6.4,0,skin],[12,12.4,8,0,skin],
    [17,14.4,8.3,.3,light],[20,11.6,6.4,0,skin],[23,4.2,4.4,-.4,shadow]],12)
  shape(head,0,0,0,[[-4,4,4,0,shadow],[2,3.7,4,0,skin],[4,5.3,5,1,light],
    [9,5.6,5.5,1,skin],[12,4,4,0,skin]])
  shape(head,0,0,0,[[6,5.9,5,-1,fur],[10,6.3,6.7,0,0x693727],[13,4.5,5,-1,0x86462c],[14,2,2,-1,0x75402a]])
  shape(head,0,0,0,[[-1,2.5,2.2,4.5,fur],[2,4.7,3.2,4,0x623221],[5,5,2.8,3.6,fur]])
  shape(head,0,0,0,[[8,6.3,6.5,.1,0x842b25],[9.7,6.4,6.6,.1,0xb7452c]])
  shape(head,0,0,-6,[[-4,2.4,2,-2,fur],[5,4,3,-1,0x64331e],[10,3,2,0,fur]])
  mesh(head,box,skin,0,5.6,6.3,1.8,2.8,2)
  for(const side of [-1,1]){
    mesh(head,box,fur,side*2.4,7,5.8,3.2,.85,1).rotation.z=side*.13
    shape(chest,side*6.1,0,5,[[12,4,2,0,shadow],[14,6,4,0,skin],[18,6.5,3.6,0,light],[20,3,1,0,skin]])
    const arm=group(chest,side*13,17,0), elbow=group(arm,0,-11,0),hand=group(elbow,0,-11,0)
    shape(arm,0,0,0,[[-12,3,3,0,shadow],[-7,4.4,4.7,.3,skin],[-4,4.2,4,0,skin],
      [0,5.7,5.8,0,light],[4,3,3,0,skin],[4.5,1,1,0,skin]])
    shape(elbow,0,0,0,[[-10,3,3,0,fur],[-9,3.4,3.5,0,bronze],[-8,3.6,3.6,0,leather],
      [-6.8,3.95,4,0,0x895239],[-6.1,4,4,0,fur],[-4,4.2,4.2,0,0x70412d],[-3.6,4.2,4.2,0,bronze],[-3,4,4,0,shadow],[1,3,3,0,skin]])
    shape(hand,0,0,0,[[-3,2,2.7,.6,shadow],[0,3,3.7,0,skin],[2,2.6,3,0,light]])
    arms.push({arm,elbow,hand})
    const thigh=group(body,side*5.2,31,0), shin=group(thigh,0,-15,0), foot=group(shin,0,-15,0)
    shape(thigh,0,0,0,[[-16,3.6,4,0,fur],[-10,4.4,5,0,wool],[-4,5.3,6,0,wool],[1,4,5,0,wool]])
    shape(shin,0,0,0,[[-15,3.3,3.6,0,fur],[-11,3.6,4,0,leather],[-8,3.95,4.4,-.3,0x74452f],[-6.6,4,4.5,-.4,fur],[-6,4.3,4.7,-.5,0x875338],
      [-5,4.8,5.2,0,0xa88c6d],[-3.5,4.7,5,0,0xd0b393],[-3,4.5,4.9,0,fur],[1,3.4,4,0,wool]])
    shape(foot,0,0,0,[[-4,4,6.7,2.6,fur],[-2.8,4.2,6.8,2.6,leather],[0,3.7,6,2,leather],[2,3.5,3.8,0,fur]])
    foot.name=side<0?'boot-L':'boot-R'
    legs.push({thigh,shin,foot,side})
  }
  const axe=group(arms[1].hand), blade=group(axe,0,13,24)
  blade.name='edge'
  axe.rotation.z=Math.PI-.83
  const sword=group(axe),axeHead=group(axe)
  sword.name='training-sword'
  mesh(sword,pipe,leather,0,0,0,1.65,18,1.65).rotation.x=Math.PI/2
  mesh(sword,box,bronze,0,0,8,3,16,3)
  mesh(sword,box,0xb8ccd1,0,0,26,2,5,34)
  mesh(sword,box,steel,1,0,26,.6,1,33)
  mesh(sword,box,bronze,0,0,-10,4,4,4)
  sword.visible=false
  mesh(axeHead,pipe,leather,0,0,8,1.55,44,1.55).rotation.x=Math.PI/2
  mesh(axeHead,box,steel,0,0,26,5,10,9)
  shape(axeHead,0,0,26,[[1,3,4,0,steel],[7,2.4,7,-1,steel],[11,1.4,10,-2,0xa4b7bc],[13,.45,10,-2,0xe0ece8]],8)
  kit.push([0,mesh(axeHead,box,bronze,0,4,26,6,2,9)])
  const downAxis=new T.Vector3(0,-1,0), along=new T.Vector3(), pole=new T.Vector3()
  const upper=new T.Vector3(),lower=new T.Vector3(),inverse=new T.Quaternion()
  function plant({thigh,shin,foot,side},x,y,z,fall){
    along.set(x,y,z).sub(thigh.position)
    const half=Math.min(14.999,along.length()/2)
    along.normalize()
    pole.set(side*.16,0,1)
    pole.addScaledVector(along,-pole.dot(along)).normalize()
    const bend=Math.sqrt(225-half*half)
    upper.copy(along).multiplyScalar(half).addScaledVector(pole,bend).normalize()
    lower.copy(along).multiplyScalar(half).addScaledVector(pole,-bend).normalize()
    thigh.quaternion.setFromUnitVectors(downAxis,upper)
    shin.quaternion.setFromUnitVectors(downAxis,lower).premultiply(inverse.copy(thigh.quaternion).invert())
    foot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
    foot.rotateY(side*(.1+.32*fall))
  }
  return {chest,blade,pose(p){
    sword.visible=weaponType(s.eq)==='sword'
    axeHead.visible=!sword.visible
    if(sword.visible)blade.position.set(0,0,43)
    else blade.position.set(0,13,24)
    const {phase,gait,forward,lateral,walk,shift,dip,down,breath,back,strike,follow,
      armBack,reach,crouch,recoil}=p
    const sway=shift*.65, bob=-1.6*gait*Math.sin(phase)**2
    body.position.set(sway,bob-dip+7*down,-6*down)
    chest.position.set(0,32+.32*breath,4.2*strike-back-1.2*recoil)
    head.rotation.set(-.32*chest.rotation.x,-.55*chest.rotation.y,-.45*chest.rotation.z)
    for(const leg of legs){
      const t=((phase+(leg.side<0?Math.PI:0))/(2*Math.PI)+.25)%1
      // Constant velocity relative to the pelvis throughout stance.
      const swing=Math.max(0,2*t-1)
      const stride=11*gait*(t<.5?1-4*t:-Math.cos(Math.PI*swing))
      const lift=5.5*gait*Math.sin(Math.PI*swing)**2
      const spread=leg.side*(7+3*down)
      plant(leg,spread-sway+stride*lateral/body.scale.x,4+lift-bob+dip,forward*stride-leg.side*2,down)
    }
    for(const [i,{arm,elbow,hand}] of arms.entries()){
      const right=i===1, side=right?1:-1
      arm.rotation.set(.12-side*.5*walk-(right?1.39*armBack+.79*reach-.34*follow:.69*back-.39*strike)-.35*down,
        right?-.16*reach-.2*follow:.06,side*(.22+.44*down)+(right?.54*armBack-.26*reach:-.25*strike))
      elbow.rotation.x=-.51-.15*gait-(right?.48*armBack-.3*reach:.35*back+.25*recoil)
      hand.rotation.x=.19+(right?.25*armBack+.11*reach+.29*follow:0)
      if(right){
        hand.rotation.y=.7*reach
        axe.rotation.z=Math.PI-.83+.3*reach
      }
    }
  }}
}
