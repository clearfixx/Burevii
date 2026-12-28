function expand(){
 s.storage??=[];s.found??=[]
 for(let [name,x,y,max,atk,armor,kind] of [['Вепр',-213,-232,88,12,3,'boar'],['Крижаний дух',259,-505,134,17,4,'spirit'],['Вартовий руїн',-209,-912,230,26,7,'knight']]){
 mobs.push({name,x,y,max,hp:max,atk,armor,kind,delay:16,i:0,cd:0,dir:1})
 }
}
const boxes=[{name:'Моя скриня',x:0,y:258,line:true,id:0},{x:-330,y:-292},{x:321,y:-570},{x:-312,y:-1015}]
boxes.forEach((b,i)=>Object.assign(b,{id:i,line:true}))
solids.push([-257,-320,58],...boxes.map(b=>[b.x,b.y,20]))
function findTarget(x,y){
 if(west&&D(x-digger.x,y-digger.y+28)<32)return digger
 return storyHit(x,y)||boxes.find(b=>D(x-b.x,y-b.y+12)<31)||people.find(p=>D(x-p.x,y-p.y+29)<38)||mobs.find(o=>!o.dead&&D(x-o.x,y-o.y+24)<47)||{x,y}
}
function interact(u){
 if(west&&u.role==='guide')return lakeRumor()
 if(west&&u===digger)return openPanel(digger.name,'<p>Ох, герою, важка це робота… Та комусь же треба її робити. Вхід у підземелля завалено. Приходь пізніше.</p>')
 if(u.story)return storyInteract(u)
 if(u.id===0)return vault()
 if(u.id){
 stop()
 if(s.found.includes(u.id))return say('Тут уже порожньо')
 s.found.push(u.id);s.gold+=25*u.id;save()
 return openPanel('Схованка · '+s.found.length+'/'+(boxes.length-1),'<p>Знайдено <b>'+25*u.id+' ◈</b>. Тепер у тебе '+s.gold+' ◈.</p><button onclick="hide()">Забрати й закрити</button>',false)
 }
 if(u.role==='smith')return smith()
 if(u.role==='shop')return shop()
 if(u.role==='heal')return openPanel('Рута · цілителька','<p>'+u.line+'</p><p>Здоров’я '+Math.ceil(hero.hp)+' / '+calc().hp+'</p><button onclick="hero.hp=calc().hp;hide();say(\'Здоров’я відновлено\')">Зцілитися безкоштовно</button>',true,'ruta')
 greet(u)
}
function row(o,text,fn,disabled=false){
 return '<div class="row stat"><span style="color:'+colors[o.q]+'">'+icon(o.weapon==='sword'?6:o.j,19)+' '+title(o)+' +'+o.n+'</span><button '+(disabled?'disabled':'')+' onclick="'+fn+'">'+text+'</button></div>'
}
function vault(){
 openPanel('Особиста скриня','<p><b>Сховище · '+s.storage.length+'/36</b></p>'+s.storage.map((o,i)=>row(o,'Забрати','moveItem('+i+',true)',s.bag.length>=12)).join('')+'<p><b>Рюкзак · '+s.bag.length+'/12</b></p>'+s.bag.map((o,i)=>row(o,'Покласти','moveItem('+i+',false)',s.storage.length>=36)).join('')+(!s.storage.length&&!s.bag.length?'<small>Обидва відділення порожні. Сюди можна покласти речі з рюкзака.</small>':''))
}
function moveItem(i,out){
 let a=out?s.storage:s.bag,b=out?s.bag:s.storage
 if(a[i]&&b.length<(out?12:36)){b.push(a.splice(i,1)[0]);save()}vault()
}
function smith(){
 openPanel('Данило · коваль','<p>Підсилю споряджену річ на одиницю. До трьох разів на кожну.</p><b>'+s.gold+' ◈</b>'+s.eq.map((o,i)=>o?row(o,(o.plus||0)>=3?'Межа':'+1 за '+(o.n*2)+' ◈','forge('+i+')',s.gold<o.n*2||o.plus>=3):'').join('')+(s.eq.some(Boolean)?'':'<p>Спочатку споряди річ з рюкзака.</p>'))
}
function forge(i){let o=s.eq[i];if(o&&s.gold>=o.n*2&&!(o.plus>=3)){s.gold-=o.n*2;o.plus=(o.plus||0)+1;o.n++;save()}smith()}
const stock=Array.from({length:6},(_,j)=>({j,n:5,q:0}))
if(crossing?.queue)stock.push({j:0,n:5,q:0,weapon:'sword'})
function shop(){
 openPanel('Лада · торговиця','<p>Монети <b>'+s.gold+' ◈</b> · Рюкзак '+s.bag.length+'/12</p><b>Купити</b>'+stock.map((o,i)=>row(o,'20 ◈','buy('+i+')',s.gold<20||s.bag.length>=12)).join('')+'<p><b>Продати з рюкзака</b></p>'+s.bag.map((o,i)=>row(o,'+'+3*o.n+' ◈','sell('+i+')')).join(''))
}
function buy(i){if(s.gold>=20&&s.bag.length<12){s.gold-=20;s.bag.push({...stock[i]});save()}shop()}
function sell(i){if(s.bag[i]){s.gold+=s.bag.splice(i,1)[0].n*3;save()}shop()}
function landmarks(){
 if(west&&D(hero.x-digger.x,hero.y-digger.y)<140)label('◇ '+digger.name,digger.x,digger.y-54,11,'#ffdf9f')
 for(let b of boxes){
 if(b.id&&D(hero.x-b.x,hero.y-b.y)>115)continue
 label(b.id?s.found.includes(b.id)?'Відкрито':'◇ Схованка':b.name,b.x,b.y-30,12,'#ffe098')
 }
}
function locationHint(){
 if(west&&hero.y< -1100&&hero.x< -354)return 'Хребет Вітрів'
 if(west&&D(hero.x-digger.x,hero.y-digger.y)<120)return 'Завал · торкнись старого'
 if(west&&D(hero.x-ashes[0],hero.y-ashes[1])<108)return 'Згарище · Незгасла пам’ять'
 if(west&&D(hero.x-bivouac[0],hero.y-bivouac[1])<100)return 'Покинутий табір'
 if(west&&hero.x< -354)return Math.abs(hero.y+755)<48?'Західна переправа':hero.y< -755?'Тиха варта':'Смерековий яр'
 if(hero.x< -125&&Math.abs(hero.y+290)<140)return 'Покинута хата'
 if(hero.x>85&&Math.abs(hero.y+505)<165)return 'Озеро Тиша'
 if(hero.x< -125&&Math.abs(hero.y+940)<160)return 'Руїни дозорної вежі'
 if(Math.abs(hero.y+755)<48)return 'Старий міст'
 return ''
}
// Walk around camp props and use the bridge when crossing the stream.
function blocked(x,y){
 return x<worldLeft(y)||x>354||y<worldTop(x)||y>365||(Math.abs(y+755)<35&&Math.abs(x-bridgeAt(x))>40)||solids.some(([a,b,r])=>D(x-a,y-b)<r+3)
}
function walkTo(dest){
 if(!dest)return
 let q=[{x:hero.x,y:hero.y}],seen=new Set(),end=null,best=Infinity
 for(let i=0;i<q.length&&i<7000;i++){
 let u=q[i],d=D(u.x-dest.x,u.y-dest.y)
 if(d<best){best=d;end=u}
 if(d<(dest.line?45:16))break
 for(let dx of [-16,0,16])for(let dy of [-16,0,16]){
 let x=u.x+dx,y=u.y+dy,key=Math.round(x)*3000+Math.round(y)
 if(seen.has(key))continue
 seen.add(key)
 if(!blocked(x,y)&&(!i||!blocked(x-dx/2,y-dy/2)))q.push({x,y,prev:u})
 }}
 let target=dest
 while(end?.prev){if(!end.prev.prev||!end.nextPoint||end.x-end.prev.x!==end.nextPoint.x-end.x||end.y-end.prev.y!==end.nextPoint.y-end.y)target={x:end.x,y:end.y,next:target};end.prev.nextPoint=end;end=end.prev}
 goal=target
}
