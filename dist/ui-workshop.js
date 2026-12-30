// Only loaded by the developer launcher. All mutations go through the copy API.
;(()=>{
 const api=globalThis.workshop,dock=document.getElementById('fieldMenu')
 if(!api?.builds||!dock?.append||!crossing.lab)return
 const cat=api.catalog(),lab=api.builds
 const entry=document.createElement('button')
 entry.textContent='Майстерня'
 entry.style.color='#ffd38d'
 dock.append(entry)
 const css=document.createElement('style')
 css.textContent=`
 #bench{color:#f4e5c9;font:15px/1.35 system-ui;overflow-wrap:anywhere}
 #bench *{box-sizing:border-box;min-width:0}
 #bench .racks,#bench .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:9px 0}
 #bench button,#bench input,#bench select{width:100%;min-height:44px;margin:0;padding:6px;border-radius:4px;border:1px solid #927853;background:#101b25;color:#f5e5c7;font:600 16px Georgia,serif}
 #bench .chosen,#bench .apply{background:linear-gradient(110deg,#ebd2a3,#b99766);color:#251e17}
 #bench label{display:grid;gap:3px;align-content:end;color:#dcc7a4}
 #bench h3{margin:14px 0 5px;border-bottom:1px solid #806a4b;font:700 19px Georgia,serif}
 #bench output{display:block;color:#95dfbf;margin:6px 0}
 #bench small{display:block;color:#c3cbd0}
 #bench .kit{display:flex;justify-content:space-evenly;align-items:center;background:#101923;padding:6px}
 #bench .kit>*{max-width:16%}
 #bench button:disabled{opacity:.55}
 #bench .racks button{display:flex;align-items:center;justify-content:center;gap:5px;font-size:15px}
 #bench .racks svg{flex:none}
 `
 document.head.append(css)
 let tab=0
 const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const button=(id,name,main=false)=>'<button data-do="'+id+'" class="'+(main?'apply':'')+'">'+name+'</button>'
 const pair=html=>'<div class="pair">'+html+'</div>'
 const num=(id,label,n,[min,max],step=1)=>'<label>'+label+'<input id="ws-'+id+'" type="number" inputmode="'+(step===1?'numeric':'decimal')+'" step="'+step+'" required min="'+min+'" max="'+max+'" value="'+n+'"></label>'
 const pick=(id,label,list,value)=>'<label>'+label+'<select id="ws-'+id+'">'+list.map(o=>'<option value="'+esc(o.id)+'" '+(o.id===value?'selected':'')+'>'+esc(o.name)+'</option>').join('')+'</select></label>'
 const field=id=>document.getElementById('ws-'+id)
 const val=id=>field(id).value
 const n=id=>Number(val(id))
 function show(){
  if(modal||crossing.menuOpen)return
  stop()
  openPanel('Майстерня','<div id="bench"></div>')
  draw()
 }
 entry.onclick=show
 function draw(message=''){
  const el=document.getElementById('bench'),state=api.status(),h=state.hero,w=state.workshop,L=cat.limits
  const cases=lab.scenarios(),saved=lab.list().builds||[]
  let page=''
  if(tab===0){
   page=pair(num('lv','Рівень',h.level,L.level)+button('level','Змінити рівень'))+
    '<small>Зміна рівня обнулить досвід. Зниження може скинути розподіл очок.</small>'+
    pair(num('coins','Додати золото',1000,[1,L.gold[1]])+button('gold','Додати'))+
    '<h3>Характеристики</h3>'+pair(cat.attributes.map(o=>num('a'+o.id,o.name,h.attributes[o.id],L.attribute)).join(''))+
    button('attrs','Застосувати характеристики',true)+
    '<h3>Навички</h3><small>0 — не вивчено</small>'+pair(cat.skills.map(o=>num(o.id,o.name,h.skills[o.id]||0,[0,L.skill[1]])).join(''))+button('skills','Застосувати навички',true)
  }else if(tab===1){
   page='<div class="kit">'+state.gear.map((o,i)=>gearArt(o,32,i)).join('')+'</div>'+
    pair(pick('slot','Комірка',cat.slots,0)+pick('q','Якість',cat.qualities,3)+
     num('level','Рівень речі',h.level,L.level)+num('plus','Підсилення',0,[0,forgeCap({level:h.level})])+
     pick('weapon','Зброя',cat.weapons,'axe')+pick('to','Куди',[{id:'bag',name:'У рюкзак'},{id:'hero',name:'Одягнути'},{id:'drops',name:'У здобич'}],'bag'))+
    '<div id="ws-special"></div>'+button('item','Створити річ',true)+
    '<h3>Повний комплект</h3>'+pick('set','Набір для комплектних речей',cat.sets,0)+
    pair(button('all','Видати 6 речей')+button('repair','Полагодити все'))
  }else if(tab===2){
   page=pick('profile','Правила здобичі',cat.profiles,w.profile)+pair(num('amount','Множник',w.amount,L.amount,.1)+pick('quality','Мін. якість',cat.qualities,w.minQuality))+
    '<small>Development — щедра здобич. Множник 0 вимикає випадання речей.</small>'+button('loot','Застосувати',true)
  }else{
   page=button('god','Безсмертя · '+(w.god?'вимкнути':'увімкнути'))+
    '<h3>Збережені білди</h3>'+pair('<label>Назва<input id="ws-name" maxlength="28" placeholder="Варвар"></label>'+button('save','Записати білд'))+
    pick('versus','Порівняти поточного героя з',[{id:'',name:'Без порівняння'},...saved],'')+
    '<h3>Арена</h3>'+pick('foes','Супротивники',cases,cases[0].id)+
    pair(num('enemy','Рівень ворогів',h.level,L.level)+num('runs','Кількість боїв',10,[1,50]))+
    '<small>Симуляція з повністю відремонтованим спорядженням. Винагород немає.</small>'+button('run','Почати випробування',true)+'<output id="ws-result"></output>'
  }
  el.innerHTML='<small>Тестова копія · Слот '+esc(state.slot)+' · Рівень '+h.level+' · '+h.gold+' зол. · Рюкзак '+state.inventory.bag+'/36</small>'+
   '<div class="racks">'+['Герой','Спорядження','Здобич','Випробування'].map((t,i)=>'<button data-tab="'+i+'" class="'+(tab===i?'chosen':'')+'">'+icon([5,0,4,6][i],17)+t+'</button>').join('')+'</div><output role="status"></output>'+page
  const out=el.querySelector('output')
  out.textContent=state.saved?message:'Запис заблоковано. Перевір сховище.'
  if(tab===1){
   const sync=()=>{
    const unique=n('q')===5
    field('slot').disabled=unique
    field('weapon').disabled=unique||n('slot')!==0
    field('special').innerHTML=unique?pick('unique','Унікальна річ',cat.uniques,'tooth'):''
   }
   field('q').onchange=field('slot').onchange=sync
   field('level').oninput=()=>{
    const cap=forgeCap({level:n('level')})
    field('plus').max=cap
    if(n('plus')>cap)field('plus').value=cap
   }
   sync()
  }
  el.onclick=async e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.tab!=null){tab=+b.dataset.tab;draw();return}
   const action=b.dataset.do
   if(!['god','repair','save'].includes(action)){
    const invalid=el.querySelector('input:invalid')
    if(invalid){invalid.reportValidity();return}
   }
   try{
    let r
    switch(action){
     case 'level':r=api.setLevel(n('lv'));break
     case 'gold':r=api.addGold(n('coins'));break
     case 'attrs':r=api.setAttributes(cat.attributes.map(o=>n('a'+o.id)));break
     case 'skills':r=api.setSkills(Object.fromEntries(cat.skills.map(o=>[o.id,n(o.id)]).filter(([,v])=>v)));break
     case 'repair':r=api.repairAll();break
     case 'item':case 'all':{
      const spec={level:n('level'),plus:n('plus')},to=val('to')
      if(action==='all')r=api.giveSet(n('set'),{...spec,to,weapon:val('weapon')})
      else{
       if(n('q')===5)spec.unique=val('unique')
       else{
        spec.quality=n('q');spec.slot=n('slot')
        if(!spec.slot)spec.weapon=val('weapon')
        if(spec.quality===4)spec.set=n('set')
       }
       r=api.makeItem(spec,{to})
      }
      break
     }
     case 'loot':r=api.setLoot({profile:val('profile'),amount:n('amount'),minQuality:n('quality')});break
     case 'god':r=api.setGod(!w.god);break
     case 'save':r=lab.save(val('name').trim()||'Варвар '+h.level);break
     case 'run':{
      const result=field('result'),ref=val('versus'),foes=val('foes')
      const plan={foes,place:cases.find(o=>o.id===foes).place,foeLevel:n('enemy'),fights:n('runs')}
      b.disabled=true;result.textContent='Триває бій…'
      r=await (ref?lab.versus(['current',ref],plan):lab.simulate('current',plan))
      if(r.ok){
       result.replaceChildren()
       for(const [i,v] of (r.results||[r.result]).entries()){
        const line=document.createElement('div')
        line.textContent=(i?r.builds[i].name:'Поточний')+' · Перемоги '+Math.round(v.winRate*100)+'% · Шкода/с '+v.dps+' · Час перемоги '+(v.killTime==null?'—':v.killTime+' с')
        result.append(line)
       }
       result.scrollIntoView({block:'nearest'});return
      }
      break
     }
    }
    if(!r?.ok)out.textContent=r?.message||'Перевір параметри.'
    else draw(r.items?r.items.map(o=>o.title).join(' · '):'Зміни збережено')
   }catch(error){out.textContent='Не вдалося виконати дію. Перевір параметри.';console.warn(error)}
   finally{b.disabled=false}
   out.closest('#bench')?.scrollIntoView({block:'start'})
  }
  document.getElementById('panel').scrollTop=0
 }
})()
