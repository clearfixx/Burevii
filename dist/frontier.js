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
 if(tomeHere()&&D(x-tome.x,y-tome.y)<34)return tome
 return gates().find(g=>D(x-g.x,y-g.y+12)<36)||storyHit(x,y)||boxes.find(b=>D(x-b.x,y-b.y+12)<31)||people.find(p=>D(x-p.x,y-p.y+29)<38)||mobs.find(o=>!o.dead&&D(x-o.x,y-o.y+24)<47)||{x,y}
}
const boxGold=b=>b.gold||25*b.id
const foundHere=()=>boxes.filter(b=>b.id&&s.found.includes(b.id)).length
function interact(u){
 if(u.to!==undefined){stop();return gatePanel(u)}
 if(west&&u.role==='guide')return lakeRumor()
 if(west&&u===digger)return diggerTalk()
 if(u.role==='hunter')return hunterTalk()
 if(u.tome)return takeTome()
 if(u.story)return storyInteract(u)
 if(u.id===0){gameSound?.cue('chest');return vault()}
 if(u.id){
 stop()
 if(s.found.includes(u.id))return say('Тут уже порожньо')
 s.found.push(u.id);s.gold+=boxGold(u);save()
 gameSound?.cue('chest');gameSound?.cue('coin',.47)
 return openPanel('Схованка · '+foundHere()+'/'+boxes.filter(b=>b.id).length,'<p>Знайдено <b>'+boxGold(u)+' '+coinArt()+'</b>. Тепер у тебе '+s.gold+' '+coinArt()+'.</p><button onclick="hide()">Забрати й закрити</button>',false)
 }
 if(u.role==='smith')return smithTalk()
 if(u.role==='shop')return shop()
 if(u.role==='heal')return openPanel('Рута · цілителька','<p>'+u.line+'</p><p>Здоров’я '+Math.ceil(hero.hp)+' / '+calc().hp+'</p><button onclick="hero.hp=calc().hp;hide();say(\'Здоров’я відновлено\')">Зцілитися безкоштовно</button>',true,'ruta')
 greet(u)
}
// Camp services share the original slot indices and currencies.
const stock=Array.from({length:6},(_,j)=>({j,n:5,q:0}))
if(crossing?.queue)stock.push({j:0,n:5,q:0,weapon:'sword'})
const services={
 buy:['Лада','lada','Купити'],sell:['Лада','lada','Продати'],
 forge:['Данило','danylo','Підсилити'],
 store:['Особиста скриня','','Покласти'],takeOut:['Особиста скриня','','Забрати']
}
let offer=null,saleRows=new Map(),salePage=0
function sellFromRow(i,page){
 if(page!==salePage)return
 const row=saleRows.get(i)
 if(!modal||hero.dead||!row||row.item!==s.bag[i]||!quickLoss(row.item))return
 offer={mode:'sell',i,o:row.item,price:row.price,group:row.group,scroll:$('panel').scrollTop}
 acceptOffer()
}
function serviceSource(mode){
 return mode==='buy'?stock:mode==='forge'?s.eq:mode==='takeOut'?s.storage:s.bag
}
// Resale value uses the original drop, never the currently selected difficulty.
function resale(o){
 const extra=Math.max(0,(o.ilvl||0)-(o.level||1))
 const base=3*Math.min(o.n,10)+Math.max(0,o.n-10)*.95
 const premium=Math.max(0,gearLevel(o)-1)*o.q*.12
 const fresh=Math.round((base+premium)*(1+extra*.058))
 return Math.max(1,fresh-Math.min(repairCost(o),Math.round(fresh*(o.wear||0)/150)))
}
function quote(mode,o){
 const price=mode==='forge'?forgePrice(o):mode==='buy'?buyPrice(o):mode==='sell'?resale(o):0
 let reason=''
 if(mode==='sell'&&!inCamp())reason='Лише в таборі'
 else if(mode==='sell'&&o.protected)reason='Під захистом'
 else if(mode==='forge'&&o.plus>=forgeCap(o))reason='Досягнуто межі'
 else if((mode==='buy'||mode==='takeOut')&&s.bag.length>=36)reason='Рюкзак повний'
 else if(mode==='store'&&s.storage.length>=36)reason='Сховище повне'
 else if(mode!=='sell'&&s.gold<price)reason='Бракує '+(price-s.gold)+' зол.'
 return {price,reason}
}
function coins(n){
 return '<span class="coinSum">'+coinArt()+n+'<span class="coinUnit"> зол.</span></span>'
}
function temper(o){
 const level=o.plus||0,cap=forgeCap(o)
 return '<span class="temper">'+Array.from({length:cap},(_,k)=>'<i aria-hidden="true" class="'+(level>k?'hot':'')+'"></i>').join('')+' '+level+'/'+cap+'</span>'
}
function servicePanel(mode,content){
 saleRows.clear()
 const [name,portrait]=services[mode]
 const vault=!portrait,forge=mode==='forge'
 const status='<div class="purse">'+coins(s.gold)+'<small>Рюкзак '+s.bag.length+'/36</small>'+
   (vault?'<small>Скриня '+s.storage.length+'/36</small>':'')+'</div>'
 const heading=vault?'':forge?'Кузня':'Крамниця'
 openPanel(name,'<section class="service '+mode+'"><header><strong>'+heading+'</strong>'+status+'</header>'+content+'</section>',true,portrait)
}
function merchandise(o,detail){
 return '<div class="wares" style="--tier:'+colors[o.q]+'">'+gearArt(o,48)+
  '<div>'+title(o)+' +'+o.n+conditionBar(o,true)+'<small>'+detail+'</small></div></div>'
}
const merchantGroups=['Усе','Зброя','Захист','Аксесуари']
function merchantGroup(o){return o.j===0?1:o.j===4?3:2}
function browseService(mode,notice='',scroll=0,group=0){
 offer=null
 if(mode==='store'||mode==='takeOut')return showVault(vaultPage,notice)
 if(mode==='buy')refreshWares()
 if(mode==='forge')return forgeBench(notice,scroll)
 const tabs=['buy','sell']
 const nav='<div class="gearTabs">'+tabs.map(key=>'<button aria-pressed="'+(mode===key)+'" onclick="browseService(\''+key+'\')">'+services[key][2]+'</button>').join('')+'</div>'
 const quick=new Map(),page=++salePage
 const hint=mode==='sell'?'<p class="saleHint">Лише рюкзак. Торкнися речі для огляду або «Продати» для швидкого продажу.</p>':''
 const source=serviceSource(mode)
 const filters=!source.length?'':'<div class="tradeFilters">'+merchantGroups.map((label,k)=>
   `<button class="sub" aria-pressed="${group===k}" onclick="browseService('${mode}','',0,${k})">${label}</button>`).join('')+'</div>'
 const rows=source.map((o,i)=>{
   if(!o||group&&merchantGroup(o)!==group)return ''
   const {price,reason}=quote(mode,o)
   const info=tiers[o.q]+' · '+slots[o.j]
   const action=price?coins((mode==='sell'?'+':'')+price):services[mode][2]
   if(mode==='sell'&&!reason&&quickLoss(o)){
     quick.set(i,{item:o,price,group})
     return `<div class="saleLine"><button class="stockRow sub" onclick="viewOffer('sell',${i},${group})">${merchandise(o,info)}</button>
       <button class="sub sellNow" onclick="sellFromRow(${i},${page})">Продати<span>${action}</span></button></div>`
   }
   return `<button class="stockRow sub" onclick="viewOffer('${mode}',${i},${group})">${merchandise(o,info)}
     <span>${action}<small>${reason||'Перегляд ›'}</small></span></button>`
 }).join('')
 const empty=source.length?'У цій категорії немає речей.':'Рюкзак порожній.'
 const feedback=notice?'<div class="receipt" role="status">'+notice+'</div>':''
 servicePanel(mode,nav+hint+filters+feedback+(rows||'<p>'+empty+'</p>'))
 saleRows=quick
 $('panel').scrollTop=scroll
}
function shop(){browseService('buy')}
function smith(){browseService('forge')}
// Sorted views retain source indices for the shared offer confirmation.
let vaultPage=0
function vaultRows(source){
 return source.map((o,i)=>({o,i})).sort((a,b)=>b.o.q-a.o.q||b.o.n-a.o.n)
}
function vaultGrid(mode,rows,moved){
 const action=services[mode][2]
 const cells=rows.map(({o,i})=>{
   const label=(o.protected?'Під захистом · ':'')+action+' · '+tiers[o.q]+' · '+title(o)+' +'+o.n
   return `<button class="sub${o===moved?' arrived':''}" aria-label="${label}" title="${label}"
    style="--quality:${colors[o.q]}" onclick="viewOffer('${mode}',${i})">
    ${gearArt(o,38)}<small>+${o.n}</small></button>`
 })
 return '<div class="satchel vaultGrid">'+cells.join('')+'<div aria-hidden="true"></div>'.repeat(Math.max(0,12-cells.length))+'</div>'
}
function showVault(page=0,notice='',moved=null){
 offer=null
 const stored=vaultRows(s.storage)
 const index=moved?stored.findIndex(row=>row.o===moved):-1
 vaultPage=Math.min(Math.max(0,index<0?page:Math.floor(index/12)),Math.max(0,Math.ceil(stored.length/12)-1))
 const tabs=[0,1,2].map(n=>`<button class="sub" aria-label="Сторінка ${n+1}" aria-pressed="${n===vaultPage}"
   ${n&&stored.length<=n*12?'disabled':''} onclick="showVault(${n})">${['I','II','III'][n]}</button>`).join('')
 const heading=(name,count,total)=>`<header><strong>${name}</strong><span>${count} / ${total}</span></header>`
 const hint=notice||(!s.bag.length&&!stored.length?'Тут можна зберігати знайдені речі.':'Обери річ, щоб переглянути й перемістити її.')
 openPanel('Особиста скриня',`<section class="vaultBoard">
   <div role="status">${hint}</div>
   ${heading('Рюкзак',s.bag.length,36)}
   ${vaultGrid('store',vaultRows(s.bag),moved)}
   ${heading('Сховище',stored.length,36)}
   <nav aria-label="Сторінки сховища">${tabs}</nav>
   ${vaultGrid('takeOut',stored.slice(vaultPage*12,vaultPage*12+12),moved)}
   <small>За якістю, потім за силою предмета</small></section>`)
}
function vault(){showVault()}

function viewOffer(mode,i,group=0){
 const o=serviceSource(mode)[i]
 if(!o)return
 const {price,reason}=quote(mode,o)
 offer={mode,i,o,price,group,scroll:$('panel').scrollTop}
 if(mode==='forge')return forgeDetail(o,price,reason)
 const after=s.eq.slice()
 after[o.j]=o
 const comparison=compareGear(o,s.eq,after,'Якщо спорядити')
 const warning=mode==='sell'&&o.protected?'<p>Щоб продати річ, зніми захист у рюкзаку.</p>':mode==='sell'&&!quickLoss(o)?'<p>Після продажу повернути річ не можна.</p>':''
 const label=services[mode][2]+(price?' за '+coins(price):'')
 const balance=price&&!reason?'<div class="settle">Залишиться '+coins(s.gold+(mode==='sell'?price:-price))+'</div>':''
 servicePanel(mode,'<div class="offer">'+itemIdentity(o)+
  comparison+warning+(reason?'<p class="loss">'+reason+'</p>':'')+
  '<footer class="tradeActions">'+balance+'<div class="row"><button class="sub" onclick="cancelOffer()">Назад</button><button onclick="acceptOffer()" '+(reason?'disabled':'')+'>'+label+'</button></div></footer></div>')
}
function cancelOffer(){
 if(offer)browseService(offer.mode,'',offer.scroll,offer.group)
}
function acceptOffer(){
 if(!offer||!modal||hero.dead)return
 const {mode,i,o,price,scroll,group}=offer,source=serviceSource(mode)
 const current=quote(mode,o)
 if(source[i]!==o||current.price!==price||current.reason)return cancelOffer()
 const gold=s.gold,plus=o.plus,power=o.n
 offer=null
 if(mode==='buy'){s.gold-=price;const {ware,...bought}=o;s.bag.push(bought)}
 else if(mode==='sell'){s.gold+=price;s.bag.splice(i,1)}
 else if(mode==='forge'){s.gold-=price;o.plus=(o.plus||0)+1;o.n++}
 else (mode==='store'?s.storage:s.bag).push(source.splice(i,1)[0])
 if(save()===false){
   s.gold=gold
   if(mode==='buy')s.bag.pop()
   else if(mode==='sell')s.bag.splice(i,0,o)
   else if(mode==='forge'){o.n=power;if(plus===undefined)delete o.plus;else o.plus=plus}
   else source.splice(i,0,(mode==='store'?s.storage:s.bag).pop())
   return browseService(mode,'Дію скасовано. '+saveIssue,scroll,group)
 }
 if(mode==='forge'){
   gameSound?.cue('forge')
   return forgeDetail(o,price,'',{power,plus:plus||0})
 }
 else if(mode==='sell'||mode==='buy')gameSound?.cue('coin')
 const done={buy:'Куплено',sell:'Продано',forge:'Підсилено',store:'У скрині',takeOut:'У рюкзаку'}
 const notice=done[mode]+' · '+title(o)+' +'+o.n
 if(mode==='store'||mode==='takeOut')return showVault(vaultPage,notice,o)
 browseService(mode,notice,scroll,group)
}
function landmarks(){
 drawGates()
 questMarks()
 if(west&&D(hero.x-digger.x,hero.y-digger.y)<140)label('⚒ '+digger.name,digger.x,digger.y-54,11,'#ffdf9f')
 for(let b of boxes){
 if(b.id&&D(hero.x-b.x,hero.y-b.y)>115)continue
 label(b.id?s.found.includes(b.id)?'Відкрито':'⚿ Схованка':b.name,b.x,b.y-30,12,'#ffe098')
 }
}
function locationHint(){
 if(world.id)return worldHint()
 if(west?.ford&&hero.x< -1010)return hero.y< -805?'Кам’яні зуби':hero.y> -705?'Соснова коса':'Вовчий брід'
 if(west&&hero.y< -1100&&hero.x< -354)return 'Хребет Вітрів'
 if(west&&D(hero.x-digger.x,hero.y-digger.y)<120)return dungeonOpen()?'Вхід у підземелля':'Завал · торкнись старого'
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
function blocked(x,y,near=solidsAt(x,y)){
 if(x<worldLeft(y)||x>worldRight(0)||y<worldTop(x)||y>365||!inHalls(x,y)||wet(x,y))return true
 for(let i=0;i<near.length;i++){
  const o=near[i],r=o[2]+3
  if((x-o[0])**2+(y-o[1])**2<r**2)return true
 }
 return false
}
function walkTo(dest){
 if(!dest)return
 // Local bins keep long map taps from scanning every tree at every step.
 const bins=new Map(),cell=(x,y)=>Math.floor(x/96)*100+Math.floor(y/96)
 for(const obstacle of solids){
   const [x,y,r]=obstacle
   for(let a=Math.floor((x-r-3)/96);a<=Math.floor((x+r+3)/96);a++)
    for(let b=Math.floor((y-r-3)/96);b<=Math.floor((y+r+3)/96);b++){
      const k=a*100+b
      if(!bins.has(k))bins.set(k,[])
      bins.get(k).push(obstacle)
    }
 }
 const empty=[],closed=(x,y)=>blocked(x,y,bins.get(cell(x,y))||empty)
 // Weighted A* prioritises progress toward distant map taps. A blocked
 // diagonal may still be reachable from another side of the same cell.
 const heap=[],costs=new Map(),key=(x,y)=>Math.round(x)*3000+Math.round(y)
 function push(node){
   let i=heap.length
   while(i){
     const parent=(i-1)>>1
     if(heap[parent].score<=node.score)break
     heap[i]=heap[parent];i=parent
   }
   heap[i]=node
 }
 function pop(){
   const first=heap[0],last=heap.pop()
   if(heap.length){
     let i=0
     while(2*i+1<heap.length){
       let child=2*i+1
       if(child+1<heap.length&&heap[child+1].score<heap[child].score)child++
       if(heap[child].score>=last.score)break
       heap[i]=heap[child];i=child
     }
     heap[i]=last
   }
   return first
 }
 const start={x:hero.x,y:hero.y,cost:0,score:0}
 costs.set(key(start.x,start.y),0);push(start)
 let end=start,best=Infinity
 const radius=dest.line?45:16
 for(let i=0;heap.length&&i<(west?.ford?16000:world.frame?9000:7000);){
   const u=pop()
   if(costs.get(key(u.x,u.y))!==u.cost)continue
   i++
   const d=D(u.x-dest.x,u.y-dest.y)
   if(d<best){best=d;end=u}
   if(d<radius)break
   for(const dx of [-16,0,16])for(const dy of [-16,0,16]){
     if(!dx&&!dy)continue
     const x=u.x+dx,y=u.y+dy,k=key(x,y),cost=u.cost+(dx&&dy?22.627:16)
     if(costs.get(k)<=cost||closed(x,y)||(u.prev&&closed(x-dx/2,y-dy/2)))continue
     costs.set(k,cost)
     push({x,y,cost,score:cost+1.35*D(x-dest.x,y-dest.y),prev:u})
   }
 }
 // Stop on the nearest reachable cell instead of steering into a wall.
 let target=best<radius&&(dest.line||dest.max||!closed(dest.x,dest.y))?dest:null
 // Skip grid zigzags only when the whole shortcut stays walkable.
 function clear(a,b){
   const steps=Math.ceil(D(b.x-a.x,b.y-a.y)/5)
   for(let i=1;i<steps;i++){
     if(closed(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps))return false
   }
   return true
 }
 while(end.prev){
   let from=end.prev
   for(let skip=1;from.prev;skip*=2){
     let probe=from
     for(let j=1;j<=skip&&probe.prev;j++)probe=probe.prev
     if(!clear(probe,end))break
     from=probe
   }
   target={x:end.x,y:end.y,next:target}
   end=from
 }
 goal=target
}

function inCamp(){return !world.id&&Math.abs(hero.x)<=195&&hero.y>=55&&hero.y<=330}
function gearLevel(o){return o.ilvl||o.level||1}
function conditionBar(o,compact=false){
 const left=100-(o.wear||0)
 const bar='<i class="wearTrack" style="--left:'+left+'%;--ink:'+(left<25?'#df6550':left<60?'#e6b65d':'#7db998')+'"></i>'
 return compact?bar:'<div class="condition">Річ · рівень '+gearLevel(o)+'<br>Міцність '+left+'/100 · сила '+Math.round(condition(o)*100)+'%'+bar+'</div>'
}
function repairCost(o){
 return Math.ceil((o.wear||0)*(15+gearLevel(o)*3.3)*(1+o.q*.55)/100)
}
function damagedGear(){
 return [...s.eq,...s.bag].filter(o=>o?.wear>0)
}
let repairQuote=null,repairSerial=0
function repairScreen(note=''){
 if(!inCamp()||hero.dead)return
 const gear=damagedGear(),total=gear.reduce((sum,o)=>sum+repairCost(o),0)
 const token=repairQuote={gear,wear:gear.map(o=>o.wear),id:++repairSerial}
 const button=(i,n,label)=>`<button class="sub" onclick="mend(${i},${n},${token.id})" ${s.gold<n?'disabled':''}>${label} · ${coins(n)}</button>`
 const rows=gear.map((o,i)=>'<section class="repairLine">'+merchandise(o,(s.eq.includes(o)?'На герої':'Рюкзак')+' · '+(100-o.wear)+'/100')+button(i,repairCost(o),'Полагодити')+'</section>').join('')
 offer=null
 servicePanel('forge',smithTabs(true)+note+(total?
   '<p class="forgeLine">Пошкоджено речей · '+gear.length+'</p>'+button(-1,total,'Полагодити все')+
   (total>s.gold?'<small>Для всього спорядження бракує '+coins(total-s.gold)+'</small>':'')+rows:
   '<p class="forgeLine">Усі речі справні.</p>'))
}
function mend(index,price,id=repairQuote?.id){
 if(!modal||!inCamp()||hero.dead)return
 if(!repairQuote||id!==repairQuote.id)return
 const all=damagedGear()
 if(all.length!==repairQuote.gear.length||all.some((o,i)=>o!==repairQuote.gear[i]||o.wear!==repairQuote.wear[i]))return repairScreen()
 const gear=index===-1?all:[all[index]].filter(Boolean)
 const cost=gear.reduce((sum,o)=>sum+repairCost(o),0)
 if(!cost||cost!==price||cost>s.gold)return
 const previous=gear.map(o=>[o.wear,o.wearCarry])
 s.gold-=cost
 for(const o of gear){o.wear=0;delete o.wearCarry}
 if(save()===false){
   s.gold+=cost
   gear.forEach((o,i)=>{o.wear=previous[i][0];if(previous[i][1]!=null)o.wearCarry=previous[i][1]})
   return repairScreen('<p>Ремонт скасовано. '+saveIssue+'</p>')
 }
 gameSound?.cue('forge');repairScreen('<p>Полагоджено · '+gear.length+'</p>')
}
function difficultyScreen(){
 const current=s.difficulty||0
 openPanel('Складність','<p>Змінити складність можна в Таборі Вільних.</p>'+challenge.map(({name,hp,attack,levels},i)=>
 `<button class="sub" onclick="chooseDifficulty(${i})" ${!inCamp()||current===i?'disabled':''}>${current===i?'✓ ':''}${name}<br><small>Здоров’я ворогів ×${hp} · шкода ×${attack}<br>Рівень здобичі +${levels}</small></button>`).join(''))
}
function chooseDifficulty(n){
 if(!inCamp()||hero.dead||![0,1,2].includes(n))return
 const previous=s.difficulty
 s.difficulty=n
 if(hide()===false){
   if(previous===undefined)delete s.difficulty
   else s.difficulty=previous
   return openPanel('Складність','<p>Зміну скасовано. '+saveIssue+'</p>')
 }
 for(const u of mobs)fitFoe(u)
}

// The quote is the only source of prices. A receipt never carries a live offer.
function smithTabs(repair){
 const count=damagedGear().length
 return '<div class="gearTabs"><button aria-pressed="'+!repair+'" onclick="smith()">'+icon(0,18)+' Підсилення</button>'+
  '<button aria-pressed="'+repair+'" onclick="repairScreen()">'+icon(2,18)+' Ремонт'+(count?' · '+count:'')+'</button></div>'
}
function forgeBench(notice,scroll){
 repairQuote=null
 const cards=s.eq.map((o,i)=>{
  if(!o)return '<div class="die empty">'+icon(i,26)+'<small>'+slots[i]+'</small></div>'
  const {price,reason}=quote('forge',o)
  return `<button class="die" style="--tier:${colors[o.q]}" onclick="viewOffer('forge',${i})">
   ${gearArt(o,48)}<span>${slots[i]} +${o.n}</span>${temper(o)}${conditionBar(o,true)}
   ${o.plus>=forgeCap(o)?'<small>Межа</small>':'<span class="'+(reason?'loss':'')+'">'+coins(price)+'</span>'}</button>`
 }).join('')
 servicePanel('forge',smithTabs(false)+(notice?'<div class="receipt" role="status">'+notice+'</div>':'')+
  '<p class="forgeLine">'+(s.eq.some(Boolean)?'Обери річ, щоб побачити зміни й ціну.':'Спочатку споряди річ із рюкзака.')+'</p><div class="smithSlots">'+cards+'</div>')
 $('panel').scrollTop=scroll
}
function forgeStage(o,success){
 return `<div aria-hidden="true" class="anvilStage${success?' struck':''}">
 <svg viewBox="0 0 300 112" width="300" height="112">
 <ellipse cx="150" cy="105" rx="86" ry="6" fill="#0c1118"/>
 <path fill="#49414a" stroke="#151d28" stroke-width="3" d="M84 69H225L221 79Q177 79 179 94L195 98V104H109V98L124 94Q125 81 110 81Q82 81 64 66Z"/>
 <path fill="#78838d" d="M104 70H205L190 78L166 81L169 97H134L139 80Z"/>
 <path fill="#3c4754" d="M163 81L184 76L172 87L178 96H163Z"/>
 <path fill="#ccc3ac" d="M64 65H225L222 70H72Z"/>
 <path fill="#ed8743" d="M107 62L184 60L190 65H102Z"/>
 <g class="smithHammer" stroke="#191921" stroke-width="2">
 <path fill="#925233" d="M193 46L274 18L277 24L194 53Z"/>
 <path fill="#87919a" d="M177 30L196 25L208 55L186 62Z"/>
 <path fill="#d7c7ae" d="M184 55L206 48L208 55L186 62Z"/>
 </g><path class="smithSparks" stroke="#ffcb63" stroke-width="3" d="M176 51L161 34M207 46L222 28M212 59L248 52M166 57L141 48M187 32L183 15"/>
 </svg><div>${gearArt(o,54)}</div></div>`
}
function forgeDetail(o,price,reason,receipt){
 const capped=(o.plus||0)>=forgeCap(o),before=s.eq.slice(),after=s.eq.slice()
 if(receipt)before[o.j]={...o,n:receipt.power,plus:receipt.plus}
 else after[o.j]={...o,n:o.n+1,plus:(o.plus||0)+1}
 const changes=receipt||!capped?'<h3>'+(receipt?'Зміни героя':'Після підсилення')+'</h3>'+gearChanges(calc(before),calc(after)):''
 const progress=receipt?'+'+receipt.power+' → +'+o.n:capped?'+'+o.n:'+'+o.n+' → +'+(o.n+1)
 const summary=receipt?'<div class="receipt" role="status">Підсилено · Витрачено '+coins(price)+'</div>':''
 const balance=receipt||reason?'':'<div class="settle">Залишиться '+coins(s.gold-price)+'</div>'
 const action=receipt?(capped?'':'<button onclick="viewOffer(\'forge\','+o.j+')">Наступний крок</button>'):
  reason?'':'<button onclick="acceptOffer()">Підсилити за '+coins(price)+'</button>'
 servicePanel('forge',summary+forgeStage(o,!!receipt)+
  '<div class="smithName" style="color:'+colors[o.q]+'">'+title(o)+'</div>'+
  '<div class="smithRank">'+temper(o)+'<b>'+progress+'</b></div>'+
  conditionBar(o)+changes+(reason||capped?'<p class="forgeLine">'+(reason||'Досягнуто межі')+'</p>':'')+
  '<div class="smithActions">'+balance+'<div class="row"><button class="sub" onclick="'+(receipt?'smith()':'cancelOffer()')+'">До кузні</button>'+action+'</div></div>')
}
