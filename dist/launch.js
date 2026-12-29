// Keep the title screen independent of WebGL and of the active game simulation.
;(()=>{
 const params=new URLSearchParams(location.search)
 function read(key){
   try{return JSON.parse(localStorage[key]||'null')}catch{return null}
 }
 const prefs=globalThis.bureviiPrefs=read('bur.settings')||{quality:'normal',volume:70,weather:'light'}
 const runtime=document.getElementById('runtime')
 if(['art','preview','journey','classic'].some(key=>params.has(key))){
   const scripts=[...runtime.content.querySelectorAll('script')]
   for(const script of scripts)script.remove()
   document.body.append(runtime.content)
   for(const script of scripts){
     const tag=document.createElement('script')
     tag.async=false;tag.src=script.getAttribute('src')
     tag.onerror=()=>{document.body.textContent='Гру не вдалося завантажити. Онови сторінку.'}
     document.body.append(tag)
   }
   return
 }
 const link=document.createElement('link')
 link.rel='stylesheet';link.href='title.css';document.head.append(link)
 const el=document.createElement('main')
 el.id='titleScreen';document.body.append(el)
 const slots=[1,2,3].map(n=>({n,data:read('bur.hero.'+n)}))
 const old=read('bur1')
 const latest=slots.filter(o=>Array.isArray(o.data?.eq)).sort((a,b)=>b.data.played-a.data.played)[0]
 const level=o=>Number(o.lv)||1
 const line=(label,href,main=false)=>`<a class="menuLine ${main?'primary':''}" href="${href}">${label}</a>`
 function title(){
   const go=latest?'?journey='+latest.n:old?'?classic=1':'#heroes'
   return `<div class="brand"><div class="crest" aria-hidden="true"><svg width="62" height="46" viewBox="0 0 76 54" fill="currentColor"><path d="M38 1 45 13 38 24 31 13Z"/><path id="axeEmblem" d="M15 6 22 1 25 6 22 10 59 48 55 52 18 14 9 25 0 12 10 13Z"/><use href="#axeEmblem" transform="translate(76 0) scale(-1 1)"/></svg></div>
   <h1>БУРЕВІЙ</h1><div class="realm">КРИЖАНИЙ ПЕРЕВАЛ</div></div>
   <nav>
   ${latest?'<div class="resumeName">Варвар · '+['I','II','III'][latest.n-1]+' · рівень '+level(latest.data)+'</div>':''}
   ${line(latest||old?'Продовжити':'Почати гру',go,true)}
   ${latest||old?line('Вибір героя','#heroes'):''}
   ${line('Налаштування','#settings')}
   </nav>`
 }
 function heroes(){
   const rows=slots.map(({n,data})=>`<a href="?journey=${n}" class="slot">
     <span class="${data?'warrior':'vacant'}">${data?'':'＋'}</span>
     <span>${data?'Варвар · рівень '+level(data):'Новий Варвар'}<small>${data?Number(data.gold||0)+' золотих · '+Number(data.k||0)+' перемог':'Вільне місце'}</small></span>
     <span>${['I','II','III'][n-1]}</span></a>`).join('')
   return `<h2>Вибір героя</h2>${rows}
    ${old?line('Варвар · попередня версія','?classic=1'):''}
    <p>Прогрес зберігається в цьому браузері. Кожна подорож починається в таборі.</p>`
 }
 function settings(){
   return `<h2>Налаштування</h2>
   <label>Графіка<select id="quality"><option value="low">Ощадна</option><option value="normal">Збалансована</option><option value="high">Висока</option></select></label>
   <label>Атмосфера<select id="weather"><option value="light">День</option><option value="evening">Вечір</option><option value="snow">Завірюха</option><option value="storm">Вечірня завірюха</option></select></label>
   <label>Гучність <output id="percent"></output><input id="volume" type="range" min="0" max="100" step="5"></label>
   <p>Динамік у грі вмикає звук. Налаштування застосуються під час входу в гру.</p>`
 }
 function render(){
   const page=location.hash.slice(1),sub=['heroes','settings'].includes(page)
   el.innerHTML=`<div class="menuBody ${sub?'sheet':''}">${sub?(page==='heroes'?heroes():settings())+line('← Назад','#'):title()}<div role="status"></div></div>`
   const status=el.querySelector('[role=status]')
   if(page==='settings'){
     const percent=el.querySelector('output')
     percent.value=prefs.volume+'%'
     for(const input of el.querySelectorAll('select,input')){
       input.value=prefs[input.id]
       input.oninput=()=>{
         prefs[input.id]=input.id==='volume'?+input.value:input.value
         percent.value=prefs.volume+'%'
         try{localStorage['bur.settings']=JSON.stringify(prefs)}
         catch{status.textContent='Налаштування не вдалося зберегти.'}
       }
     }
   }
   if(page==='heroes'){
     for(const a of el.querySelectorAll('.slot'))a.onclick=e=>{
       try{
         const raw=localStorage['bur.hero.'+new URL(a.href).searchParams.get('journey')]
         if(raw&&!Array.isArray(JSON.parse(raw)?.eq))throw Error()
         localStorage['bur.settings']=JSON.stringify(prefs)
       }catch{e.preventDefault();status.textContent='Слот недоступний. Перевір сховище браузера.'}
     }
   }
   el.scrollTop=0
 }
 window.addEventListener('hashchange',render)
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&location.hash)location.hash=''})
 render()
})()
