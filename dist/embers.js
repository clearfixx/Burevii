// WORLD-01D. A session-only quest. No inventory slot or save migration.
const hearth={x:ashes[0],y:ashes[1]+14,line:true,story:true}
const letter={x:bivouac[0]+35,y:bivouac[1]+13,line:true,story:true}
let embers='new'
function storyTarget(){
 if(!west||embers==='done')return null
 if(embers==='search')return letter
 if(embers==='return')return hearth
 return D(hero.x-letter.x,hero.y-letter.y)<125?letter:hearth
}
function storyHit(x,y){
 if(!west||embers==='done')return
 if(D(x-hearth.x,y-hearth.y+49)<40)return hearth
 if(embers!=='return'&&D(x-letter.x,y-letter.y)<24)return letter
}
function storyMarker(g){
 const target=storyTarget()
 if(!target)return
 if(target===letter){
   g.save();g.translate(letter.x,letter.y);g.rotate(-.24)
   g.fillStyle='#78523c';g.fillRect(-9,-6,19,15)
   g.fillStyle='#ffe2a6';g.fillRect(-8,-6,16,12)
   g.fillStyle='#84462b';g.fillRect(-5,-3,9,1);g.fillRect(-5,0,6,1)
   g.fillStyle='#a13825';g.fillRect(2,1,4,4)
   g.restore()
 }
 const y=target.y-(target===hearth?85:16)
 label(embers==='return'?'◆':'!',target.x,y,16,'#ffdc81')
}
function returningToGuide(){
 return west&&hunt.won&&!hunt.paid&&!hero.dead&&!modal&&embers!=='search'&&embers!=='return'
}
function storyHint(){
 if(returningToGuide())return 'До Остапа · Табір Вільних'
 const u=storyTarget()
 if(!u||hero.dead||modal)return ''
 const near=D(u.x-hero.x,u.y-hero.y)<125
 if(!near&&embers==='new')return ''
 return near?(u===letter?'Підняти лист':'Поговорити з привидом'):
   (u===letter?'До наметів ↓':'До згарища ↑')
}
function followStory(){
 if(returningToGuide()){stop();walkTo(people.find(p=>p.role==='guide'));return}
 const u=storyTarget()
 if(!u||modal||hero.dead)return
 crossing.paused=false
 stop()
 if(D(u.x-hero.x,u.y-hero.y)<57)storyInteract(u)
 else walkTo(u)
}
function storyInteract(u){
 stop()
 if(!west||hero.dead||embers==='done'||D(hero.x-u.x,hero.y-u.y)>=57)return
 const go='<button onclick="hide();followStory()">Прокласти шлях</button><button class="sub" onclick="hide()">Піду сам</button>'
 if(u===letter){
   if(embers==='return')return
   embers='return'
   openPanel('Лист під каменем','<p>На мокрому папері ще видно кілька рядків.</p><p>«Тату, ми з мамою перейшли міст. Уранці рушаємо з валкою до Табору Вільних. Я забрала твою сопілку. Коли повернешся, навчи мене дограти ту пісню. Марта»</p><b>Віднеси лист до згарища за західним мостом.</b><p>'+go+'</p>')
 }else if(embers==='return'){
   openPanel('Незгасла пам’ять','<p>«Ці кривенькі літери я впізнаю й заплющеними очима. То вони вибралися… А я все стою тут і слухаю, чи не покличе вона мене з-під балок».</p><p>Привид простягає руку.</p><button onclick="finishEmbers()">Передати лист</button>')
 }else{
   embers='search'
   openPanel('Незгасла пам’ять','<p>«Коли зайнявся дах, я вивів дружину й доньку надвір. А тоді почув, як мала кличе мене з хати. Повернувся…»</p><p>«За мостом стояли намети. Може, там хтось бачив мою Марту?»</p><b>Оглянь згасле багаття на півдні.</b><p>'+go+'</p>')
 }
}
function finishEmbers(){
 if(!west||!modal||embers!=='return'||hero.dead||D(hearth.x-hero.x,hearth.y-hero.y)>=57)return
 embers='done'
 s.gold+=50;gameSound?.cue('coin')
 openPanel('Незгасла пам’ять','<p>Привид насвистує кілька нот. Вітер підхоплює мелодію, і постать зникає. На камені біля порога лишився гаманець.</p><b>Завдання виконано · +50 золота</b><p><button onclick="hide()">Далі</button></p>')
}
