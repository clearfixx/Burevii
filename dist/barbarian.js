// ART-02. Local +Z is forward. The feet and pelvis share a root so a
// planted foot can counter the pelvis sway independently of the spine.
function makeBarbarian(T, body, group, mesh, box, pipe, kit) {
  const skin=0xb97654, light=0xda9d73, shadow=0x884739, leather=0x563728
  const fur=0x38282a, bronze=0xc29555, wool=0x394052, steel=0x586978
  const hip=37,segment=17,waist=group(body,0,hip-31,0)
  body.scale.x=.97
  const chest=group(body,0,hip+1,0), head=group(chest,0,23,0)
  head.scale.set(.81,.81,.83)
  head.name='barbarian-head'
  const legs=[], arms=[]
  const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.95})
  // Each row defines height, transverse radius, depth, centre and pigment.
  function shape(parent,x,y,z,rows,n=9){
    const pos=[],rgb=[],index=[]
    rows.forEach(([height,w,d,offset,color,tuft=0],i)=>{
      const c=new T.Color(color)
      for(let j=0;j<n;j++){
        const angle=j*2*Math.PI/n
        // Broad pigment shifts in local coordinates stay fixed as joints rotate.
        const stroke=Math.sin(3*angle+.31*height+x)*.6+Math.cos(2*angle-.22*height+z)*.4
        const nap=tuft*(.55*Math.cos(j*Math.PI)+.45*stroke)
        pos.push((w+nap*.38)*Math.sin(angle),height+nap,offset+(d+nap*.38)*Math.cos(angle))
        const flesh=color===skin||color===light||color===shadow
        const k=.95+.06*Math.cos(angle-.75)+stroke*(flesh?.065:.14)+nap*.14
        rgb.push(c.r*k,c.g*k,c.b*(k-.045*stroke))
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
  shape(waist,0,0,0,[[26.5,8,6,0,wool],[29,10,7,0,wool],[34,8,6,0,leather]])
  shape(waist,0,0,0,[[28.5,10.2,7.5,0,fur],[29.3,10.7,7.9,0,0x976040],[31.7,10.5,7.9,0,leather],[32.6,10.3,7.7,0,0x945939],[33,10,7.5,0,fur]])
  mesh(waist,box,bronze,0,31,8,5,3.3,1.3)
  mesh(waist,box,fur,0,31,8.7,2.8,1.55,.35)
  const torso=[shape(chest,0,0,0,[[-2,8,6,0,shadow],[4,8.6,6.4,0,skin],[8,10.5,7,0,skin],[12,12.1,7.6,0,skin],
    [17,13.5,7.8,.3,light],[20,11.6,6.4,0,skin],[23,4.2,4.4,-.4,shadow]],16)]
  // The belt stays fixed. Only the loose ends move around their sewn top edge.
  const hide=shape(waist,0,30,-7.9,[
    [-16,2,.65,-3.3,0x50392d,1.6],[-13,5,1.1,-2.6,0x72503d,1.5],
    [-9,6.7,1.3,-2,0x99775c,1.3],[-5,7.8,1.45,-1.4,0x654934,.9],
    [-2,7.1,1.2,-.6,0x473328,.5],[0,6,.55,0,leather]],14)
  hide.name='belt-pelt'
  const strap=shape(waist,3.8,31,7.8,[
    [-13,.35,.38,2.1,bronze],[-11,1.55,.52,2,bronze],[-10,1.45,.52,2,leather],
    [-4,1.55,.6,1.4,0x805032],[-2,1.6,.63,.8,bronze],[0,1.65,.52,0,leather]],8)
  strap.name='belt-tail'
  const charm=shape(waist,-5.6,31,7.2,[
    [-10,.2,.25,2.5,0xe5d1a1],[-8,1.25,.9,2.1,0xcbb184],
    [-6,1.45,1.1,1.9,bronze],[-5,1.25,.98,1.7,fur],[-4.6,.48,.43,1.6,leather],
    [0,.46,.46,0,0x9a6940]],8)
  charm.name='belt-charm'
  function gesture(t,start,hold,end){
    if(t<=start||t>=end)return 0
    const ramp=Math.min(.8,(end-start-hold)/2)
    const u=Math.min(1,(t-start)/ramp,(end-t)/ramp)
    return u*u*(3-2*u)
  }
  const trail={x:0,v:0},tail={x:0,v:0},tooth={x:0,v:0},grip={x:0,v:0}
  let lastTurn
  function spring(s,target,rate,drag,dt){
    if(!dt){s.x=s.v=0;return 0}
    // Substep slow frames so that a hitch cannot fling a strap through the body.
    const steps=Math.ceil(dt*120),h=dt/steps
    for(let i=0;i<steps;i++){
      s.v+=((target-s.x)*rate*rate-drag*s.v)*h
      s.x+=s.v*h
    }
    return Math.max(-.48,Math.min(.48,s.x))
  }
  // Taper from the shoulder blades into the waist, leaving the spine recessed.
  for(const side of [-1,1]){
    torso.push(shape(chest,side*5,0,-4.8,[
      [5,1.8,1.2,.6,shadow],[10,4.8,2.6,0,skin],[15,6.4,3.6,.2,skin],
      [18,5.6,3.4,0,light],[20,4.6,2.4,0,skin],[23,1.5,1,1.2,skin]
    ],12))
  }
  shape(head,0,0,0,[[-4,4,4,0,shadow],[2,3.7,4,0,skin],[4,5.3,5,1,light],
    [8.8,5.6,5.4,.9,skin],[10.8,4.3,4,0,shadow]])
  const hair=group(head)
  shape(hair,0,0,0,[[6,5.9,5,-1,fur],[9.5,6.1,6.7,-.3,0x4b3026],[12,5.5,6,-1,0x754631],[13.5,3,4,-2.6,0x543326]])
  shape(head,0,0,0,[[-2,2,1.8,5.4,fur],[0,3.6,2.4,5,0x583322],[3,5,3.4,3.9,0x462a21],[5,5,2.8,3.6,fur]])
  // Swept strands follow the crown, with a darker band at the roots.
  for(const side of [-1,0,1]){
    shape(hair,side*2.45,0,0,[[8.9,1.6,5.6,.3,fur],[10.4,2,6.5,-.25,0x623822],
      [12.6,2,5.6,-1.7,side?0x71442c:0x895337],[14-side*side*.6,1,3.6,-3,0x513024]],8)
  }
  shape(hair,0,0,0,[[8.6,6.1,6.4,.1,0x51251f],[9.6,6.2,6.5,.1,0x923727]])
  shape(hair,0,0,-6,[[-4,2.4,2,-2,fur],[5,4,3,-1,0x64331e],[10,3,2,0,fur]])
  shape(head,0,0,6,[[4.4,1.3,1,1,shadow],[5.3,1.1,1.4,.9,light],[7.5,.65,.6,0,skin]],7)
  const locks=group(hair,0,8,-6)
  shape(locks,0,0,0,[[-12,1.4,1,-4,fur],[-7,2.8,2,-3,0x583424],[-3,2,2,-2,fur],[0,2.7,2,0,0x71432d]])
  for(const side of [-1,1]){
    shape(head,side*5.3,0,0,[[3,.6,1,0,shadow],[6,1.2,1.5,0,skin],[7,.7,1,0,light]],7)
    shape(head,side*3.35,0,4.1,[[3.1,1,1,0,shadow],[5,1.95,1.95,.12,light],[6.1,1.65,1.25,0,skin]],8)
    shape(head,side*2.2,0,5.8,[[-1.2+side*.35,.8,.7,.45,fur],[1.6,2,1.7,.3,0x553425],[3.8,2.4,1.35,0,0x382421]],8)
    shape(head,side*1.8,0,6.6,[[2.5,.95,.55,0,fur],[3.7,2.15,1.35,0,0x382522],[4.6,1.35,.75,0,0x65402b]],7).rotation.z=side*.16
    mesh(head,box,0x281c19,side*2.3,6,5.85,1.7,.65,.9)
    for(let j=0;j<2;j++)torso.push(shape(chest,side*2.6,0,5.35+j*.69,[[3+j*4,1.9,.8,0,skin],[5+j*4,2.8,1.5,0,0xc57d53],[7+j*4,2.2,1.2,0,skin]],8))
  }
  for(const side of [-1,1]){
    mesh(head,box,fur,side*2.4,7,5.8,3.2,.85,1).rotation.z=side*.13
    torso.push(shape(chest,side*5.7,0,4.7,[[12,3,1.9,0,shadow],[13,5.3,3,0,skin],[15,6.2,4.1,0,skin],[18,6.3,3.6,0,light],[20,3,1,0,skin]],12))
    const arm=group(chest,side*12.4,17,0), elbow=group(arm,0,-11,0),hand=group(elbow,0,-11,0)
    shape(arm,0,0,0,[[-12,3,3,0,shadow],[-9,3.9,4.1,.45,skin],[-6,4.3,4.9,.6,light],[-3.5,4.2,4.4,.15,skin],
      [0,5,5.1,0,light],[4,3,3,0,skin],[4.5,1,1,0,skin]])
    shape(elbow,0,0,0,[[-10,3,3,0,fur],[-9,3.4,3.5,0,bronze],[-8,3.6,3.6,0,leather],
      [-6.8,3.95,4,0,0x895239],[-6.1,4,4,0,fur],[-4,4.2,4.2,0,0x70412d],[-3.6,4.2,4.2,0,bronze],[-3,4.2,4.2,0,fur],[-2.55,4.7,4.7,0,0x987456,.6],[-1.45,4.5,4.6,0,0xc5a884,.75],[-.8,3.6,3.7,0,shadow],[1,3,3,0,skin]],14)
    shape(hand,0,0,0,[[-3,2,2.7,.6,shadow],[0,3,3.7,0,skin],[2,2.6,3,0,light]])
    arms.push({arm,elbow,hand})
    const thigh=group(body,side*5.1,hip,0), shin=group(thigh,0,-segment,0), foot=group(shin,0,-segment,0)
    shape(thigh,0,0,0,[[-18,3.5,4,0,fur],[-15,3.8,4.3,.4,0x484956],[-10,4.3,4.8,0,wool],[-4,5.3,6,0,wool],[1,4,5,0,wool]])
    // Split leather panels follow each thigh independently.
    shape(thigh,side*.7,0,5.6,[[-9+side,1.5,.4,-1.1,fur],[-7,3.5,.6,-.55,0x634033],[-2,4.6,.9,.3,leather],[0,4.5,.7,0,0x80543a]],8)
    shape(shin,0,0,0,[[-17,3.1,3.4,0,fur],[-15,3.3,3.6,0,0x84583c],[-14,3.4,3.7,0,fur],[-11,3.6,4,0,leather],[-8,3.95,4.4,-.3,0x74452f],[-6.6,4,4.5,-.4,fur],[-6,4.3,4.7,-.5,0x875338],
      [-5.4,4.8,5.2,0,0x87674f,.95],[-4,5,5.2,0,0xc1a17f,.75],[-3,4.5,4.9,0,fur,.35],[1,3.4,4,0,wool]],14)
    shape(foot,0,0,0,[[-4,3.65,6.1,2.35,fur],[-2.8,3.8,6.25,2.35,leather],[0,3.7,6,2,leather],[2,3.5,3.8,0,fur]])
    foot.name=side<0?'boot-L':'boot-R'
    legs.push({thigh,shin,foot,side})
  }
  const axe=group(arms[1].hand), blade=group(axe,0,13,24)
  blade.name='edge'
  axe.rotation.z=Math.PI-.83
  const sword=group(axe),axeHead=group(axe)
  sword.name='training-sword'
  // Weapon profiles run along local +Z. The axe cutting side is local +Y.
  function haft(parent,rows,n=10){
    return shape(parent,0,0,0,rows,n).rotateX(Math.PI/2)
  }
  haft(sword,[[-12,1,1,0,bronze],[-10,2.6,2.6,0,bronze],[-8,1.5,1.5,0,fur],
    [6,1.45,1.45,0,leather],[8,2,2,0,bronze]])
  const guard=mesh(sword,box,bronze,0,0,8,3,16,3)
  const starterBlade=haft(sword,[[9,1.45,3.2,0,steel],[12,1.2,3,0,0xb3c6ce],[34,.9,2.5,0,0x8da3b3],
    [38,.7,2,0,0xc5d2da],[43,.08,.08,0,0xe8ecea]],4)
  sword.visible=false
  haft(axeHead,[[-14,1.8,1.8,0,steel],[-12,2,2,0,bronze],[-11,1.6,1.6,0,fur],
    [-7,1.55,1.55,0,leather],[5,1.55,1.55,0,leather],[6,1.6,1.6,0,bronze],
    [7,1.4,1.4,0,0x764228],[20,1.7,1.7,0,0x9c6035],[22,2,2,0,steel],[31,1.6,1.6,0,steel]])
  shape(axeHead,0,0,26,[[-6,2,2.6,0,0x9cacb5],[-5,2.6,3.3,0,steel],
    [-2,2.2,3.1,0,0x344554],[1,3,4.6,0,steel],[5,2.2,4.6,0,0x465969]],8)
  // Curved beard and bevel, centred on the existing trail contact at (0,13,24).
  const profiles=[
    [[12,7,9],[16,7,11.5],[21,4,12.8],[24,2,13],[29,3,12.6],[34,.6,11.4],[36,-1,10]],
    [[9,5,8],[14,6,11],[18,3,12],[24,1,13],[30,1,12.6],[35,-2,11],[38,-4,9]],
    [[14,8,11],[19,5,12],[24,2,13],[30,3,12],[35,6,11],[41,8,10]],
    [[7,10,11],[13,9,12],[19,6,12.5],[24,2,13],[30,3,12],[35,5,9]]
  ]
  function forgeEdge(parent,sections,baseTint,bevel){
    const cheeks=[],pigment=[],faces=[]
    sections.forEach(([z,base,edge],i)=>{
      const width=i===0||i===sections.length-1?.55:1.95
      const ring=[[-width,base,baseTint],[width,base,baseTint],[1.25,edge-2.6,bevel],
        [.18,edge,0xe1e7df],[-.18,edge,0xe1e7df],[-1.25,edge-2.6,bevel]]
      ring.forEach(([x,y,tint],j)=>{
        cheeks.push(x,y,z);pigment.push(...new T.Color(tint).toArray())
        if(i){
          const a=(i-1)*6+j,b=(i-1)*6+(j+1)%6
          faces.push(a,b,b+6,a,b+6,a+6)
        }
      })
    })
    const last=cheeks.length/3-6
    for(let i=1;i<5;i++)faces.push(0,i+1,i,last,last+i,last+i+1)
    const steelHead=new T.BufferGeometry()
    steelHead.setAttribute('position',new T.Float32BufferAttribute(cheeks,3))
    steelHead.setAttribute('color',new T.Float32BufferAttribute(pigment,3))
    steelHead.setIndex(faces);steelHead.computeVertexNormals()
    const cuttingEdge=new T.Mesh(steelHead,matte)
    cuttingEdge.name='bearded-axe';parent.add(cuttingEdge)
    return cuttingEdge
  }
  const plainEdge=forgeEdge(axeHead,profiles[0],0x344554,0x758997)

  // Bake each attachment into one vertex-coloured mesh per moving joint.
  const fittings=[]
  const spike=new T.ConeGeometry(1,1,7)
  // Relics share the joint cache with sets, while their effects stay independent.
  const uniqueLook=o=>o?.relic&&uniques[o.relic]?.exclusive?o.relic:null
  function relicShape(id,parent,draft,put){
    const brass=0xbc8c51,iron=0x34313a,hide=0x523b30,fur=0x958d83,ivory=0xf2d9ab
    if(id==='lastpeal'){
      forgeEdge(draft,[[7,9,10],[12,6,13],[19,3,14],[26,1,14],[33,3,13],[39,-3,11]],iron,brass)
      for(const z of [14,20,26])put(pipe,brass,0,0,z,2.4,2,2.4,0,Math.PI/2)
      put(box,0x902f29,0,-6,19,2,14,3,0,.28)
    }else if(id==='bellvow'){
      shape(draft,0,0,0,[[-1,7,8,1,brass],[0,7,8,1,iron],[7,8,9,0,iron],[8,8,9,0,dark],[9,8,9,0,brass],[13,6,7,0,iron],[16,2,2,0,iron]],16)
      put(box,dark,0,7,9,13,2,1)
      put(box,brass,0,6,9.5,1.5,13,1)
      for(let j=0;j<6;j++)put(box,brass,0,16-j*.85,j*1.6,1.25,1,2,0,.47)
      put(box,0x812b27,0,0,-5,15,5,8)
    }else if(id==='silverhide'&&parent===chest){
      shape(draft,0,0,0,[[-1,11,8,0,hide],[7,12,9,0,hide],[16,16,11,0,hide],[22,11,8,0,fur]],16)
      for(const side of [-1,1])for(let j=0;j<6;j++){
        shape(draft,side*(4+2.4*j),21-j*.62,0,[[-7-j%3,1,1,6,0x473e38],[0,4,9,0,fur],[4+j%2,3,7,-1,0xbeb7aa]],8)
      }
      for(const y of [6,11,16])put(box,brass,0,y,11,5,1.6,2)
    }else if(id==='silverstep'&&legs.some(l=>l.foot===parent)){
      shape(draft,0,0,3,[[-3,5,8,0,dark],[1,5,8,0,hide],[4,4,5,0,hide]])
      for(const x of [-3,0,3])put(spike,ivory,x,0,11,1,4,1,0,1.8)
    }else if(id==='silverstep'){
      shape(draft,0,0,0,[[-17,4.7,5,0,hide],[-8,5,6,0,hide],[-7,6,6,0,brass],[-6,6,6,0,fur],[-2,7,7,0,fur],[0,5,5,0,0xc5b8a5]])
    }else if(id==='silverfang'){
      put(pipe,brass,0,31,10,2.5,3,2.5)
      put(spike,ivory,1,27,11,2.5,8,2.5,2.84)
    }else if(id==='bellseal'){
      shape(draft,0,29,10,[[0,4,4,0,brass],[1,4,4,0,iron],[6,2,2,0,brass]])
      put(box,0xb02823,0,33,13,2,2,1,.78)
    }else return false
    return true
  }
  // The painted hunter's kit. Bake trim and fur into the same mesh as each joint.
  const pendant=group(chest,0,20,10)
  function hunterPart(parent,draft,put){
    const hide=0x643b28,seam=0xb27d4a,iron=0x424854,rim=0xe1b565
    if(parent===head){
      shape(draft,0,0,0,[[7.7,8,8.5,0,iron],[8,8.4,8.9,0,rim],[8.5,8.5,9,0,bronze],
        [10,8.4,8.9,0,bronze],[10.4,8,8.4,0,rim],[11,7.9,8.3,0,iron],
        [14,6.3,6.9,0,0x677686],[16.5,3.3,3.8,0,0x94a4ae],[17.4,.8,1,0,bronze]],16)
      // Leather neck guard behind the cheek plates.
      shape(draft,0,0,-5,[[-1,6.5,2,-.6,bronze],[0,6.6,2.1,-.6,iron],[5,7,2.6,-.4,mail],[8,7,3,0,iron]],12)
      // A raised brass strip follows the dome from brow to nape.
      for(let k=-4;k<=4;k++){
        const a=k*.34
        put(box,bronze,0,10+7.45*Math.cos(a),8.55*Math.sin(a),1.75,.85,3.1,0,-a)
      }
      for(let k=0;k<12;k++){
        const a=k*Math.PI/6
        put(box,rim,8.45*Math.sin(a),9.2,8.96*Math.cos(a),.92,.92,.92,.785)
      }
      shape(draft,0,0,9.1,[[-.5,.3,.45,.9,rim],[1,1.3,.6,.8,steel],[7,1,.8,0,iron],[10,1.5,.6,0,rim]],6)
      for(const side of [-1,1]){
        shape(draft,side*6.8,0,0,[[-2,1,3,-3,rim],[-1,1.4,4,-2,iron],[5,1.6,6,-1,steel],[8,1.6,6,0,iron]],8)
      }
    }else if(parent===chest){
      shape(draft,0,0,0,[[-1,10,8,0,0x321f19],[1,10,8,0,seam],[3,10,8,0,hide],
        [11,13,9,0,0x47281d],[16,14,10,0,hide],[20,13,8,0,0x754b32],[22,6,5,0,fur]],16)
      for(const side of [-1,1]){
        put(box,seam,side*4,9,8.65,.7,16,.7,-side*.11,-.1)
        for(let k=0;k<5;k++)put(box,0x38211a,side*(3.4+k*.25),4+k*2.65,8.7+.29*k,.9,2.5,.6,side*.47)
        for(let j=0;j<5;j++){
          const x=side*(3.5+2.4*j)
          shape(draft,x,20-j*.55,0,[[-5-j%2,1,2,6,0x624537,.6],[-2,3.6,9,0,0x8e7156,1],
            [1,4,10,0,0xc4a888,1.2],[4+j%2,3,6,-1,0xead6b3,.8]],10)
        }
      }
      for(const side of [-1,1]){
        put(box,0x321e17,side*4,9,-8.9,2.3,17,1,-side*.4,-.12)
        put(box,seam,side*4,9,-9.45,.65,17,.35,-side*.4,-.12)
        put(box,bronze,side*4,9,-9.8,2.9,2,.6,-side*.4)
      }
      for(let k=0;k<3;k++){
        const y=4+5*k,z=8.7+.56*k
        put(box,0x341f16,0,y,z,7,2.1,1)
        put(box,bronze,0,y,z+.55,3.5,2.4,.6)
        put(box,hide,0,y,z+.94,2,1.2,.3)
      }
    }else if(parent===waist){
      shape(draft,0,0,0,[[22,12,9,0,seam],[23,12,9,0,hide],[28,10.8,8,0,0x482b1e],[29,10.5,8,0,fur]],14)
    }else if(legs.some(l=>l.shin===parent)){
      shape(draft,0,0,0,[[-17,4,4,0,fur],[-14,4.4,4.5,0,hide],[-12,4.6,4.7,0,0x865134],
        [-10,4.5,4.8,0,hide],[-6,5.2,5.6,0,0x794733],[-4,5.4,5.6,0,fur]],12)
      shape(draft,0,0,0,[[-8,5.6,5.8,0,0x79543e,1.4],[-6,6.3,6.6,0,0xb89673,1],
        [-3,6,6.2,0,0xe4cfab,.8],[-2,4.5,5,0,0x745743,.6]],14)
      for(const k of [-1,1])put(box,seam,0,-11,4.85,1,9,.8,k*.94)
      put(box,bronze,0,-11,5.4,2.1,2.1,.7,.78)
    }else if(legs.some(l=>l.foot===parent)){
      shape(draft,0,0,3,[[-4,4.2,7.6,0,0x251e1b],[-3,4.6,8,0,fur],[-2.3,4.7,8,0,seam],
        [-1,4.6,7.8,0,hide],[1.6,4.4,7,-.7,0x845436],[3,4,4.7,-2,fur]],12)
      put(box,leather,0,2.1,5.5,8,1,2.5)
      put(box,bronze,0,2.7,5.5,3,.65,2)
    }else if(parent===pendant){
      for(const side of [-1,1])put(box,bronze,side*2.6,-2,0,.68,8,.67,-side*.78)
      shape(draft,0,-8,0,[[-4,1,.7,0,bronze],[-3,3,1,0,rim],[-1,3.6,1,0,bronze],[4,.8,.6,0,rim]],10)
      shape(draft,0,-8,.95,[[-3,.8,.4,0,0x85320c],[-2,2.5,1,0,0xd56210],[-.6,2.7,1.45,0,0xf5ae27],[3,.35,.45,0,0xffdc85]],7)
    }else if(parent===axeHead){
      for(let k=0;k<6;k++)put(pipe,k%2?hide:seam,0,0,8+2*k,1.86,1.35,1.86,.19,1.57)
      put(pipe,iron,0,0,20,2.5,3,2.5,0,1.57)
      put(pipe,rim,0,0,21,2.6,.65,2.6,0,1.57)
      put(box,iron,0,3,26,6,3,9)
      for(const side of [-1,1])put(box,bronze,side*3,3,26,.8,2,2,.785)
    }else{
      shape(draft,0,0,0,[[-9,4.6,4.7,0,fur],[-8,5,5,0,seam],[-7,5.1,5.1,0,hide],[1,5.7,6,0,0x49291d],[4,4,4,0,hide]])
    }
  }
  function fitting(parent,slot,build){
    let active=0,part
    const cache=[]
    fittings.push(()=>{
      const item=s.eq[slot],set=family(item)
      const relic=uniqueLook(item)

      const look=set>0?collections[set].look:0
      const ordinary=slot===3||slot===4||slot===0||slot===5||slot===1&&(parent===waist||parent===chest||parent===arms[0].arm||parent===arms[1].arm)
      let id=relic||look
      if(!item||relic==='silverhide'&&parent!==chest)id=0
      else if(slot===0&&(parent===sword)!==(weaponType(s.eq)==='sword'))id=0
      else if(!id)id=slot===2?shieldSurface(item):ordinary?'hunter':0
      if(active===id)return
      active=id
      if(part)part.visible=false
      if(!id)return
      if(!cache[id]){
        const draft=new T.Group(),pos=[],rgb=[],v=new T.Vector3()
        const put=(g,k,x,y,z,w,h,d,tilt=0,pitch=0)=>{
          const m=mesh(draft,g,k,x,y,z,w,h,d)
          m.rotation.set(pitch,0,tilt)
        }
        const anchor=id==='hunter'&&slot===4?pendant:parent
        if(id==='hunter'&&parent!==sword)hunterPart(anchor,draft,put)
        else if(relic)relicShape(id,parent,draft,put)
        else if(slot===2&&typeof id==='string'){
          const wood=id==='wood'
          const rim=wood?0x696d71:0xb88a4e
          put(pipe,rim,-6,-6,3,14,3,14,Math.PI/2)
          put(pipe,dark,-7.6,-6,3,12.5,.6,12.5,Math.PI/2)
          for(let k=-3;k<=3;k++){
            const z=k*3.45
            put(box,wood?(k%2?0x73462d:0x905e39):(k%2?0x34506a:0x426381),-8,-6,z+3,.65,2*Math.sqrt(151-z*z),3.22)
          }
          for(const a of [0,Math.PI/2])put(box,rim,-8.7,-6,3,.9,25,1.6,0,a)
          for(let k=0;k<12;k++){
            const a=k*Math.PI/6
            put(box,0xe6c28c,-7.75,-6+13*Math.cos(a),3+13*Math.sin(a),.9,.95,.95,0,a)
          }
          shape(draft,-9,-6,3,[[-1,5,5,0,dark],[0,5,5,0,rim],[1,4,4,0,steel],[3,2,2,0,0xc8c7b9]],12).rotation.z=Math.PI/2
        }else build(id,look?collections[set]:{metal:0x534135,edge:bronze,gem:0xe4b565},put,draft)
        draft.updateMatrixWorld(true)
        for(const m of draft.children){
          const g=m.geometry,k=g.attributes.color
          for(let i=0;i<(g.index?.count||g.attributes.position.count);i++){
            const j=g.index?g.index.getX(i):i
            v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(m.matrixWorld)
            pos.push(v.x,v.y,v.z)
            if(k)rgb.push(k.getX(j),k.getY(j),k.getZ(j))
            else rgb.push(...m.material.color.toArray())
          }
        }
        const geo=new T.BufferGeometry()
        geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
        geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
        geo.computeVertexNormals()
        const obj=new T.Mesh(geo,matte)
        obj.name='outfit-'+id+'-'+slot
        anchor.add(obj);cache[id]=obj
      }
      part=cache[id];part.visible=true
    })
  }
  const dark=0x231e29,mail=0x49505c
  fitting(head,5,(id,{metal,edge,gem},put,draft)=>{
    shape(draft,0,0,0,[[0,6,7,1,edge],[1,6.2,7,1,metal],[6,7.3,8,1,metal],[7,7.3,8,1,dark],[8,7.5,8,1,dark],[9,7.8,8.3,.5,edge],[10,7.5,8,0,metal],[13,6.3,6,-.5,metal],[15,4,4,0,metal],[16,.8,1,0,metal]],16)
    for(let j=0;j<5;j++)put(box,edge,0,15.8-j*.83,1+j*1.65,.85,.75,2,0,.48)
    for(const x of [-4,-2,2,4])put(box,dark,x,3.6,9,.72,4.3,1)
    put(box,dark,0,7,8.6,11,2,1.1)
    put(box,edge,0,6,9,1.4,8,1)
    for(const side of [-1,1]){
      put(box,metal,side*3,3,8,4.3,5,1.8,side*.12)
      if(id===1){
        put(pipe,edge,side*7.4,10,0,3.2,2,3.2,-side*1.45)
        for(let j=0;j<6;j++){
          const a=j*.27,r=2.95-j*.47
          put(pipe,j<2?0x996443:j<4?0xd9ad72:0xffe6b3,side*(8+9*Math.sin(a)),10+9*(1-Math.cos(a)),0,r,3.2,r,-side*(1.57-a))
        }
        put(box,dark,side*3,3.2,9,.8,4,1)
      }else if(id===2){
        put(spike,edge,side*5,16,0,2.9,12,3,-side*.39)
      }else{
        for(let j=0;j<3;j++)put(spike,j===2?edge:metal,side*(9+j),12+j*1.7,-3-j,2.6,14-j,2,-side*(1.1-.26*j),-.55)
      }
    }
    if(id===2)put(spike,gem,0,19,1,3.4,15,3)
    put(box,gem,0,10,8.6,3,3,1,.785)
  })
  fitting(chest,1,(id,{metal,edge,gem},put,draft)=>{
    shape(draft,0,0,0,[[-1,10,8,0,dark],[3,10,8,0,metal],[9,12,8,0,dark],[11,13.6,9,0,metal],[16,15.6,10.8,0,metal],[19,14,9,0,metal],[21,10,7,0,dark],[23,6,5,0,mail]],16)
    for(let k=0;k<3;k++)shape(draft,0,2+k*3,0,[[0,11+k,8.8,0,edge],[.55,11+k,8.9,0,metal],[2.6,10.7+k,8.3,0,dark]],14)
    // Anchor the mantle to the spine so it keeps its silhouette during attacks.
    for(const side of [-1,1]){
      if(id===1){
        for(let j=0;j<3;j++){
          shape(draft,side*(10+j*3),18-j,0,[[0,4,6,0,dark],[2,4,6,0,edge],[3,4,6,0,metal],[6,3,4,0,metal],[7,1,2,0,edge]],10)
        }
        put(spike,0xf3cc93,side*17,23,-1,2.6,12,2.6,-side*.68)
      }else if(id===2){
        for(let j=0;j<4;j++){
          const h=[9,14,11,7][j]
          shape(draft,side*(7+j*3),19-j*.5,-5,[[0,3,3,0,metal],[h*.61,2.4,2,0,gem],[h,.08,.08,0,0xe4faff]],5).rotation.z=-side*(.18+j*.16)
          put(spike,0xe2f6fa,side*(6+j*2.4),17-j*.65,6,1.6,8-j,1.4,Math.PI+side*.26)
        }
      }else{
        for(let j=0;j<6;j++){
          const h=18-j*1.65
          const plume=shape(draft,side*(7+j*1.45),16-j*.8,-6,[[0,2,2,0,dark],[5,3,1.9,0,metal],[h*.74,2,1,-1,j%2?0x514565:0x39334f],[h,.06,.06,-2,j%3?0x746489:edge]],6)
          plume.rotation.set(-.32,0,-side*(.52+j*.23))
        }
      }
    }
    const mantle=[0,0x593728,0xb8b4a4,0x342f3e][id]
    for(const side of [-1,1])for(let j=0;j<(id===1?2:5);j++){
      const length=id===3?6+j*1.4:id===2?5+j%3:3
      shape(draft,side*(5+j*2),20-j*.6,0,[[-length,1.25,2.4,-7,dark],[0,3,7,-2,metal],
        [2,4,7,0,mantle],[4+(j%2),2,4,0,id===2?0xe0d5bb:mantle,.55]],8)
    }
    for(const side of [-1,1]){
      put(box,edge,side*4.5,14,10,10,1.4,1,side*.45)
      put(box,dark,side*4,11.6,9.6,9,1,1,side*.45)
    }
    put(box,edge,0,12,11,3.8,3.8,1,.785)
    put(box,gem,0,12,11.6,2.4,2.4,1,.785)
  })
  fitting(waist,1,(id,{metal,edge},put,draft)=>{
    shape(draft,0,0,0,[[22,12,8.6,0,edge],[22.8,12,8.6,0,mail],[26,11.6,8.5,0,dark],[30,10.6,8,0,metal]],12)
    for(const side of [-1,1]){
      const hem=id===3?17+side*2:id===2?21:19
      shape(draft,side*9,0,3,[[hem,1.7,2,0,edge],[hem+1,3,3.6,0,metal],[26,3.8,4,0,metal],[30,2,3,0,dark]],8)
    }
  })
  for(const [i,{arm,elbow}] of arms.entries()){
    const side=i?1:-1
    fitting(arm,1,(id,{metal,edge},put,draft)=>{
      shape(draft,0,0,0,[[-7,5,5,0,mail],[-4,5,5,0,dark],[1,6,6,0,metal],[5,3,3,0,metal]])
      for(let k=0;k<3;k++){
        const r=5.9+k*.7
        shape(draft,side*1.1,k*2.7-6,0,[[0,r,r,0,edge],[.58,r,r,0,metal],[2.7,r-.9,r-1,0,metal],[4,r-3,r-3,0,dark]],12)
        put(box,edge,side*2,k*2.7-4.6,r-.45,1,1,1,.78)
      }
      if(id===2)for(let k=0;k<2;k++)put(spike,edge,side*(5+k*2),4-k*2,-2,2,10,2,-side*.45)
      if(id===3)for(let k=0;k<3;k++)put(spike,k===0?edge:metal,side*(5+k),3-k*2,-5,2.2,14-k,2,-side*.68,-1.05)
    })
    fitting(elbow,1,(id,{metal,edge},put,draft)=>{
      shape(draft,0,0,0,[[-10,3.7,4,0,edge],[-8,4,4,0,metal],[-4,4.8,4.8,0,metal],[-3,4.8,4.8,0,edge]])
    })
    fitting(legs[i].shin,3,(id,{metal,edge},put,draft)=>{
      shape(draft,0,0,0,[[-17,4,4,0,dark],[-11,4.2,4.7,0,metal],[-5,5.2,5.5,0,metal],[-3,5.4,5.5,0,edge],[-1,4,4,0,metal]])
      put(box,edge,0,-8,5,1.6,9,1)
    })
    fitting(legs[i].foot,3,(id,{metal,edge},put,draft)=>{
      shape(draft,0,0,3,[[-3,4.5,7,0,edge],[0,4.6,7,0,metal],[2,3.9,5,0,metal]])
    })
  }
  fitting(arms[0].elbow,2,(id,{metal,edge,gem},put,draft)=>{
    if(id===1){
      for(const [x,r,h,c] of [[-6,14,3,edge],[-7.5,12.8,1,metal],[-8,7,1,edge],[-9,5,2,dark],[-10,3,2,gem]])
        put(pipe,c,x,-6,3,r,h,r,Math.PI/2)
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4
        put(spike,edge,-8.5,-6+9*Math.cos(a),3+9*Math.sin(a),1.6,6,1.6,0,a)
      }
      return
    }
    if(id===2){
      for(let j=-2;j<=2;j++){
        const h=16-Math.abs(j)*2
        shape(draft,-6,-6,3+j*4.8,[[-h,1,.1,0,gem],[-h+6,2,2.55,0,metal],[h-7,2.7,2.55,0,edge],[h,.1,.1,0,0xe5ffff]],6)
      }
      put(box,metal,-9,-6,3,1,6,23)
      put(box,gem,-10,-6,3,2,6,6,0,.785)
      return
    }
    const shield=shape(draft,0,-6,3,[[-15,1,1,0,edge],[-5,2,11,0,metal],[7,2,12,0,metal],[9,2,12,0,edge],[12,1,5,0,metal]],8)
    shield.position.x=-6
    for(const side of [-1,1])for(let j=0;j<3;j++)
      shape(draft,-7,-5+j*4,3+side*(7+j),[[-12,.2,.2,0,edge],[-4,1.4,3,0,0x514565],[4,1.3,2,0,metal]],6).rotation.x=-side*.42
    for(const side of [-1,1]){
      put(box,edge,-7.8,-5,3+side*9,1,15,1)
      for(let k=0;k<3;k++)put(box,edge,-8,-9+k*4,3+side*4,1,1,10,0,-side*.55)
    }
    put(box,gem,-8.5,-6,3,2,4,4,0,.785)
    put(box,edge,-8,-6,3,1,20,1.5)
  })
  fitting(waist,4,(id,{edge,gem},put)=>{
    put(box,edge,0,31,9,6,6,2,.785)
    put(box,gem,0,31,10.2,4,4,1,.785)
  })
  fitting(sword,0,(id,{metal,edge,gem},put,draft)=>{
    const width=[3.1,4.1,3.4,2.9][id]||3.1
    haft(draft,[[8,1.5,width,0,metal],[12,1.35,width,0,steel],[16,1.25,width-.6,0,0x9fadb8],
      [32,1,width-.9,0,0xc9d5df],[38,.8,1.7,0,steel],[43,.06,.06,0,0xf1efdf]],4)
    for(const side of [-1,1]){
      put(box,edge,0,side*5,8,3,10,2.6,0,side*(id===3?-.54:.23))
      put(box,metal,side*1.23,0,19,.35,.88,14)
      if(id===1)put(spike,edge,0,side*9,10,2.1,7,2,0,side*1.2)
      if(id===2)put(spike,gem,0,side*4,12,1.6,8,1.6,0,side*1.45)
      if(id===3)put(box,edge,0,side*6,4,1.5,9,1.6,0,-side*.8)
    }
    put(box,metal,0,0,8,4,6,6,0,.785)
    put(box,gem,0,0,8,5,3.5,3.5,0,.785)
    put(pipe,edge,0,0,-11,2.7,3,2.7,0,1.57)
  })
  fitting(axeHead,0,(id,{edge,metal,gem},put,draft)=>{
    forgeEdge(draft,profiles[id],metal,edge)
    for(const side of [-1,1])put(box,gem,side*2.55,2,26,1,3,3,0,.785)
    for(const z of [10,16,21])put(pipe,edge,0,0,z,1.9,2,1.9,0,Math.PI/2)
    put(pipe,metal,0,0,-11,2.4,5,2.4,0,Math.PI/2)
    put(box,gem,0,0,-14,3,3,2,.785)
  })
  const downAxis=new T.Vector3(0,-1,0), along=new T.Vector3(), pole=new T.Vector3()
  const upper=new T.Vector3(),lower=new T.Vector3(),inverse=new T.Quaternion()
  function plant({thigh,shin,foot,side},x,y,z,fall){
    along.set(x,y,z).sub(thigh.position)
    const half=Math.min(segment-.001,along.length()/2)
    along.normalize()
    pole.set(side*.16,0,1)
    pole.addScaledVector(along,-pole.dot(along)).normalize()
    const bend=Math.sqrt(segment*segment-half*half)
    upper.copy(along).multiplyScalar(half).addScaledVector(pole,bend).normalize()
    lower.copy(along).multiplyScalar(half).addScaledVector(pole,-bend).normalize()
    thigh.quaternion.setFromUnitVectors(downAxis,upper)
    shin.quaternion.setFromUnitVectors(downAxis,lower).premultiply(inverse.copy(thigh.quaternion).invert())
    foot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
    foot.rotateY(side*(.1+.32*fall))
  }
  return {chest,blade,head,legs,pose(p){
    plainEdge.visible=family(s.eq[0])<=0&&!uniqueLook(s.eq[0])
    guard.visible=starterBlade.visible=!s.eq[0]
    hair.visible=!s.eq[5]
    for(const skin of torso)skin.visible=!s.eq[1]
    for(const update of fittings)update()
    sword.visible=weaponType(s.eq)==='sword'
    axeHead.visible=!sword.visible
    if(sword.visible)blade.position.set(0,0,43)
    else blade.position.set(0,13,24)
    const {phase,gait,forward,lateral,walk,shift,dip,down,breath,back,strike,follow,
      armBack,reach,crouch,recoil,arc=0,carry=0,power=0}=p
    const dt=p.dt>0&&p.dt<=.1&&!p.reset?p.dt:0
    const yaw=p.turn??0,delta=yaw-(lastTurn??yaw)
    lastTurn=yaw
    const spin=dt?Math.max(-1,Math.min(1,Math.atan2(Math.sin(delta),Math.cos(delta))/(dt*7))):0
    const twist=.26*spin-.12*lateral*gait+.17*(back-strike)+.09*follow
    const loose=spring(trail,twist+.09*walk,13,12,dt)
    const flap=spring(tail,-twist+.19*walk,19,11,dt)
    const swing=spring(tooth,-twist-.12*walk,15,8,dt)
    const wrist=spring(grip,.09*spin+.054*walk,17,16,dt)
    hide.rotation.set(.09+(dt?.26*gait+.12*strike+.2*Math.abs(loose):0),0,loose)
    strap.rotation.set(-.12-(dt?.21*gait+.14*recoil:0),0,.16+flap)
    charm.rotation.set(-.14-(dt?.12*gait:0),0,-.1+swing)
    // Animate only the upper body. No idle pose touches the attack clock.
    const {hurt=0,guardSide=0}=p
    const idle=p.reset||hurt>.01?0:(p.rest||0)%42
    const roll=gesture(idle,12,0,14.6),cycle=(idle-12)*Math.PI*2/2.6
    const check=gesture(idle,20,.9,22.6),tilt=check*Math.sin((idle-20.4)*3)
    const belt=gesture(idle,31,.5,33),tug=belt*Math.sin((idle-31.7)*8)
    const glanceDown=gesture(idle,19.8,1.2,22.7)
    const adjust=gesture(idle,30.7,.9,33.1)
    // Load the rear foot, then carry the hips through the cut.
    const transfer=2.1*strike+1.1*follow-1.75*back+.85*power-.45*arc
    const sway=shift*.57, bob=-2.7*gait*Math.sin(phase)**2
    locks.rotation.x=.1*breath+.22*gait*Math.cos(phase)+.32*strike
    body.position.set(sway,bob-dip+7*down,transfer-6*down)
    waist.rotation.y=.11*back-.09*strike-.055*follow
    waist.rotation.z=.024*walk
    chest.position.set(0,hip+1+.27*breath,2.9*strike-.45*back-1.2*recoil)
    head.rotation.set(-.32*chest.rotation.x,-.55*chest.rotation.y+(p.glance||0),-.45*chest.rotation.z)
    head.rotation.x+=.26*hurt+(sword.visible?.07:.32)*glanceDown+.47*adjust+.11*roll
    head.rotation.y+=(sword.visible?.08:-.1)*glanceDown-.23*adjust
    head.rotation.z+=.11*tilt+.14*roll*Math.cos(cycle)
    strap.rotation.z+=.09*tug
    charm.rotation.x-=.18*adjust+.07*tug
    pendant.position.z=s.eq[1]?12.3:9.4
    pendant.rotation.set(-.1-.15*Math.abs(swing),0,swing*.72)
    for(const leg of legs){
      const t=((phase+(leg.side<0?Math.PI:0))/(2*Math.PI)+.25)%1
      // Constant velocity relative to the pelvis throughout stance.
      const swing=Math.max(0,2*t-1)
      const stride=13*gait*(t<.5?1-4*t:-Math.cos(Math.PI*swing))
      const lift=5.8*gait*Math.sin(Math.PI*swing)**2*(1.24-.48*swing)
      const spread=leg.side*(6.4+3*down)
      plant(leg,spread+(stride*lateral-sway)/body.scale.x,4+lift-bob+dip,forward*stride-transfer-leg.side*(1.7-1.4*gait),down)
    }
    for(const [i,{arm,elbow,hand}] of arms.entries()){
      const right=i===1, side=right?1:-1
      arm.rotation.set(.12-side*(right?.36:.51)*walk-(right?1.39*armBack+.79*reach-.34*follow:.69*back-.39*strike)-.35*down,
        right?-.16*reach-.2*follow:.06,side*(.22+.44*down)+(right?.54*armBack-.26*reach:-.25*strike))
      elbow.rotation.x=-.51-.15*gait+.12*side*walk-(right?.48*armBack-.3*reach:.35*back+.25*recoil)
      hand.rotation.x=.19+(right?.25*armBack+.11*reach+.29*follow:0)
      const lift=roll*(.5-.5*Math.cos(cycle+side*.78))
      arm.position.y=17+2.7*lift
      arm.position.z=1.55*roll*Math.sin(cycle+side*.78)
      arm.rotation.z+=side*.18*lift
      if(!right){
        arm.rotation.x-=.26*adjust+.23*guardSide
        arm.rotation.z+=.35*belt+.22*guardSide
        arm.rotation.y+=.57*belt+.41*guardSide
        elbow.rotation.x-=.39*belt+.07*tug+.91*guardSide
      }
      if(right){
        arm.rotation.x-=.39*check
        arm.rotation.z-=.12*check
        elbow.rotation.x-=.75*check
        hand.rotation.x+=(sword.visible?.6:.33)*check
        arm.rotation.x+=.32*arc+.19*carry+.14*power
        arm.rotation.z+=.41*arc-.2*carry
        elbow.rotation.x-=.19*arc
        hand.rotation.y=-.4*check+.7*reach+.18*arc-.12*carry
        axe.rotation.z=Math.PI-.83+.45*tilt+wrist*(sword.visible?.42:1)*(1-Math.min(1,back+strike+follow))+.3*reach+(p.lag||0)+.24*arc+.15*power
      }
    }
  }}
}
