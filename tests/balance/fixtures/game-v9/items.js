const tiers=['Звичайна','Добротна','Рідкісна','Епічна','Комплектна','Унікальна']
const prefix=[['Сталев','armor',2],['Морозн','atk',4],['Спритн','speed',12],['Гартован','hp',24]]
const suffix=[['сокола','crit',4],['припливу','regen',2],['тиші','pierce',3],['люті','power',18]]
const relics=['Зуб Сивогрива','Кіраса першої варти','Брама зими','Слід хуртовини','Серце Тиші','Корона інею']
function roll(boss,random=rand){
 if(s.k===1)return {j:0,n:8,q:1,pre:1}
 const r=random(),j=Math.floor(random()*6)
 let q=boss?(r<.12?5:r<.44?4:r<.67?3:2):r<.002?5:r<.017?4:r<.04?3:r<.15?2:r<.46?1:0
 let o={j,q,n:3+q*2+Math.floor(random()*4)+Math.floor(s.lv/2),level:Math.max(1,s.lv-1,q-1),stat:[0,1,4,2,5,3][j],min:Math.max(0,q-2)}
 if(q&&q!==5)o.pre=Math.floor(random()*4)
 if(q>=2&&q!==5)o.post=Math.floor(random()*4)
 return o
}
function title(o){
 if(o.q===5)return relics[o.j]
 let base=names[o.j]
 if(o.pre!=null)base=prefix[o.pre][0]+['ий','а','ий','і','е','ий'][o.j]+' '+base.toLowerCase()
 if(o.post!=null)base+=' '+suffix[o.post][0]
 return base
}
function allows(o){return o&&s.lv>=(o.level||1)&&(!o.min||s.a[o.stat]>=o.min)}
function mods(o){
 let list=[]
 if(o.pre!=null)list.push(prefix[o.pre])
 if(o.post!=null)list.push(suffix[o.post])
 if(o.q===5)list.push([['Жага','leech',9],['Міць','hp',80],['Заслін','block',14],['Ривок','speed',36],['Зоря','crit',15],['Пробій','pierce',12]][o.j])
 return list
}
function pieces(eq){return eq.filter(o=>o?.q===4).length}
function boost(v,eq){
 for(let o of eq)if(o)for(let [,k,n] of mods(o))v[k]+=n
 let count=pieces(eq)
 if(count>=2)v.hp+=40
 if(count>=4)v.atk+=12
 if(count===6)v.regen+=6
 v.crit=Math.min(80,v.crit);v.block=Math.min(60,v.block);v.leech=Math.min(40,v.leech)
 return v
}
function details(o){
 let lines=mods(o).map(([,k,n])=>labels[Object.keys(calc()).indexOf(k)]+' +'+n)
 if(o.q===4)lines.push('Варта перевалу · '+pieces(s.eq)+'/6<br>2 речі +40 здоров’я · 4 речі +12 шкоди · 6 речей +6 відновлення/с')
 return '<div class="props">'+lines.join('<br>')+'</div><small style="color:'+(allows(o)?'#9cddba':'#ffa08a')+'">Потрібен рівень '+(o.level||1)+(o.min?' · '+attr[o.stat]+' ≥ '+o.min:'')+'</small>'
}
function bag(filter=0){
 if(hero.dead)return
 function tile(o,i,worn){
 let color=o?colors[o.q]:'#718b9b'
 return '<button class="tile" style="color:'+color+'" '+(o?'onclick="item('+i+','+worn+')"':'disabled')+'>'+icon(o?.j??i,24)+'<small>'+(o?tiers[o.q]+(!allows(o)?' · 🔒':''):slots[i])+'</small><br>'+(o?title(o)+' +'+o.n:'Вільно')+'</button>'
 }
 let list=s.bag.map((o,i)=>({o,i})).filter(({o})=>!filter||(filter===1?allows(o):o.q>=2)).sort((a,b)=>b.o.q-a.o.q||b.o.n-a.o.n)
 openPanel('Спорядження','<small>'+s.gold+' ◈　·　Варта перевалу '+pieces(s.eq)+'/6</small><div class="grid">'+s.eq.map((o,i)=>tile(o,i,true)).join('')+'</div><b>Рюкзак · '+s.bag.length+'/12</b><p>'+['Усе','Доступне','Рідкісне +'].map((t,i)=>'<button class="'+(filter===i?'':'sub')+'" onclick="bag('+i+')">'+t+'</button>').join('')+'</p><div class="grid">'+(list.map(({o,i})=>tile(o,i,false)).join('')||'<small>Немає речей</small>')+'</div>')
}
