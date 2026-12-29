// A technique modifies the next melee swing, sharing its timing and target.
const fury={value:0,queued:null,pulse:null}
const techniques={
 cleave:{cost:30,factor:2.3},
 whirl:{cost:45,factor:1.45}
}
function chooseStrike(id){
 if(!crossing?.queue||crossing.menuOpen||modal||hero.dead||crossing.paused)return
 if(!techniques[id]||fury.value<techniques[id].cost)return
 if(!mobs.some(o=>!o.dead&&D(o.x-hero.x,o.y-hero.y)<70))return
 fury.queued=fury.queued===id?null:id
}
function barbarianStrike(target,a){
 const id=fury.queued,move=techniques[id]
 if(move){
   gameSound?.cue(id)
   fury.value-=move.cost
   fury.queued=null
   fury.pulse={x:hero.x,y:hero.y,t:time,angle:Math.atan2(target.y-hero.y,target.x-hero.x),circle:id==='whirl'}
 }else if(crossing?.queue)fury.value=Math.min(100,fury.value+15)
 const victims=id==='whirl'?[...mobs.filter(o=>o!==target&&!o.dead&&D(o.x-hero.x,o.y-hero.y)<78),target]:[target]
 for(const enemy of victims){
   if(enemy.dodge&&rand()*100<enemy.dodge){miss(hero,enemy);continue}
   const cr=rand()*100<a.crit
   const n=Math.max(1,Math.round(strikeDamage(a,enemy,cr)*(move?.factor??1)))
   hit(hero,enemy,n,cr)
   const heal=Math.min(hero.pool||0,n*a.leech/100)
   hero.pool=(hero.pool||0)-heal
   hero.hp=Math.min(a.hp,hero.hp+heal)
 }
}
// Contact belongs to the damage event, not to the victim's next animation frame.
// No random samples here: the same combat seed must yield the same fight and loot.
function meleeContact(a,b,crit,blocked){
 const big=b.kind==='bear'||b.kind==='troll'||b.raiser
 return {
   x:b.x,y:b.y,angle:a.angle,height:big?31:b.kind==='goblin'?17:22,
   style:blocked?'guard':crit?'critical':b===hero?'wound':'cut',
   fall:!b.hp&&b!==hero?(b.kind==='spirit'?'frost':b.raiser?'arcane':world.halls?'dust':'snow'):null
 }
}
function drawContacts(){
 if(!fx.length)return
 c.save()
 c.lineCap='round'
 let count=0
 for(let i=fx.length-1;i>=0&&count<12;i--){
   const f=fx[i],p=f.contact
   if(!p||Math.abs(p.x-cx)>W/Z*.5+90||Math.abs(p.y-cam)>H/Z*.55+120)continue
   const age=.8-f.t,guard=p.style==='guard',crit=p.style==='critical'
   const duration=guard?.32:crit?.29:.19
   if(age>=duration&&!p.fall)continue
   count++
   if(age<duration){
     const u=age/duration,t=stillAir?.32:u
     const tint=guard?'#88def4':crit?'#ffb144':p.style==='wound'?'#fc8264':'#f4dfb9'
     c.save()
     c.globalAlpha=1-u*u
     c.translate(p.x,p.y-p.height);c.rotate(p.angle)
     if(guard){
       // A concave brace on the incoming side, with a second steel edge.
       for(const d of [0,5]){
         c.lineWidth=d?2:4;c.strokeStyle=d?'#e3fbff':tint
         c.beginPath();c.arc(5,0,23+d+4*t,2.26,4.02);c.stroke()
       }
     }else{
       const reach=crit?28:16
       c.rotate(-.64)
       c.beginPath();c.moveTo(-reach*(1-t),0);c.lineTo(0,-3);c.lineTo(reach*(.65+t),0);c.lineTo(0,2);c.closePath()
       c.fillStyle=tint;c.fill()
       if(crit)line('#fff2b2',3,-4,-14,2,0,6,15)
     }
     if(!stillAir){
       const n=crit?9:guard?6:4
       for(let j=0;j<n;j++){
         const a=(guard?Math.PI:0)+(j/(n-1)-.5)*2.7
         const r=7+(1-(1-t)**2)*(14+(j*7)%13+(crit?13:0))
         const dx=Math.cos(a),dy=Math.sin(a),tail=(1-t)*(j%2?6:10)
         line(j%2?tint:'#fff3db',j%3?1.6:2.4,dx*r,dy*r,dx*(r-tail),dy*(r-tail))
       }
     }
     c.restore()
   }
   if(!p.fall||stillAir||age<.24)continue
   const t=(age-.24)/.56
   const shade={snow:'#c0d8ee',dust:'#c5a487',arcane:'#ca98f2',frost:'#91e1fa'}[p.fall]
   const rise=p.fall==='arcane'||p.fall==='frost'
   c.globalAlpha=.76*(1-t)
   for(let j=0;j<9;j++){
     const a=j*2.4,r=(9+28*t)*(1+j%3*.2)
     const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r*.48
     if(rise)line(shade,2,x,y-42*t,x+2,y-42*t-7*(1-t))
     else oval(x,y-11*Math.sin(Math.PI*t),3+3*t,1.7+2*t,shade)
   }
 }
 c.restore()
}
// Two curved edges meet at the tip and tail. No textures or per-frame particles.
function bladeTrail(radius,tip,span,width,color){
 c.beginPath()
 c.arc(0,0,radius,tip-span,tip)
 for(let i=1;i<=14;i++){
   const u=i/14,a=tip-span*u
   const r=radius-width*4*u*(1-u)*(1.45-u)
   c.lineTo(r*Math.cos(a),r*Math.sin(a))
 }
 c.closePath()
 c.fillStyle=color
 c.fill()
}
function drawStrike(){
 const p=fury.pulse
 if(p){
   const age=(time-p.t)/(p.circle?.38:.32)
   if(age>=1)fury.pulse=null
   else{
     const t=stillAir?.32:age,ease=1-(1-t)**2
     const opacity=.94*(1-age*age)
     c.save()
     c.translate(p.x,p.y-14)
     c.scale(1,.8)
     // Undo the projected Y scale before aiming along a diagonal.
     const aim=Math.atan2(Math.sin(p.angle)/.8,Math.cos(p.angle))
     const radius=p.circle?59+19*ease:46+21*ease
     const span=p.circle?2.45:1.52
     const tip=aim+(p.circle?4.9*ease:.48+.65*ease)
     for(let j=0;j<(p.circle?2:1);j++){
       const a=tip+j*Math.PI
       c.globalAlpha=opacity*.78
       bladeTrail(radius,a,span,p.circle?9:14,p.circle?'#277b9a':'#b64c24')
       c.globalAlpha=opacity
       bladeTrail(radius-1,a,span*.94,p.circle?5:8,p.circle?'#8ddfea':'#ffb557')
       bladeTrail(radius-1,a-.06,span*.66,2.6,p.circle?'#e7fbff':'#fff1bb')
       bladeTrail(radius-15,a-.26,span*.72,2.4,p.circle?'#91d2e3':'#ffc46b')
       if(!stillAir){
         for(let i=0;i<5;i++){
           const theta=a-span*(.14+i*.17)
           const r=radius+3+(6+i%3*6)*t
           const x=Math.cos(theta),y=Math.sin(theta)
           const length=(1-t)*(i%2?5:10)
           const dx=p.circle?-y:x,dy=p.circle?x:y
           line(p.circle?'#cbf6ff':'#ffd279',1.8,r*x,r*y,r*x+dx*length,r*y+dy*length)
         }
       }
     }
     c.restore()
   }
 }
 // Keep hits and parries visible over the blade.
 drawContacts()
}
function showTechniques(){
 const visible=!crossing.paused&&!hero.dead&&mobs.some(o=>!o.dead&&D(o.x-hero.x,o.y-hero.y)<70)
 $('techniques').hidden=!visible
 if(visible){
   const meter=$('rageCount')
   if(meter.lastValue!==fury.value){
     meter.lastValue=fury.value
     meter.textContent='Лють '+fury.value
     meter.style.setProperty('--fill',fury.value+'%')
   }
   for(const id of ['cleave','whirl']){
     const button=$(id)
     const ready=fury.value>=techniques[id].cost,selected=fury.queued===id
     if(button.disabled!==!ready)button.disabled=!ready
     if(button.selectedMove!==selected){
       button.selectedMove=selected
       button.setAttribute?.('aria-pressed',String(selected))
     }
   }
 }
 return visible
}
