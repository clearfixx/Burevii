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
function drawStrike(){
 const p=fury.pulse
 if(!p)return
 const t=(time-p.t)/.32
 if(t>=1){fury.pulse=null;return}
 c.save()
 c.globalAlpha=.9*(1-t)
 c.strokeStyle=p.circle?'#ffe09a':'#ff994d'
 c.lineWidth=p.circle?3:6
 c.beginPath()
 c.arc(p.x,p.y-12,p.circle?52+26*t:45+20*t,p.circle?0:p.angle-.65,p.circle?Math.PI*2:p.angle+.65)
 c.stroke()
 c.restore()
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
