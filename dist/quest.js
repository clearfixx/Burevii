// CORE-06. The smith's book: story, clue, open dungeon, reward. Progress lives in the save as s.quests.book.
// 0 not started, 1 smith told his story, 2 trapper gave the clue and the entrance is open, 3 book found, 4 returned.
const book={level:10,gold:200,xp:.1}
const trapper={name:'Мирон',role:'hunter',x:-785,y:-582,line:true}
if(west){people.push(trapper);solids.push([trapper.x,trapper.y,26])}
const bookStage=()=>s.quests?.book||0
function setBook(stage){(s.quests??={}).book=stage;save()}
const dungeonOpen=()=>s.lv>=book.level&&bookStage()>=2
const bookReady=()=>s.lv>=book.level&&!bookStage()
const talk=(who,html,face='')=>openPanel(who,html,true,face)
const block=(name,text)=>'<div class="questBlock"><strong>⚑ '+name+'</strong>'+text+'</div>'

// The rubble that seals the entrance. Codex's gate frame stays, only the pile goes.
const rubble=[[sealedGate[0],sealedGate[1]+27,23],[sealedGate[0],sealedGate[1]-9,47]]
function clearRubble(){
 if(!westernLand||!dungeonOpen())return
 for(const [x,y,r] of rubble){
  const i=solids.findIndex(o=>o[0]===x&&o[1]===y&&o[2]===r)
  if(i>=0)solids.splice(i,1)
 }
 // The dark arch itself is still a wall.
 if(!solids.some(o=>o.arch))solids.push(Object.assign([sealedGate[0],sealedGate[1]-22,34],{arch:true}))
}

function smithTalk(){
 const forgeButton='<button class="sub" onclick="smith()">До кузні</button>',stage=bookStage()
 if(!westernLand||(!stage&&!bookReady())||stage===4)return smith()
 if(!stage)return talk('Данило','<p>Рука в тебе вже тверда. Є справа, яку я не кожному довірю.</p>'+
  '<p>Мій дід сорок зим записував у книгу все, що знав про залізо: скільки тримати в жару, чим гартувати, як кувати в лютий мороз. Батько дописав своє, я — своє.</p>'+
  '<p>Три ночі тому її вкрали. Просто з-під подушки. Замок цілий, собаки мовчали. Лишилися тільки сліди малих босих ніг, і вели вони до західного мосту.</p>'+
  '<button onclick="takeBook()">Я знайду твою книгу</button>'+forgeButton,'danylo')
 if(stage===3)return talk('Данило','<p>Вона! І дідів почерк, і моя пляма від олії на гартуванні… А я вже думав, що доведеться все згадувати самому.</p>'+
  '<button onclick="returnBook()">Віддати книгу</button>'+forgeButton,'danylo')
 talk('Данило',(stage===1?'<p>Запитай мисливця Мирона. Він ставить пастки за західним мостом, біля покинутих наметів, і бачить усе, що там ворушиться.</p>':
  '<p>Гоблін, кажеш? У підземеллі на південь від озера Тиша? Будь обережний. Рецепти я ще згадаю, а нового тебе не скую.</p>')+forgeButton,'danylo')
}
function takeBook(){
 if(!modal||!bookReady())return
 setBook(1)
 talk('Данило','<p>Запитай мисливця Мирона. Він ставить пастки за західним мостом, біля покинутих наметів. Якщо хтось і бачив злодія, то він.</p>'+
  block('Книга коваля','Знайди мисливця Мирона за західним мостом.')+
  '<button onclick="hide()">Уже йду</button><button class="sub" onclick="smith()">До кузні</button>','danylo')
}
function hunterTalk(){
 const stage=bookStage()
 if(stage===1&&s.lv>=book.level){
  setBook(2);clearRubble()
  return talk('Мирон · мисливець','<p>Малі босі сліди? Бачив я того босого. Гоблін, а під пахвою книга, більша за нього самого.</p>'+
   '<p>Петляв тут, щоб збити зі сліду, а тоді чкурнув назад на схід. На південь від озера Тиша є старе підземелля. Він пірнув туди в щілину між камінням. Вхід завалило, але дід Остапко вже котрий день його розкопує.</p>'+
   '<p>І ще одне. Уночі з-під землі чути рев. Гобліни так не ревуть.</p>'+
   block('Книга коваля','Іди до входу в підземелля на південь від озера Тиша.')+'<button onclick="hide()">Дякую, Мироне</button>','myron')
 }
 talk('Мирон · мисливець',stage===2?'<p>Підземелля на південь від озера Тиша. Дід Остапко біля входу. І не лізь туди, де ревуть.</p>':
  stage>=3?'<p>Чув, книга знайшлася. Гоблінів поменшало, а от ревіти під землею не перестали.</p>':
  '<p>Тихіше, тут усюди пастки. Шукаєш хутро — йди своєю дорогою. Шукаєш плітки — спершу скажи, про кого.</p>','myron')
}
function diggerTalk(){
 if(!dungeonOpen())return talk(digger.name,'<p>Ох, герою, важка це робота… Та комусь же треба її робити. Вхід у підземелля завалено. Приходь пізніше.</p>')
 talk(digger.name,'<p>Було важко, але я розкопав вхід. Тепер можеш зайти.</p><button onclick="hide();walkTo(gates().find(g=>g.to===2))">До входу</button><button class="sub" onclick="hide()">Ще не час</button>')
}
// The book lies in the thieves' den. The thief has to fall first.
function takeTome(){
 stop()
 if(mobs.some(o=>o.thief&&!o.dead))return say('Злодій не віддасть книгу без бою')
 if(bookStage()!==2)return
 setBook(3)
 openPanel('Книга коваля','<p>Важка, в обгорілій шкірі. На першій сторінці виведено: «Залізо пам’ятає руку». Сторінки з рецептами цілі, лише обкладинку хтось пробував на зуб.</p>'+block('Книга коваля','Віднеси книгу Данилові в Табір Вільних.')+'<button onclick="hide()">Забрати</button>',false)
}
function returnBook(){
 if(!modal||bookStage()!==3)return
 const xp=s.lv<rules.cap?Math.round(need()*book.xp):0
 // The stage and its reward go into the save together.
 s.quests.book=4;s.gold+=book.gold;gameSound?.cue('coin');gain(xp);save()
 talk('Данило','<p>Тримай. Це менше, ніж вона варта, але більше, ніж я відкладав на чорний день. А рецепти… Дай мені час їх перечитати. Щось путнє для тебе з них точно вийде.</p>'+
  '<b>Завдання виконано · +'+book.gold+' золота'+(xp?' · +'+xp+' досвіду':'')+'</b><button onclick="hide()">Бережи її</button>','danylo')
}
const tome={x:-265,y:-862,line:true,tome:true}
const tomeHere=()=>world.id===2&&bookStage()===2
function bookEntry(){
 const stage=bookStage(),inside=world.id===2
 if(!stage&&!bookReady())return null
 const smithNpc=inside?null:people.find(p=>p.role==='smith'),door=inside?gates()[0]:gates().find(g=>g.to===2)
 return ['Книга коваля',book.gold,...[
  ['Чутка','Коваль Данило в Таборі Вільних хоче з тобою поговорити.',smithNpc],
  ['Пошук','Розпитай мисливця Мирона за західним мостом, біля покинутих наметів.',inside?null:trapper],
  ['Підземелля',inside?'Знайди гобліна-злодія. Його лігво в західному коридорі.':'Дід Остапко розкопав вхід на південь від озера Тиша.',inside?tome:door],
  ['Повернення','Віднеси книгу Данилові в Табір Вільних.',inside?door:smithNpc],
  ['Виконано','Рецепти знову в кузні. Данило їх перечитує.',null]][stage]]
}
function questMarks(){
 if(west){
  if(D(hero.x-trapper.x,hero.y-trapper.y)<190)label((bookStage()===1?'! ':'➤ ')+trapper.name,trapper.x,trapper.y-55,13,'#ffe198')
  if(bookReady()||bookStage()===3)label(bookStage()?'✓':'!',-79,237-72,17,'#ffdc81')
 }
 if(tomeHere()){
  if(!render3d){c.fillStyle='#7a3f24';c.fillRect(tome.x-13,tome.y-9,26,18);c.fillStyle='#f0dcae';c.fillRect(tome.x-10,tome.y-6,20,12)}
  label('⚑ Книга коваля',tome.x,tome.y-32,12,'#ffdc81')
 }
 for(const m of mobs)if(m.raiser&&!m.dead&&m.chant>0&&D(hero.x-m.x,hero.y-m.y)<420)
  label('✦ Воскресіння · '+Math.ceil(rules.raise-m.chant)+' с',m.x,m.y-104,13,'#d7a6ff')
}
