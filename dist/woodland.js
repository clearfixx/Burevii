const woodlandStands=[[-258,-650,148],[-318,-834,159],[163,-859,174],
    [118,-357,112],[-105,-1030,125],[285,-965,118],[-248,-450,127],[241,-1107,150],[-252,-1120,165]]
const woodlandRocks=[[-132,-798,32],[116,-706,22],[-121,-523,27],
    [185,-1022,47],[-285,-556,43],[-302,-967,32],[270,-831,39]]
function standTrees(x,y,h){
  const side=x<0?-1:1
  return [[x,y,h],[x+side*39,y-23,h*.73],[x+side*64,y+14,h*.84],[x-side*24,y+19,h*.48]]
}
function woodlandSolids(){
  const obstacles=woodlandRocks.map(([x,y,r])=>[x,y,r*.83+9])
  for(const stand of woodlandStands)
    for(const [x,y] of standTrees(...stand))obstacles.push([x,y,15])
  return obstacles
}
// ART-03A/B. Append coloured faces directly to the existing static batch.
// Coordinates of the stands use the same 2D units as movement and the map.
function appendWoodland(T,xyz,rgb,wind,recipes){
  let seed=45819
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const {face,spruce,outcrop}=forestPainter(T,xyz,rgb,wind,rand,recipes,()=>seed)
  if(crossing?.pass){
    winterRim(face,!!west,true)
    for(const [x,y,r] of rimSpurs)if(!west?.south||x> -354)winterCrag(face,x,y,r)
  }
  for(const [x,y,h] of woodlandStands){
    const side=x<0?-1:1
    for(const tree of standTrees(x,y,h))spruce(...tree)
    outcrop(x-side*23,y+31,19)
    outcrop(x-side*43,y+32,10)
  }
  // Sparse windbreak along the inaccessible rim.
  for(let i=0;i<17;i++)spruce(-390+48*i+rand()*21,(west?.valley?west.top-60:-1220)-rand()*59,110+rand()*65)
  for(const sign of [-1,1])for(let i=0;i<12;i++)
    spruce(sign*((west&&sign<0?45-west.left:402)+rand()*28),-1190+i*62,104+rand()*58)
  if(west){
    for(const side of [-1,1])for(let i=0;i<(west.ford?62:17);i++){
      const x=-420-i*39+rand()*16,y=(side<0?west.top:west.bottom)+side*(44+rand()*48)
      spruce(x,y,86+rand()*88)
      outcrop(x+10,y+side*24,28+rand()*38)
    }
  }
  if(west?.north)for(const side of [-1,1])for(let i=0;i<(west.valley?71:28);i++){
    spruce((side<0?west.left:worldRight(west.top))+side*(49+rand()*32),west.top+46*i,100+rand()*69)
  }
  if(west?.north){
    // The high ridge sits outside the playable plateau.
    for(let i=0;i<(west.valley?35:28);i++){
      const x=west.left+i*94
      winterCrag(face,x,west.top-117-Math.round(29*Math.sin(i*.68)),63+i*23%42)
      spruce(x+32,west.top-167,112+i*29%84)
    }
    for(let i=0;i<(west.valley?33:12);i++)for(const x of [west.left-102,west.valley?453:-260])
      winterCrag(face,x,west.top+i*92,52+i*13%39)
  }
  for(const [x,y,r] of woodlandRocks){
    winterCrag(face,x,y,r)
    // Preserve the random sequence of the surrounding forest (4 x 18 samples).
    for(let i=0;i<72;i++)rand()
  }
  // Decorative trees outside the tent entrances, independent of collision stands.
  for(const tree of campSpruces)spruce(...tree)
  for(const side of [-1,1])for(let i=0;i<12;i++)
    spruce(side*((west?.south&&side<0?45-west.left:406)+rand()*28),-335+i*65+rand()*21,85+rand()*67)
  winterVerge(face,rand,wind,xyz)
}
const campSpruces=[
  [-181,-141,132],[-219,-122,74],[167,-121,113],[209,-157,143],
  [-218,64,123],[-267,46,82],[222,70,137],[257,99,71],
  [-241,138,102],[251,173,121],[297,159,95],
  [-245,248,147],[-284,276,84],[230,274,111],[272,309,139]
]

// One normalized byte per vertex. The trunk, needles and snow move together.
function forestWeights(xyz,ranges){
 const bend=new Uint8Array(xyz.length/3)
 for(const [start,end,h] of ranges){
  for(let i=start;i<end;i++){
   const height=xyz[i*3+1]
   bend[i]=Math.round(255*Math.min(1,height*height/(h*175)))
  }
 }
 return bend
}
function bindForestWind(material,wind){
 material.onBeforeCompile=shader=>{
  shader.uniforms.forestClock=wind.clock
  shader.vertexShader='uniform vec2 forestClock;\nattribute float treeBend;\n'+
   shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   if(treeBend>0.0){
    float wave=forestClock.x*1.65-position.x*.013-position.z*.008;
    float sway=treeBend*forestClock.y;
    transformed.x+=sway*(4.0+3.0*sin(wave));
    transformed.z+=sway*1.4*cos(wave*.83);
   }`)
 }
}

// Forest margins in map coordinates. Keep the central route and river banks open.
const vergePatches=[
 [-134,-107,.93,.38,'log'],[-178,-99,.86,0,'stump'],[-111,-122,.84,0,'briar'],
 [124,-78,.8,-.31,'briar'],[186,-88,.88,0,'stump'],[97,-174,.8,0,'grass'],
 [-101,-225,1,0,'briar'],[-163,-249,.83,-.52,'log'],[105,-310,.91,0,'stump'],
 [-161,-338,.86,0,'grass'],[-188,-419,1.1,.2,'briar'],[-292,-393,1,-.34,'log'],
 [-183,-510,.82,0,'stump'],[-84,-556,.75,0,'grass'],[-223,-614,.9,0,'briar'],
 [-299,-670,.78,.35,'log'],[78,-646,.75,0,'grass'],[-62,-666,.86,0,'briar'],
 [106,-831,1.05,-.24,'log'],[148,-810,.92,0,'stump'],[87,-905,.88,0,'briar'],
 [-241,-873,.85,0,'stump'],[-299,-906,1.12,.4,'log'],[-92,-985,.86,0,'briar'],
 [127,-1032,.86,0,'grass'],[217,-1061,.9,0,'briar'],[-162,-1096,.94,0,'stump'],
 [-212,105,.8,0,'briar'],[209,166,.91,0,'grass'],[212,236,.75,0,'briar'],
 [-226,300,.83,.43,'log'],[185,313,.88,0,'stump']
]
function winterVerge(face,rand,wind,xyz){
 const bark=[0x513b36,0x684839,0x473738,0x856049]
 for(const [x,y,size,angle,kind] of vergePatches){
  const point=(u,v,w)=>[x+size*(u*Math.cos(angle)-w*Math.sin(angle)),v*size,y/.8+size*(u*Math.sin(angle)+w*Math.cos(angle))]
  const quad=(a,b,c,d,k)=>{face(a,b,c,k);face(a,c,d,k)}
  const log=kind==='log'
  if(log||kind==='stump'){
   // Rings run counterclockwise as seen from the cut end.
   const ring=(s,r,a)=>log?point(s,5+r*Math.cos(a),r*Math.sin(a)):point(r*Math.sin(a),s,r*Math.cos(a))
   const ends=[],roots=[],caps=[],radius=log?8:10,len=log?34:16
   for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9,r=radius*(.9+.18*rand())
    roots.push(ring(log?-len+3*rand():-2,r*(log?1:1.46),a))
    ends.push(ring(len+rand()*3,r,a))
    caps.push(ring(len+3.4+rand(),r*.91,a))
   }
   for(let i=0;i<9;i++){
    const j=(i+1)%9
    if(!log||i>=2&&i<7)quad(roots[i],roots[j],ends[j],ends[i],bark[i%4])
    face(ring(len,0,0),ends[i],ends[j],i%3?0xba885c:0xa47351)
    if(log){
     face(ring(-len,0,0),roots[j],roots[i],0x805746)
     if(i<2||i>=7){
      const drift=v=>[v[0]-1,v[1]+size*2.6,v[2]]
      const a=drift(roots[i]),b=drift(roots[j]),c=drift(ends[j]),d=drift(ends[i])
      quad(a,b,c,d,i%2?0xd8e4ec:0xc0d3e1)
      quad(ends[i],d,c,ends[j],0x99afc4)
      if(i===7)quad(roots[i],a,d,ends[i],0xb0cadc)
      if(i===1)quad(roots[j],ends[j],c,b,0x93adc2)
     }
    }else if(i!==1&&i!==2){
     quad(ends[i],ends[j],caps[j],caps[i],0x9ab3c7)
     face(point(-2,len+6,-1),caps[i],caps[j],i%2?0xdde9ed:0xc8dbe6)
    }
   }
  }
  // Tapered stems with a fixed base and flexible tips.
  let start=xyz.length/3
  function stem(a,b,r,k){
   const l=[a[0]-r,a[1],a[2]],h=[a[0]+r,a[1],a[2]]
   face(l,h,b,k);face(h,l,b,k)
  }
  if(kind==='briar'||log){
   for(let i=0;i<(log?3:8);i++){
    const u=log?rand()*45-23:rand()*12-6,z=rand()*7-3
    const v=log?10:0,d=(rand()-.5)*39,top=v+(log?6:13)+rand()*11
    const fork=point(u+d*.52,(v+top)*.5,z+2)
    stem(point(u,v,z),point(u+d,top,z+4),1.1,bark[i%4])
    stem(fork,point(u+d*.45-5,top-1,z-4),.84,0x744634)
    if(!log&&i%2===0){
     const [bx,by,bz]=point(u+d*.45-5,top-1,z-4)
     for(let v=0;v<3;v++){
      const px=bx+Math.cos(v*2.1)*1.3,py=by+Math.sin(v*2.1)*1.5
      const rim=Array.from({length:6},(_,k)=>[px+Math.cos(k*1.047)*1.12,py+Math.sin(k*1.047)*.7,bz-Math.sin(k*1.047)*.95])
      for(let k=0;k<6;k++)face(rim[k],rim[(k+1)%6],[px,py+.3,bz+.3],k<3?0xbc4c35:0x852b26)
     }
    }
   }
  }
  if(log)start=xyz.length/3
  for(let j=0;j<3;j++){
   const u=(log?26:12)*(j===1?-1:1)+rand()*8,z=rand()*15
   for(let i=0;i<7;i++)stem(point(u+rand()*7,0,z+rand()*4),point(u+rand()*16-4,5+rand()*10,z+2),1.14,[0xb08955,0x856244,0x68574a][i%3])
  }
  if(wind)wind.ranges.push([start,xyz.length/3,4*size*size])
 }
}

// A split slab, a lower shoulder, five fragments and a drift. 160 faces per
// site, the same budget as four old boulders. Coordinates stay inside the
// existing rock footprint except for the ground-hugging snow skirt.
function winterCrag(face,x,y,r){
  let seed=1+Math.abs(x*997+y*43)
  const next=()=> (seed=seed*16807%2147483647)/2147483647
  next();next()
  const ridge=y< -1000,side=next()<.5?-1:1
  const shape=(Math.abs(x)+r)%3
  const h=r*(ridge?[1.73,.84,1.19][shape]+.22*next():.62+.4*next())
  const tones=[0x47556a,0x536376,0x677281,0x706f76,0x485c70]
  const snow=[0xc4d7e2,0xd4e4eb,0xe2ebec]
  function slab(offset,width,depth,height,n){
    const rings=[[],[],[],[],[]],angle=next()*.8
    const tilt=side*(.08+next()*.23)
    const fracture=next()*.36+.27
    for(let j=0;j<n;j++){
      const a=angle+2*Math.PI*(j+.24*next())/n
      const dx=width*Math.sin(a)*(.81+.18*next()),dz=depth*Math.cos(a)
      const crown=height*(.9+.09*next()+tilt*dx/width)
      const ledge=height*(fracture+.16*Math.cos(a)+.09*next())
      const lip=r*(.045+.17*next())
      const point=(scale,v,lean)=>[x+offset+dx*scale+lean*side*r,v,y/.8+dz*scale-v*.09]
      rings[0].push(point(1,-1,0))
      rings[1].push(point(.83+next()*.16,Math.min(ledge,crown*.79),.04))
      rings[2].push(point(.69+next()*.1,Math.min(ledge+.05*r,crown*.85),.02))
      rings[3].push(point(shape===0?.45:.68,crown,.08))
      rings[4].push(point(shape===0?.51:.73,crown+lip,.08))
    }
    const peak=[x+offset+side*r*.08,height+r*.12,y/.8-height*.09]
    for(let j=0;j<n;j++){
      const k=(j+1)%n,shade=Math.floor(next()*3)
      const layers=[tones[shade],next()<.3?0x9eafbf:0x647081,tones[shade+1],0x9bb5c9]
      for(let i=0;i<4;i++){
        const a=rings[i],b=rings[i+1]
        face(a[j],a[k],b[j],layers[i])
        face(b[j],a[k],b[k],layers[i])
      }
      face(rings[4][j],rings[4][k],peak,snow[Math.floor(next()*3)])
    }
  }
  slab(-side*r*.17,r*(shape===1?.81:.67),r*.81,h,8)
  slab(side*r*.45,r*.46,r*.57,h*(.24+.51*next()),6)
  function fan(cx,cz,w,d,height,n,palette){
    const pts=[]
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n
      pts.push([cx+w*Math.sin(a)*(.8+.2*next()),-.25,cz+d*Math.cos(a)])
    }
    for(let j=0;j<n;j++)face(pts[j],pts[(j+1)%n],[cx-w*.2,height,cz],palette[j%palette.length])
  }
  fan(x+side*r*.24,y/.8+r*.52,r*.86,r*.56,r*.24,9,[0xd7e4e9,0xcbdce6,0xbfcfdc])
  for(let i=0;i<5;i++){
    const a=(i-2)*.58+next()*.2,w=r*(.07+next()*.1)
    fan(x+.82*r*Math.sin(a),y/.8+.96*r*Math.cos(a),w,w*.78,w*.82,5,tones)
  }
}

// Small outcrops break up the transition beyond the walkable camp.
const rimSpurs=[[367,336,10],[383,350,18],[372,378,27],[346,390,16],
  [211,394,14],[187,392,22],[151,383,9],[49,400,27],[-84,389,19],
  [-97,381,8],[-230,390,25],[-360,388,22],[377,192,20],[367,176,10],
  [382,89,26],[373,-80,16],[-379,305,22],[-368,280,11],[-376,31,18]]

// Continuous rim in world X/Z. Each cross-section is shared by its two
// neighbours. Rock, snow and the outer cliff meet edge to edge rather than
// drawing intersecting shells at almost identical depths.
function winterRim(face,extended,decorate=false){
  let seed=7807,first,prev
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  // Move the skyline beyond the viewport. The central rings are low snow
  // saddles between outcrops, with a second wooded slope behind them.
  const bands=[-12,6,23,38,55,76,101,136,184,245,330,440,600,850]
  const colors=[0xcbdbe5,0xcadbe5,0xc6dbe7,0xd4e3e9,0xe2e9ec,0xd2dee7,
    0xb4cad9,0xb8cddc,0xc7d8e4,0xb2c7d8,0xa5bfd1,0x9ebacd,0xa0bcd1]
  function join(a,b){
    for(let j=0;j<bands.length-1;j++){
      const slope=(a[j+1][1]+b[j+1][1]-a[j][1]-b[j][1])/(2*(bands[j+1]-bands[j]))
      const ink=Math.abs(slope)>.85?0x64748a:Math.abs(slope)>.6?0x93a8be:colors[j]
      face(a[j],b[j],a[j+1],ink)
      face(a[j+1],b[j],b[j+1],ink)
    }
  }
  // Vegetation has a separate sequence so detailing cannot shift the terrain.
  let detail=9251
  const roll=()=> (detail=detail*16807%2147483647)/2147483647
  function dress(row){
    for(const j of [3,6,8,9,10,11]){
      const [x,h,z]=row[j]
      if(extended&&x< -354&&z< -475&&z> -1750)continue
      const south=z>485
      if(j===3||j===6){
        if(roll()<.37){
          const r=11+roll()*23
          winterCrag((a,b,c,k)=>{
            const lift=v=>[v[0],v[1]+h-r*.18,v[2]]
            face(lift(a),lift(b),lift(c),k)
          },x,z*.8,Math.round(r))
        }
        if(!south||j===3||roll()<.35)continue
      }
      const grove=Math.sin(x*.022+z*.019)+Math.sin(z*.061-x*.014)
      if(roll()>.58+.24*grove)continue
      const height=(south&&j<8?48:70)+roll()*(j<8?42:89)
      distantFir(face,x,h-4,z,height,roll,j>=10)
    }
  }
  function side(ax,az,bx,bz,count){
    for(let i=0;i<count;i++){
      const t=(i+(i?rand()*.4:0))/count
      const x=ax+(bx-ax)*t,z=az+(bz-az)*t
      const rise=Math.max(0,Math.sin(x*.033+z*.027)+.5*Math.cos(x*.052-z*.043))
      const bulge=rand()*12+8*Math.sin(x*.04-z*.064)
      const row=bands.map((d,j)=>{
        const offset=j?d+bulge+rand()*6:-16+bulge*.65
        const px=extended&&az===-1520&&bz===-1520&&x<0?x:x*(1+offset/378)
        const pz=z+(z+515)*offset/1005
        const high=rise*(j===3||j===4?26:10)
        const y=j===0?-2:j===1?1.8+rand()*3:j<6?6+high+rand()*7:
          15+9*Math.sin(px*.022+pz*.017)+6*Math.cos(pz*.037)+rand()*5
        return [px,y,pz]
      })
      if(!first)first=row
      if(prev)join(prev,row)
      if(decorate)dress(row)
      prev=row
    }
  }
  if(!extended||!west?.valley)side(-378,-1520,378,-1520,21)
  side(378,-1520,378,490,59)
  side(378,490,-378,490,23)
  if(extended&&west?.south)return
  side(-378,490,-378,extended?-488:-1520,extended?29:58)
  if(!extended)join(prev,first)
  else join(prev,prev.map(([x,y])=>[x,y,-488]))
}

// Distant firs retain individual drooping boughs and broken snow cover.
// Four triangles per branch, baked in the existing sector.
function distantFir(face,x,y,z,h,roll,far){
  const dark=far?0x4e6678:0x223f47,light=far?0xabc3d4:0xd2e3e9
  const lean=(roll()-.5)*.17,width=.18+roll()*.14,twist=roll()*6
  const point=(a,r,v)=>[x+h*(lean*v+r*Math.sin(a)),y+h*v,z+h*r*Math.cos(a)]
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2
    face(point(a,.037,0),point(a+Math.PI/2,.037,0),point(a,0,.88),0x534340)
  }
  for(let i=0;i<5;i++){
    const t=.17+i*.16
    for(let j=0;j<7;j++){
      const a=twist+j*2*Math.PI/7+i*2.15,r=width*(1-i*.175)*(.74+roll()*.46)
      const drop=.03+roll()*.09,peak=point(a,0,t+.22)
      const tip=point(a,r,t-drop)
      face(point(a-.72,r*.57,t+.04),tip,peak,dark)
      face(tip,point(a+.72,r*.57,t+.04),peak,dark)
      const snow=point(a,r*(.75+.18*roll()),t+.04-drop*.85)
      face(point(a-.67,r*.5,t+.08),snow,peak,light)
      face(snow,point(a+.67,r*.5,t+.08),peak,far?0x94afc5:0xb4cddb)
    }
  }
}

function forestPainter(T,xyz,rgb,wind,rand,recipes,getSeed,packed){
  let cursor=0
  function vertex(p,color){
    xyz[cursor]=p[0];rgb[cursor++]=color[0]
    xyz[cursor]=p[1];rgb[cursor++]=color[1]
    xyz[cursor]=p[2];rgb[cursor++]=color[2]
  }
  const paints=new Map()
  function face(a,b,c,ink){
    if(packed){
      let color=paints.get(ink)
      if(!color){
        color=new T.Color(ink).toArray().map(c=>Math.round(c*65535))
        paints.set(ink,color)
      }
      vertex(a,color);vertex(b,color);vertex(c,color)
      return
    }
    if(!paints.has(ink))paints.set(ink,new T.Color(ink))
    const {r,g,b:blue}=paints.get(ink)
    xyz.push(...a,...b,...c)
    for(let i=0;i<3;i++)rgb.push(r,g,blue)
  }
  const greens=[0x214348,0x254e50,0x335856,0x305055]
  const ice=[0xc0d7df,0xdce8ea,0xcadfe5,0xb5cad9]
  const deepFir=[0x152f38,0x193f42,0x234346,0x224850]
  const shadedSnow=[0x91afbe,0xb6cdd4,0x9fbcc8,0x87a2ba]
  function spruce(x,y,h){
    const startSeed=recipes&&getSeed()
    const first=(packed?cursor:xyz.length)/3
    let shelf
    const z=y/.8, lean=(rand()-.63)*.14, width=.22+.1*rand()
    const levels=5+Math.floor(rand()*3), twist=rand()*6
    // Count faces using the same random stream, without constructing vertices.
    if(recipes){
      let faces=6
      for(let i=0;i<levels;i++){
        const count=9-i%3
        for(let j=0;j<count;j++){
          rand();rand()
          const a=twist+j*2*Math.PI/count+i*2.41
          const cover=.78-.17*Math.sin(a)+.13*rand()
          faces+=rand()>.23+cover?4:8
        }
      }
      recipes.push([x,y,h,startSeed,true,faces])
      return
    }
    // Keep recipe counts and wind weights intact. Feather the forest edge.
    const grove=typeof west!=='undefined'&&west?.valley?
      Math.max(0,Math.min(1,(-1940-x)/200,(-1390-y)/160,(2550+y)/200)):0
    const dark=grove>Math.abs(Math.sin(x*3+y))*.84
    const needles=dark?deepFir:greens,caps=dark?shadedSnow:ice
    const point=(a,d,v)=>[x+h*(lean*v+Math.sin(a)*d),h*v,z+h*Math.cos(a)*d]
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3,b=a+Math.PI/3
      face(point(a,.034,0),point(b,.034,0),point(a,0,.88),0x543b32)
    }
    for(let i=0;i<levels;i++){
      const t=i/levels, height=.2+t*.79, span=width*(1-.79*t)*(1+grove*.19)
      const count=9-i%3
      for(let j=0;j<count;j++){
        const a=twist+j*2*Math.PI/count+i*2.41, arc=Math.PI/count
        const r=span*(.77+.35*rand()), drop=.03+.07*rand()
        const ink=needles[(j+i)%4]
        const high=point(a,0,Math.min(1.03,height+.22))
        const left=point(a-arc*1.4,r*.55,height+.026)
        const right=point(a+arc*1.4,r*.55,height+.026)
        const tip=point(a,r,height-drop)
        const under=point(a,r*.36,height-.058)
        face(left,tip,high,ink);face(tip,right,high,ink)
        face(under,tip,left,0x1c373d);face(under,right,tip,0x203d40)
        // Wind scours the exposed tips, leaving broken shelves on the lee side.
        const cover=.78-.17*Math.sin(a)+.13*rand()
        if(rand()>.23+cover)continue
        const cap=point(a,r*cover,height+.028-drop*cover)
        const start=point(a-arc*1.36,r*.52,height+.074)
        const end=point(a+arc*1.26,r*.49,height+.067)
        const ridge=point(a,r*.1,Math.min(1.04,height+.215))
        if(i===2&&(!shelf||cap[0]>shelf[0]))shelf=cap
        face(start,cap,ridge,caps[(j+i)%4]);face(cap,end,ridge,caps[(j+i+1)%4])
        const lip=point(a,r*cover,height-.006-drop*cover)
        face(start,lip,cap,0x8da8bd);face(cap,lip,end,0x96b3c5)
      }
    }
    if(wind){
      wind.ranges.push([first,(packed?cursor:xyz.length)/3,h])
      if(shelf)wind.tips.push([shelf[0],.8*shelf[2]-.6*shelf[1],shelf[1],Math.abs(x*7+y*13)%17])
    }
  }
  function outcrop(x,y,size){
    if(recipes){
      recipes.push([x,y,size,getSeed(),false,40])
      for(let j=0;j<18;j++)rand()
      return
    }
    const z=y/.8, angle=rand()*6, height=.48+rand()*.57
    const base=[],rim=[],cap=[]
    const top=[x-size*.14,size*(height+.13),z]
    for(let j=0;j<8;j++){
      const a=angle+j*Math.PI/4,r=size*(.82+rand()*.3)
      const dx=r*Math.sin(a),dz=.76*r*Math.cos(a)
      const v=size*(height-.17*rand()-.16*Math.sin(a))
      base.push([x+dx,-2,z+dz])
      rim.push([x+dx*.76-size*.12,v,z+dz*.72])
      cap.push([x+dx*.72-size*.14,v+size*.11,z+dz*.72])
    }
    for(let j=0;j<8;j++){
      const k=(j+1)%8
      face(base[j],base[k],rim[j],0x48566b)
      face(rim[j],base[k],rim[k],j%2?0x637384:0x526274)
      face(rim[j],rim[k],cap[j],0x91a8bc)
      face(cap[j],rim[k],cap[k],0xa9becc)
      face(cap[j],cap[k],top,ice[j%4])
    }
  }
  return {face,spruce,outcrop,written:()=>cursor}
}

// Independent batches keep whole trees together, including overhanging branches.
function forestSectors(recipes,sun){
  const groups=new Map()
  for(const item of recipes){
    const [x,y,h,,tree]=item
    const id='forest:'+Math.floor(x/320)+','+Math.floor(y/320)
    if(!groups.has(id))groups.set(id,{id,items:[],left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity})
    const b=groups.get(id)
    b.items.push(item)
    const r=(tree?.54:1.2)*h+16,high=(tree?1.05:1.35)*h
    // Include the shadow projected onto the ground and the wind displacement.
    const dx=-sun[0]/sun[1]*high,dy=-.8*sun[2]/sun[1]*high
    b.left=Math.min(b.left,x-r+Math.min(0,dx))
    b.right=Math.max(b.right,x+r+Math.max(0,dx))
    b.top=Math.min(b.top,y-r+Math.min(-.6*high,dy))
    b.bottom=Math.max(b.bottom,y+r+Math.max(0,dy))
  }
  return [...groups.values()]
}

function growForest(T,b,wind){
  const length=b.items.reduce((n,item)=>n+item[5]*9,0)
  const xyz=new Float32Array(length),rgb=new Uint16Array(length)
  const motion=wind?{ranges:[],tips:[]}:null
  let seed
  const paint=forestPainter(T,xyz,rgb,motion,()=> (seed=seed*16807%2147483647)/2147483647,null,null,true)
  for(const [x,y,h,start,tree] of b.items){
    seed=start
    if(tree)paint.spruce(x,y,h)
    else paint.outcrop(x,y,h)
  }
  if(paint.written()!==length)throw new Error('Forest face count mismatch')
  b.length=length
  b.position=xyz
  b.color=rgb
  if(motion){
    b.bend=forestWeights(xyz,motion.ranges)
    b.tips=motion.tips
  }
}
