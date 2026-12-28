// WORLD-01C. Local coordinates are x, height, z. Map y = .8*z.
const ashes=[-737,-1001],bivouac=[-747,-512]
function registerRemains(){
 const [x,y]=ashes
 for(const side of [-1,1]){
   for(let i=-2;i<=2;i++)solids.push([x+side*65,y+i*20,11])
   solids.push([x+side*48,y+42,13])
 }
 for(let i=-2;i<=2;i++)solids.push([x+i*23,y-43,13])
 const [a,b]=bivouac
 solids.push([a,b,21],[a-62,b-26,28],[a+60,b-30,26])
}
function buildRemains(T,land,group,mesh,gem,box,pipe){
 const at=([x,y])=>group(land,x,0,y/.8)
 const branch=new T.CylinderGeometry(.85,1,1,5,1,true)
 const coal=0x2e2730,heart=0x915030,wood=0x604032
 function pole(p,a,b,r,k){
   const start=new T.Vector3(...a),end=new T.Vector3(...b)
   const axis=end.clone().sub(start),mid=start.lerp(end,.5)
   const rod=mesh(p,r<2.5?branch:pipe,k,mid.x,mid.y,mid.z,r,axis.length(),r)
   rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
 }
 function spit(p,full){
   const h=full?54:33
   for(const d of [-1,1]){
     for(const f of [-1,1])pole(p,[d*25,0,f*12],[d*25,h+6,-f*2],2.1,wood)
     mesh(p,pipe,0xb68b59,d*25,h-4,0,3.3,5,3.3)
   }
   pole(p,[-33,h,0],[35,h,0],1.9,0x392f2b)
   pole(p,[35,h,0],[35,h-10,0],1.7,wood)
   pole(p,[35,h-10,0],[43,h-10,0],1.8,wood)
   if(full){
     gem(p,0xc86b32,-3,h,0,15,9,9)
     gem(p,0xf49e48,-4,h+4,3,12,5,7)
     for(const x of [-10,-2,6])mesh(p,pipe,0x6b351e,x,h,0,8.7,1.5,8.7).rotation.z=Math.PI/2
   }
 }
 spit(at([0,158]),true)
 const house=at(ashes)
 mesh(house,box,0x544749,0,1,0,131,2,103)
 for(let i=0;i<12;i++){
   const x=-55+i*10
   mesh(house,box,i%3?0x513c37:coal,x,2,0,9,2,96-i%4*4)
 }
 const wall=[0x666474,0x7e7b7e,0x504e5a,0x776961]
 for(const d of [-1,1]){
   for(let i=0;i<9;i++){
     const x=-60+15*i
     if(d<0||Math.abs(x)>26)mesh(house,box,wall[i%4],x,7,d*52,14,12+i%4,13).rotation.y=.08*Math.sin(i)
     if(i<7)mesh(house,box,wall[(i+1)%4],65*d,7,-42+i*14,13,13,13).rotation.y=.09*Math.cos(i)
   }
   for(let i=0;i<(d<0?6:3);i++)pole(house,[63*d,17+i*7,-55],[63*d,17+i*7,49-i*11],4,i%2?0x49302a:coal)
 }
 for(let i=0;i<6;i++)pole(house,[-65,17+i*7,-52],[58-i*6,17+i*7,-52],4,i%3?coal:0x5b3429)
 for(const [x,z,h] of [[-63,-51,83],[-63,50,45],[63,-51,55],[63,50,23],[0,-51,96]]){
   pole(house,[x,10,z],[x+3,h,z],5,coal)
   pole(house,[x-3,h-13,z],[x+2,h+6,z],2,heart)
 }
 pole(house,[-72,73,-53],[1,103,-53],5,coal)
 pole(house,[1,103,-53],[49,69,-49],5,0x55332a)
 pole(house,[-63,62,-40],[-25,7,25],5,coal)
 pole(house,[64,45,-50],[29,7,11],4,wood)
 for(let i=0;i<10;i++)gem(house,i%3?coal:heart,28+i*2,6,18+6*Math.sin(i*4),7,5,6)
 const camp=at(bivouac)
 gem(camp,0x423d43,0,1,0,24,2,21)
 for(let i=0;i<13;i++)gem(camp,wall[i%4],22*Math.cos(i*.49),4,19*Math.sin(i*.49),6,5,5)
 for(let i=0;i<6;i++)pole(camp,[-12,4,i*4-10],[13,5,9-i*3],2.8,i%2?coal:0x777274)
 spit(camp,false)
 for(const d of [-1,1]){
   const tent=group(camp,d*61,0,-35)
   tent.rotation.y=-d*.34
   const h=d<0?40:22
   for(const z of [-26,26])for(const f of [-1,1])
     pole(tent,[f*26,1,z],[0,z<0?h+7:h-7,z],1.8,wood)
   pole(tent,[0,h+4,-29],[0,h-10,30],2,wood)
   for(const f of [-1,1])for(let i=0;i<7;i++){
     if(f===d&&(d<0?[1,2,3,6]:[0,4,5]).includes(i))continue
     const height=h-3-i*2.2,len=23+5*Math.sin(i*4+d*2+f)
     const flap=mesh(tent,box,i%2?0x87664b:0x987958,f*len/2,height/2+1,i*8-24,Math.hypot(len,height),2,8.4)
     flap.rotation.z=-f*Math.atan2(height,len)
   }
   gem(tent,0xcad5dc,12,3,20,19,4,8)
 }
 for(const [x,y] of [[-652,-546],[-535,-686],[-809,-588],[-830,-932],[-584,-904],[-683,-849],[-357,-620],[-161,-509],[122,-616],[169,-952],[-214,-160],[97,53],[-901,-607],[-966,-1020]]){
   const p=at([x,y])
   for(let i=0;i<7;i++){
     const a=i*2.4+x,h=12+7*Math.sin(i+y),dx=15*Math.cos(a),dz=11*Math.sin(a)
     pole(p,[0,1,0],[dx,h,dz],1.15,wood)
     pole(p,[dx*.54,h*.54,dz*.54],[dx*.52+4,h+2,dz],.72,0x845441)
     if(i%2)gem(p,0xa33727,dx,h,dz,2,2,2)
   }
   gem(p,0xd8e4e5,-3,3,2,9,4,6)
 }
}

function haunting(g,t){
 const [x,y]=ashes
 if(Math.abs(cx-x)>W/(2*Z)+115||Math.abs(cam-y)>H*.55/Z+200)return
 if(stillAir)t=0
 g.save();g.translate(x,y)
 function mist(x,y,r,ink){
   const glow=g.createRadialGradient(x,y,0,x,y,r)
   glow.addColorStop(0,ink);glow.addColorStop(1,'transparent')
   g.fillStyle=glow;g.fillRect(x-r,y-r,2*r,2*r)
 }
 for(const [a,b] of [[37,12],[-56,-30],[-15,-53]]){
   mist(a,b,26,'#ff631980')
   for(let i=0;i<8;i++){
     g.globalAlpha=.68+.29*Math.sin(t*3+i)
     g.fillStyle=i%3?'#ff612a':'#ffcc66'
     g.fillRect(a+9*Math.sin(i*7),b+4*Math.cos(i*4),3,1.6)
     const u=(t*.22+i/8)%1
     g.globalAlpha=.67*(1-u)
     mist(a+u*26+6*Math.sin(t+u*8),b-u*90,10+u*24,'#948d8a')
   }
   g.globalAlpha=1
 }
 if(embers==='done'){g.restore();return}
 // A house spirit, independent of the enemy list and loot table.
 g.translate(6*Math.sin(t*.69),-5+3*Math.sin(t*1.7))
 mist(0,-24,40,'#87efff80')
 const gown=g.createLinearGradient(0,-49,0,7)
 gown.addColorStop(0,'#e1ffffed');gown.addColorStop(.65,'#72cadcb5');gown.addColorStop(1,'#86eeff00')
 g.fillStyle=gown;g.beginPath()
 g.moveTo(-7,-41);g.lineTo(-14,-35);g.lineTo(-21,-10);g.lineTo(-11,-24)
 g.quadraticCurveTo(-8,-4,-20,6);g.lineTo(-7,-4);g.lineTo(-4,5);g.lineTo(2,-8);g.lineTo(8,6);g.lineTo(10,-26);g.lineTo(19,-12)
 g.lineTo(13,-36);g.lineTo(7,-41);g.closePath();g.fill()
 g.beginPath();g.ellipse(0,-46,9,12,0,0,7);g.fill()
 g.strokeStyle='#34708185';g.lineWidth=2;g.beginPath();g.moveTo(-6,-36);g.lineTo(0,-28);g.lineTo(8,-36);g.moveTo(0,-28);g.lineTo(-3,-9);g.stroke()
 g.fillStyle='#39596c';g.beginPath();g.ellipse(0,-45,6,8,0,0,7);g.fill()
 g.fillStyle='#ceffff';g.fillRect(-4,-46,3,1.5);g.fillRect(1,-46,3,1.5)
 g.restore()
}
