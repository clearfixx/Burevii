const people=[
 {name:'Рута',role:'heal',x:-82,y:126,line:'Здоров був, мандрівнику! Сідай до вогню, поки не змерз.'},
 {name:'Остап',role:'guide',x:86,y:140,line:'Вітаю на перевалі, друже. Біля нашого вогню завжди є місце для своїх.'}
]
people.push({name:'Данило',role:'smith',x:-79,y:237,line:true},{name:'Лада',role:'shop',x:79,y:237,line:true})
const tents=[[-138,40,.54], [138,40,-.55],[-139,244,1.99]]
const solids=[[0,158,27],[137,241,47],...tents.map(([x,y])=>[x,y,45]),...people.map(u=>[u.x,u.y,26]),[-108,-341,25],[108,-341,25]]
function greet(u){openPanel(u.name,'<p>'+u.line+'</p><button onclick="hide()">Вітаю!</button>',false)}
function routes(){
 if(hero.dead||modal)return
 openPanel('Крижаний перевал','<small>Обери напрямок руху. Дотик до землі зупинить автоматичний перехід.</small>'+[['Табір Вільних','Лікування · коваль · торгівля · сховище'],['Північна стежка','Іклан · легкий бій'],['Вовча улоговина','Сивогрив і двоє вовків'],['Крижана брама','Вартовий · смертельна загроза'],['Покинута хата','Вепр'],['Озеро Тиша','Крижаний дух'],['Старий міст','Переправа на північ'],['Руїни дозорної вежі','Вартовий руїн']].map(([name,info],i)=>'<p><button style="width:100%" class="sub" onclick="travel('+i+')">'+name+'<br><small>'+info+'</small></button></p>').join(''))
}
function travel(i){hide();{walkTo([{x:0,y:80},mobs[0],mobs[2],mobs[1],{x:-177,y:-250},{x:195,y:-478},{x:0,y:-755},{x:-153,y:-901}][i])}}
let alertPack=false
function patrol(dt){
 let pack=mobs.filter(o=>o.pack),near=pack.some(o=>!o.dead&&D(hero.x-o.x,hero.y-o.y)<155)
 if(hero.y> -285||hero.y< -865)alertPack=false
 else if(near)alertPack=true
 else if(!pack.some(o=>!o.dead&&D(hero.x-o.x,hero.y-o.y)<260))alertPack=false
 for(let [i,u] of pack.entries()){
 if(u.dead)continue
 let t=time*.49
 let dx=-95+120*Math.sin(t)+[0,-52,52][i]-u.x,dy=-565+60*Math.cos(t)+[0,47,47][i]-u.y
 if(alertPack){
  dx=hero.x-u.x;dy=hero.y-u.y
  let dist=D(dx,dy),k=Math.max(0,dist-51)/(dist||1)
  dx*=k;dy*=k
  for(let other of pack)if(other!==u&&!other.dead){
   let x=u.x-other.x,y=u.y-other.y,d=D(x,y)
   if(d<45){dx+=x*(45-d)/(d||1);dy+=y*(45-d)/(d||1)}
  }
 }
 let len=D(dx,dy),speed=alertPack?89:65
 let step=Math.min(len,dt*speed)
 u.walk=len>.15
 if(u.walk){
  u.x+=dx*step/len;u.y+=dy*step/len;u.heading=Math.atan2(dx,dy/.8)
  u.stride=(u.stride||i*2)+D(dx,dy/.8)*step/len*(u.leader?.09:.125)
  u.gait=Math.min(1,step/(dt*46||1))
 }
 if(!alertPack)u.hp=Math.min(u.max,u.hp+dt*5)
 }
}
function drawCamp(){
 if(hero.y< -345)return
 if(!render3d){for(let [x,y] of tents){poly('#984c31',x-43,y,x,y-67,x+43,y);poly('#392630',x-14,y,x,y-38,x+14,y)}
 oval(0,158,24,12,'#cd742c');poly('#ffb633',-13,158,3,119,15,158);c.fillStyle='#805432';c.fillRect(98,211,79,40);for(let x of [110,159])oval(x,249,12,12,'#34271e')}
 for(let p of people){if(!render3d){oval(p.x,p.y-20,16,23,'#254158');oval(p.x,p.y-42,12,12,'#c68861')}
 label((west&&p.role==='guide'&&!hunt.paid?(hunt.won?'◆ ':'? '):'◇ ')+p.name,p.x,p.y-55,13,'#ffe198')}
 for(let i=0;i<12;i++)oval(Math.sin(i*17+time)*12,151-(time*31+i*13)%51,1.6,2,'#ffb332')
}

// WORLD-01G. Proof is the victory, independent of where the charm is stored.
const hunt={won:false,paid:false}
function lakeRumor(){
 const speak=html=>openPanel('Остап',html,true,'ostap')
 if(hunt.paid)return speak('<p>Тепер і я маю що розказати біля вогню. А ти бережи себе на льоду.</p>')
 if(hunt.won)return speak(
   '<p>То був ти! Ми аж тут чули, як тріснула крига. Забирай винагороду, а «Око завірюхи» лиши собі.</p><button onclick="claimHunt()">Отримати 60 золотих</button>')
 const line=crossing.tempest?
   'Чуєш, як вітер гуде в соснах? Сьогодні він може вийти на лід. Якщо побачиш звичайного духа, перевір озеро знову після його відродження.':
   'Удень я бачив там лише крижаного духа. А якось увечері, коли завірюха замела наші сліди, над льодом спалахнула золота корона.'
 speak('<p>'+line+'</p>'+
   '<div class="questBlock"><strong>◆ Корона на льоду</strong>Шукай Вінець Бурі на <b>озері Тиша</b> під час вечірньої завірюхи. Кажуть, він носить оберіг «Око завірюхи».</div>'+
   '<p>Здолай його й повернися до мене за 60 золотими.</p><button onclick="travel(5)">До озера Тиша</button>')
}
function claimHunt(){
 if(!west||!hunt.won||hunt.paid)return
 hunt.paid=true
 s.gold+=60
 hide()
 say('Корона на льоду · +60 золотих')
}
