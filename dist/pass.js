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
  for(const [x,y,r] of [...shoals,[48,0,7],[-48,0,7]]){
    for(let i=0;i<36;i++){
      const t=rand(), side=i%2?1:-1
      streak(x-r+t*r*4,y+side*r*(.55+.43*Math.sin(t*Math.PI)+rand()*.36),
        1.5+rand()*6,rand()*2+.4,'#d6f1e9aa')
    }
  }
  wash(6,0,94,48,'#162c42',.79,0)
  ctx.restore()
}

// A thin animated highlight layer, clipped away from the deck and rocks.
function riverGlints(ctx,t){
  ctx.save()
  const radius=W/Z*.5+20||420
  for(let tile=Math.round((cx-radius)/840);tile<=Math.round((cx+radius)/840);tile++)for(let i=0;i<84;i++){
    const x=((i*137+t*(10+i%8))%840)-420+840*tile
    if(Math.abs(x-cx)>radius||world.river.crossings.some(([a])=>Math.abs(x-a)<78))continue
    const y=riverSection(x).half*.58*Math.sin(i*4.7)+1.2*Math.sin(t*1.6+i)
    if((x< -80&&x> -208&&y>1)||Math.abs(x)<78||shoals.some(([a,b,r])=>Math.abs(x-a)<r+15&&Math.abs(y-b)<r+8))continue
    const w=4+8*(.5+.5*Math.sin(t*1.3+i))
    ctx.globalAlpha=.09+.23*(.5+.5*Math.cos(i+t*1.7))
    ctx.fillStyle='#d0f1e6';ctx.beginPath()
    ctx.moveTo(x-w,y+riverSection(x-w).y);ctx.lineTo(x+w,y+riverSection(x+w).y-.7)
    ctx.lineTo(x+1,y+riverSection(x+1).y+1);ctx.fill()
  }
  ctx.restore()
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
  for(let i=0;i<7;i++)block(house,stone[i%4],(i-3)*15,5,0,14.8,10+rand()*2,84)
  block(house,dark,0,29,0,100,41,76)
  for(let i=0;i<7;i++){
    block(house,timber[i%4],0,11+i*6,0,104+rand()*6,5.6,80)
    block(house,dark,0,11+i*6,40.2,82+rand()*12,.6,.6)
  }
  for(let side of [-1,1]){
    block(house,dark,side*47,30,41,6,48,6)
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
      const z=-48+i*12,len=side===1?62+rand()*11:73+rand()*5
      layer(block(roof,timber[i%4],side*39,3,z,78,2.2,11.8),160)
      layer(block(roof,i%3?snow:0xd4e2ea,side*len/2,5,z,len,4+rand()*3,12.3),320)
    }
    layer(block(roof,timber[1],side*38,-1,55,82,7,6),460)
    layer(block(roof,snow,side*36,4,55,76,3,6),490)
  }
  layer(mesh(house,pipe,snow,0,93,0,5,112,5),390).rotation.x=Math.PI/2
  for(let i=0;i<6;i++)layer(block(house,stone[i%4],-29,72+i*7,-13,16+rand(),7,17),520)
  layer(block(house,iron,-29,114,-13,21,5,21),540)
  layer(block(house,snow,-29,117,-13,19,2,19),550)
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

  const deck=group(land,0,0,riverY/.8)
  for(let side of [-1,1]){
    layer(block(deck,dark,side*34,4,0,10,8,133),-350)
    for(let j=-2;j<=2;j++){
      const post=group(deck,side*46,0,j*30)
      post.rotation.z=rand()*.09-.045
      layer(mesh(post,pipe,timber[1],0,19,0,4,40,4),170)
      layer(mesh(post,pipe,iron,0,31,0,4.4,3.6,4.4),180)
      layer(gem(post,snow,0,39,0,5,2.5,5),190)
      if(j!==2){
        layer(block(deck,timber[2],side*46,29,j*30+15,4,4,31),140)
        if(j!==side)layer(block(deck,snow,side*46,31.5,j*30+13,4,2,23),160)
      }
    }
  }
  for(let i=-8;i<=8;i++){
    const z=i*7.6
    block(deck,timber[(i+8)%4],rand()*2-1,7,z,92+rand()*4,5,7.35)
    layer(block(deck,dark,rand()*40-20,9.6,z+rand()*4-2,12+rand()*29,.3,.55),8)
    if(i%3)layer(block(deck,snow,(i%2?1:-1)*39,10,z,6+rand()*8,1.4,7),12)
  }
  if(west){
    const second=deck.clone()
    second.position.x=west.bridge
    land.add(second)
    if(west.ford){const third=deck.clone();third.position.x=west.ford;land.add(third)}
  }
  for(const [x,y,r] of shoals){
    gem(deck,stone[0],x,1,(y+riverSection(x).y-riverY)/.8,r,r*.7,r*.8)
    gem(deck,snow,x-1,r*.53,(y+riverSection(x).y-riverY)/.8,r*.75,r*.27,r*.6)
  }
}
