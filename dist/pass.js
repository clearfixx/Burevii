// ART-03C/D. Coordinates here use the movement plane, y = .8 * world Z.
const riverY=-755
const ruinPiers=[[-264,-990,5],[-203,-990,5],[-291,-962,3],
  [-301,-933,2],[-283,-895,1],[-239,-862,1],[-163,-976,3],[-137,-949,2]]
const shoals=[[-224,-17,11],[-92,16,8],[101,-14,10],[247,17,13]]
// x, displacement, half-width. Keep level approaches at all three decks.
// Sample once per movement unit so path searches only need an array lookup.
const riverProfile=(()=>{
  const knots=[[-3120,18,43],[-2830,-52,26],[-2610,-18,53],[-2380,56,57],
    [-2170,-37,28],[-2080,-10,39],[-2010,0,35],[-1910,0,35],
    [-1750,51,26],[-1480,-71,57],[-1260,15,40],[-1100,29,23],
    [-920,-18,32],[-790,0,35],[-690,0,35],[-600,9,26],
    [-461,50,49],[-320,31,36],[-216,-9,41],[-143,-7,27],
    [-50,0,35],[50,0,35],[129,-24,27],[260,22,49],[440,-38,25]]
  const samples=[]
  for(let i=1;i<knots.length;i++){
    const [a,b,c]=knots[i-1],[d,e,f]=knots[i]
    for(let x=a;x<d;x++){
      const t=(x-a)/(d-a),u=t*t*(3-2*t)
      samples.push({y:riverY+b+(e-b)*u,half:c+(f-c)*u})
    }
  }
  return samples
})()
function riverSection(x){
  return riverProfile[Math.min(riverProfile.length-1,Math.max(0,Math.round(x)+3120))]
}
function channelWidth(x,side){
  return riverSection(x).half
}

// Rapids sit in the narrows. Keep stones inside the unwalkable channel.
const rapids=[[-2680,-.26,11],[-2657,.41,8],[-2180,.18,12],[-1745,.34,9],
  [-1723,-.43,7],[-1140,-.23,10],[-919,.45,9],[-618,-.38,9],
  [-601,.21,8],[-571,-.32,6],[-368,.44,11],[-344,-.12,8],[155,.36,9]]
const bankSpurs=[[-2550,1,12],[-2330,-1,15],[-1810,-1,9],[-1480,1,13],
  [-1300,-1,10],[-975,1,12],[-842,-1,9],[-533,1,12],[-455,-1,15],
  [-291,1,11],[-185,-1,9],[208,-1,12],[317,1,10]]
function riverStones(){
  const left=west?.left??-354
  const rocks=shoals.slice()
  for(const [x,f,r] of rapids)if(x>=left)rocks.push([x,f*riverSection(x).half,r])
  for(const [x,side,r] of bankSpurs)if(x>=left){
    for(const [dx,size] of [[-1.4,.49],[0,1],[1.2,.62],[2.15,.32]]){
      const a=x+dx*r,b=size*r
      rocks.push([a,side*(riverSection(a).half-b*1.22-2),b])
    }
  }
  return rocks
}

// Layer broken ice shelves over the snow texture, with a blue submerged lip.
function paintShelf(ctx,x,side,length,depth,rand){
  const points=[]
  for(let i=0;i<=6;i++){
    const a=x+length*i/6,b=riverSection(a)
    const y=b.y-riverY+side*b.half
    points.push([a,y-side*depth*(.68+rand()*.32)*[.12,.73,.92,1,.95,.81,.06][i]])
  }
  for(let i=6;i>=0;i--){
    const a=points[i][0],b=riverSection(a)
    points.push([a,b.y-riverY+side*b.half*1.04])
  }
  for(const [offset,color] of [[5,'#173d5366'],[2.6,'#78b4c2'],[0,'#c0dce5'],[-1.5,'#e6eef0']]){
    ctx.beginPath()
    for(const [a,b] of points)ctx.lineTo(a,b-side*offset)
    ctx.closePath();ctx.fillStyle=color;ctx.fill()
  }
}

// Bake all broad strokes and foam into the existing world-space snow map.
function paintRiver(ctx,wash){
  let seed=4013
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  ctx.save()
  ctx.translate(0,riverY)
  function band(width,color){
    ctx.beginPath()
    for(const side of [-1,1])for(let i=0;i<=(west?.ford?890:west?440:220);i++){
      const x=(west?.ford?-1340:west?-440:0)+side*((west?.ford?1780:west?880:440)-i*4)
      ctx.lineTo(x,riverSection(x).y-riverY+side*channelWidth(x,side)*width)
    }
    ctx.closePath();ctx.fillStyle=color;ctx.fill()
  }
  function streak(x,y,w,h,color){
    ctx.fillStyle=color;ctx.beginPath()
    const edge=dx=>riverSection(x+dx).y-riverY+y*riverSection(x+dx).half/riverSection(x).half
    ctx.moveTo(x-w,edge(-w));ctx.lineTo(x-w*.2,edge(-w*.2)-h)
    ctx.lineTo(x+w,edge(w)-h*.36);ctx.lineTo(x+w*.19,edge(w*.19)+h*.5)
    ctx.closePath();ctx.fill()
  }
  band(1.23,'#97b5c6');band(1.13,'#e5eff0')
  band(1.035,'#7daab7');band(.97,'#6095a4')
  band(.86,'#417c8b');band(.66,'#356675')
  for(let i=0;i<180;i++){
    const x=rand()*(west?.ford?3560:west?1760:880)-(west?.ford?3120:west?1320:440),y=(rand()-.5)*riverSection(x).half*1.6
    streak(x,y,4+rand()*44,1+rand()*4,i%2?'#1c43533b':'#90c2c631')
  }
  for(const side of [-1,1])for(let i=0;i<130;i++){
    const x=rand()*(west?.ford?3560:west?1760:880)-(west?.ford?3120:west?1320:440),y=side*channelWidth(x,side)
    streak(x,y+side*4,5+rand()*16,1+rand()*5,i%3?'#f5f6ee':'#cadce6')
    streak(x,y*.87,3+rand()*11,.6+rand()*1.3,'#c1e2dfaf')
  }
  for(const [start,side] of [[-2740,1],[-2430,-1],[-2150,1],[-1620,-1],[-1370,1],
    [-1030,-1],[-890,1],[-575,-1],[-496,1],[-402,-1],[-269,1],[179,1],[264,-1]]){
    if(start<(west?.left??-354)-30)continue
    let x=start
    for(let i=0;i<3;i++){
      const span=20+rand()*19
      paintShelf(ctx,x,side,span,riverSection(x).half*(.19+.15*rand()),rand)
      x+=span+1+rand()*5
    }
  }
  for(const [x,y,r] of [...riverStones(),[48,0,7],[-48,0,7]]){
    streak(x+2,y,r*1.45,r*1.8,'#14354170')
    if(r<6)continue
    for(let i=0;i<36;i++){
      const t=rand(), side=i%2?1:-1
      const a=x-r+t*r*4,b=y+side*r*(.55+.43*Math.sin(t*Math.PI)+rand()*.36)
      if(Math.abs(b)>riverSection(a).half-3)continue
      streak(a,b,
        1.5+rand()*6,rand()*2+.4,'#d6f1e9aa')
    }
  }
  for(const [x] of worlds[0].river.crossings)wash(x+6,0,94,48,'#162c42',.79,0)
  ctx.restore()
}

// A thin animated highlight layer, clipped away from the deck and rocks.
const glintRocks=riverStones()
function riverGlints(ctx,t){
  ctx.save()
  const radius=W/Z*.5+20||420
  for(let tile=Math.round((cx-radius)/840);tile<=Math.round((cx+radius)/840);tile++)for(let i=0;i<84;i++){
    const x=((i*137+t*(10+i%8))%840)-420+840*tile
    if(Math.abs(x-cx)>radius||world.river.crossings.some(([a])=>Math.abs(x-a)<78))continue
    const y=riverSection(x).half*.58*Math.sin(i*4.7)+1.2*Math.sin(t*1.6+i)
    if((x< -80&&x> -208&&y>1)||Math.abs(x)<78||glintRocks.some(([a,b,r])=>Math.abs(x-a)<r+15&&Math.abs(y-b)<r+8))continue
    const w=4+8*(.5+.5*Math.sin(t*1.3+i))
    ctx.globalAlpha=.09+.23*(.5+.5*Math.cos(i+t*1.7))
    ctx.fillStyle='#d0f1e6';ctx.beginPath()
    ctx.moveTo(x-w,y+riverSection(x-w).y);ctx.lineTo(x+w,y+riverSection(x+w).y-.7)
    ctx.lineTo(x+1,y+riverSection(x+1).y+1);ctx.fill()
  }
  // Short foam trails widen and dissolve downstream of each submerged sill.
  ctx.fillStyle='#e4fff9'
  for(const [a,f,r] of rapids){
    if(a<(west?.left??-354)||Math.abs(a-cx)>radius+50)continue
    for(let i=0;i<12;i++){
      const u=(i*.37+t*(.56+.04*(i%4)))%1
      const x=a+r*(.8+3*u),bank=riverSection(x)
      const d=f*bank.half+(i%2?1:-1)*r*(.74+.28*Math.sin(i+u*4)+.4*u)
      if(Math.abs(d)>bank.half-4)continue
      const w=2+u*5
      ctx.globalAlpha=.64*Math.sin(Math.PI*u)
      ctx.beginPath();ctx.moveTo(x,bank.y+d)
      ctx.lineTo(x+w,riverSection(x+w).y+d-.6)
      ctx.lineTo(x+1,bank.y+d+1.6);ctx.fill()
    }
  }
  ctx.restore()
}

function bridgeDistance(x){
  let distance=Math.abs(x)
  if(west)distance=Math.min(distance,Math.abs(x-west.bridge))
  if(west?.ford)distance=Math.min(distance,Math.abs(x-west.ford))
  return distance
}

function buildPass(land,group,mesh,gem,box,pipe){
  let seed=712
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const timber=[0x664331,0x80553c,0x73503e,0x936446]
  const stone=[0x59667a,0x747e8b,0x636f80,0x83909b]
  const dark=0x402e29, snow=0xe1ebed, iron=0x334150
  const block=(parent,color,...args)=>mesh(parent,box,color,...args)
  // Only the Canvas bake needs explicit ordering of overlapping long faces.
  const layer=(object,order)=>{object.userData.bakeOrder=order;return object}
  const house=group(land,crossing.hut[0],0,crossing.hut[1]/.8)
  house.rotation.y=.18
  fieldstone(house,mesh,box,false)
  homesteadSupplies(group(house,-34,1,50),group,mesh,gem,box,pipe,'wood')
  homesteadSupplies(group(house,33,1,49),group,mesh,gem,box,pipe,'barrel')
  block(house,stone[0],0,4,0,104,9,81)
  block(house,dark,0,29,0,100,41,76)
  for(let i=0;i<7;i++){
    block(house,timber[i%4],0,11+i*6,0,104+rand()*6,5.6,80)
    block(house,dark,0,11+i*6,40.2,82+rand()*12,.6,.6)
  }
  for(let side of [-1,1]){
    block(house,dark,side*47,30,41,6,48,6)
    layer(block(house,0x926748,side*32,59,43,4,38,4),80).rotation.z=side*.88
    layer(block(house,0x51372c,side*17,28,44,4,43,5),27)
    layer(block(house,dark,side*31,29,42,20,24,4),22)
    layer(block(house,0xffbb61,side*31,30,44.3,14,16,1),35)
    layer(block(house,dark,side*31,30,45,2,19,1.4),49)
    layer(block(house,dark,side*31,30,45,16,2,1.5),49)
    layer(block(house,snow,side*31,18,45,23,2.5,7),66)
    for(let i=0;i<6;i++)block(house,timber[(i+1)%4],0,51+i*5,side*39,90-i*14,5,3)
    // Split roof planes into courses so the snowline can break at the eaves.
    const roof=group(house,0,87,0)
    roof.rotation.z=-side*.605
    layer(block(roof,dark,side*38,0,0,78,6,108),0)
    for(let i=0;i<9;i++){
      const z=-48+i*12
      layer(block(roof,timber[(i+1)%4],side*39,3,z,76+rand()*4,2.2,11.8),160)
    }
    roofDrift(roof,side,false,mesh)
    layer(block(roof,timber[1],side*38,-1,55,82,7,6),460)
    layer(block(roof,snow,side*36,4,55,76,3,6),490)
  }
  layer(mesh(house,pipe,snow,0,93,0,5,112,5),390).rotation.x=Math.PI/2
  for(let i=0;i<6;i++)layer(block(house,stone[i%4],-29,72+i*7,-13,16+rand(),7,17),520)
  layer(block(house,iron,-29,114,-13,21,5,21),540)
  layer(block(house,snow,-29,117,-13,19,2,19),550)
  layer(block(house,0x292732,-29,118,-13,12,2,12),560)
  layer(block(house,timber[2],0,46,49,38,4,17),92).rotation.x=.16
  layer(block(house,snow,0,49,49,36,3,16),93).rotation.x=.16
  layer(block(house,dark,0,23,43,26,42,4),20)
  for(let i=-2;i<=2;i++)layer(block(house,timber[(i+2)%4],i*4,22,46,3.8,36,3),38)
  for(let y of [11,34])layer(block(house,iron,-4,y,48,13,2,2),55)
  layer(block(house,0xc19853,7,20,48,2.5,3,2),56)
  for(let i=0;i<3;i++)layer(block(house,timber[i],0,5-i*1.6,50+i*6,29+i*3,4,7),58)

  // Old gate with a deep arch, staggered courses and a broken perimeter.
  for(const [x,y,n] of ruinPiers){
    const wall=group(land,x,0,y/.8)
    if(n<5)wall.rotation.y=rand()*1.4-.7
    for(let i=0;i<n;i++){
      block(wall,stone[(i+n)%4],0,6+i*12,0,24+rand()*4,11.6,23).rotation.y=rand()*.11-.055
      if(i%2===0)block(wall,0x465166,rand()*9-5,6+i*12,11.7,1.5,11.6,1)
    }
    if(n===5)block(wall,stone[1],0,60,0,32,7,29)
    else gem(wall,snow,-2,n*12,0,17,4,15)
    for(let i=0;i<4;i++)gem(wall,stone[i],rand()*40-20,2,rand()*29-14,5+rand()*6,5,7)
  }
  for(let i=-6;i<=6;i++){
    const angle=i*Math.PI/13
    const arch=group(land,-233.5+30.5*Math.sin(angle),62+30.5*Math.cos(angle),-990/.8)
    arch.rotation.z=-angle
    block(arch,stone[(i+6)%4],0,0,0,8.1,i?18:24,24)
    if(Math.abs(i)<5)gem(arch,snow,0,i?10:13,0,6,3+rand()*2,14)
  }

  // Each span has its own seed. Extending the map must not change earlier spans.
  function span(x,style){
    let state=3571+Math.abs(x)
    const roll=()=> (state=state*16807%2147483647)/2147483647
    const deck=group(land,x,0,riverY/.8)
    deck.name='crossing-'+style
    const stonework=style==='ridge',rope=style==='ford'
    const wood=rope?[0x554940,0x776554,0x635448]:stonework?[0x563b31,0x68483a,0x755445]:[0x815641,0x956a4d,0x724937]
    const n=rope?13:stonework?15:17,step=130/n
    layer(block(deck,dark,0,4,0,88,5,130),-350)
    for(let i=0;i<n;i++){
      const z=(i-(n-1)/2)*step,h=9.4+roll()*.38
      const plank=group(deck,roll()*2-1,0,z)
      plank.rotation.y=(roll()-.5)*.012
      block(plank,wood[Math.floor(roll()*3)],0,h-2.5,0,92+roll()*5,5,step-.55)
      for(const side of [-1,1]){
        const grain=layer(block(plank,roll()<.43?0x937052:0x594034,side*(3+roll()*32),h+.06,
          (roll()-.5)*step*.65,4+roll()*18,.16,.26+roll()*.38),8)
        grain.rotation.y=(roll()-.5)*.13
        if(roll()<.54)layer(gem(plank,snow,side*40,h+.24,0,4+roll()*9,1.15,step*.64),12)
      }
    }
    for(const side of [-1,1]){
      const edge=side*48,count=rope?2:stonework?4:3,dz=120/count
      layer(block(deck,dark,edge,8,0,6,7,128),90)
      for(let j=0;j<=count;j++){
        const z=j*dz-60,end=j===0||j===count
        const top=(rope?27:stonework?42:35)+(end?4:0)+roll()*2
        const post=group(deck,edge,0,z)
        post.rotation.z=side*.018
        if(end||stonework&&j===2){
          for(let k=0;k<(stonework?3:1);k++){
            const base=layer(gem(post,stone[(k+j)%4],side*4,3+k*7,0,12-k,6,11-k),100+k)
            base.rotation.y=(roll()-.5)*.16
          }
          if(stonework)layer(gem(post,snow,side*6,21,0,8,2.7,8),130)
        }
        layer(mesh(post,pipe,wood[0],0,top/2,0,4,top,4),170)
        const tie=rope||!stonework&&end
        for(let k=0;k<(tie?3:1);k++)
          layer(block(post,tie?[0x967044,0xc09b63,0x765235][k]:iron,0,(rope?20:29)+k*1.65,0,9,
            tie?1.55:3.6,9),180).rotation.y=k*.15
        layer(gem(post,snow,0,top,0,5+roll(),2.5,5),190)
        if(j===count)continue
        if(rope){
          for(let k=0;k<5;k++){
            const y=t=>21-6*Math.sin(t*Math.PI/5)
            const rise=y(k+1)-y(k)
            layer(block(deck,0xb28c59,edge,(y(k)+y(k+1))/2,z+(k+.5)*dz/5,
              2.3,2.3,Math.hypot(dz/5,rise)+.55),140).rotation.x=-Math.atan2(rise,dz/5)
          }
        }else{
          layer(block(deck,wood[2],edge,29,z+dz/2,5,5,dz+1),140)
          if(stonework)layer(block(deck,wood[1],edge,20,z+dz/2,4,4,Math.hypot(dz,17)),120).rotation.x=(j%2?1:-1)*Math.atan2(17,dz)
          const len=dz*(.48+roll()*.46)
          layer(block(deck,snow,edge,32.3,z+len/2+2,5.3,2.3,len),160)
        }
      }
    }
    return deck
  }
  const deck=span(0,'old')
  if(west)span(west.bridge,'ridge')
  if(west?.ford)span(west.ford,'ford')
  for(const [x,y,r] of riverStones()){
    const z=(y+riverSection(x).y-riverY)/.8
    const h=r*(.38+.37*rand()),angle=rand()*1.6-.8
    gem(deck,stone[Math.floor(rand()*3)],x,1,z,r,h,r*.78).rotation.y=angle
    if(r>7)gem(deck,snow,x-1,h*.77,z-.5,r*.79,h*.31,r*.59).rotation.y=angle
  }
}

// A continuous snow sheet with a rolled lip. Baked with the rest of the terrain.
function roofDrift(roof,side,abandoned,mesh){
  const positions=[],rows=[]
  for(let i=0;i<=14;i++){
    const z=-53+i*106/14
    const wave=Math.sin(i*1.73+side)+.6*Math.cos(i*.84)
    const length=(abandoned?61:side>0?68:73)+wave*4-(abandoned&&i>=7&&i<=9?20:0)
    rows.push([[-side,8,z],[side*32,9+wave,z],
      [side*(length-4),8+wave*.8,z],[side*length,6+wave*.6,z],[side*(length+1),4.5,z]])
  }
  function tri(a,b,c){positions.push(...a,...(side>0?b:c),...(side>0?c:b))}
  for(let i=1;i<rows.length;i++)for(let j=1;j<5;j++){
    const a=rows[i-1],b=rows[i]
    tri(a[j-1],b[j-1],a[j]);tri(a[j],b[j-1],b[j])
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  mesh(roof,geo,side>0?0xc5d7e2:0xe4e9e7,0,0,0,1,1,1).userData.bakeOrder=320
}

function fieldstone(house,mesh,box,abandoned){
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const block=mesh(house,box,[0x51596a,0x707480,0x666978,0x596370][(i+(side+1))%4],
        side*(20+i*9.4),abandoned?1:4,abandoned?44:41,9+Math.sin(i*4),9+i%3,8)
      block.rotation.z=.08*Math.sin(i*3.4+side)
      block.userData.bakeOrder=15
    }
  }
}
