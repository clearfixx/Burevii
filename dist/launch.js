// Keep the title screen independent of WebGL and of the active game simulation.
function launchGame(){
 const params=new URLSearchParams(location.search)
 const places=heroStorage()
 const inTrial=globalThis.bureviiStorage?.().mode==='db'
 const prefs=globalThis.bureviiPrefs={quality:'normal',volume:70,weather:'light',ambience:100,effects:100,...readNote('bur.settings')}
 const runtime=document.getElementById('runtime')
 const requested=params.get('journey')??(params.get('classic')==='1'?'legacy':null)
 if(!params.has('art')&&!params.has('preview')&&requested!=null){
   const slot=inspect(requested)
   if(!/^(?:[1-6]|legacy)$/.test(requested)||slot.blocked||(requested==='legacy'&&!slot.data)){
     document.body.innerHTML='<p>'+(slot.newer?'Цього героя збережено новішою версією гри. Онови гру: запис не змінено.':'Подорож недоступна. Перевір резервні копії у виборі героя.')+'</p><a style="color:inherit" href="./#heroes">Вибір героя</a>'
     return
   }
 }
 if(['art','preview','journey','classic'].some(key=>params.has(key))){
   const play=()=>{
   const scripts=[...runtime.content.querySelectorAll('script')]
   for(const script of scripts)script.remove()
   document.body.append(runtime.content)
   for(const script of scripts){
     if(script.dataset?.dev!=null&&params.get('lab')!=='1')continue // developer tools only for the test copy
     const tag=document.createElement('script')
     tag.async=false;tag.src=script.getAttribute('src')+'?v=152'
     tag.onerror=()=>{document.body.textContent='Гру не вдалося завантажити. Онови сторінку.'}
     document.body.append(tag)
   }
   }
   // One open tab for one hero. Without claims the game starts at once, as before.
   const claim=requested!=null&&globalThis.navigator?.locks?claimJourney(requested):null
   // The older tab has written its last before it let go: what it wrote is read from the disk.
   if(claim)claim.then(c=>{globalThis.journeyClaim=c},()=>{}).then(()=>shelf.reload?.()).then(play);else play()
   return
 }
 const link=document.createElement('link')
 link.rel='stylesheet';link.href='title.css?v=152';document.head.append(link)
 const el=document.createElement('main')
 el.id='titleScreen';document.body.append(el)
 // Match the journey loader before offering Continue.
 function inspect(n){
   const {state,hero}=places.read(n,false,true)
   return {n,data:hero,newer:state==='newer',blocked:['broken','newer'].includes(state)}
 }
 const ids=[1,2,3,4,5,6],numerals=['I','II','III','IV','V','VI']
 const slots=ids.map(inspect)
 const legacy=inspect('legacy')
 if(legacy.data||legacy.blocked)slots.push(legacy)
 for(const o of slots)o.original=places.marks(o.n)
 const latest=slots.filter(o=>Array.isArray(o.data?.eq)).sort((a,b)=>(Number(b.data.played)||0)-(Number(a.data.played)||0))[0]
 const level=o=>Number(o.lv)||1
 const symbols={
   sword:'M4 20l5-5m-4-4 8 8m-5-5L18 3l4-1-1 5-11 9M3 19l2 2',
   hero:'M4 15V10a8 8 0 0 1 16 0v5l-2 6-4-2v-5l5-3-7 1-7-1 5 3v5l-4 2Z M12 2v7',
   settings:'M10 2h4l1 3 3 1 3 1-2 4v2l2 4-3 1-3 1-1 3h-4l-1-3-3-1-3-1 2-4v-2L3 7l3-1 3-1Z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
   back:'M21 12H3l8-8M3 12l8 8'
 }
 const line=(label,href,main=false)=>{
   const icon=href==='#heroes'?'hero':href==='#settings'?'settings':href==='#'?'back':'sword'
   return `<a class="menuLine ${main?'primary':icon}" href="${href}"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[icon]}"/></svg>${label}</a>`
 }
 function title(){
   const go=latest?'?journey='+latest.n:'#heroes'
   return `<div class="brand"><div class="crest" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90" width="100" height="75">
<defs>
 <linearGradient id="bronze" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffebaf"/><stop offset=".62" stop-color="#d6a965"/><stop offset="1" stop-color="#996438"/></linearGradient>
 <g id="battleAxe" transform="translate(33 16) rotate(-40)" stroke="#241b18" stroke-width="1.8" stroke-linejoin="round">
  <path fill="url(#bronze)" d="M-4-10H4L3 68 5 77 0 82-5 77-3 68Z"/>
  <path fill="#624331" d="M-4 48H4V72H-4Z"/>
  <path stroke="#ecc88a" stroke-width="2.7" d="M-4 48 4 51M-4 54 4 57M-4 60 4 63M-4 66 4 69"/>
  <path fill="url(#bronze)" d="M12-6V7H-3Q-12 9-12 24C-25 16-30 3-26-13Q-17-6-4-6Z"/>
  <path fill="#fff0bf" stroke="none" d="M-25-10Q-27 10-13 22Q-22 6-20-7Z"/>
  <path fill="#513123" d="M-10 1-4-3 2 1-4 5Z"/>
 </g>
</defs>
<use href="#battleAxe"/><use href="#battleAxe" transform="translate(120 0) scale(-1 1)"/>
<path d="M60 2 66 15 60 27 54 15Z" fill="#f0ca83"/>
</svg></div>
   <h1>БУРЕВІЙ</h1><div class="realm">КРИЖАНИЙ ПЕРЕВАЛ</div></div>
   <nav>
   ${inTrial?'<div class="resumeName">Тестове сховище · IndexedDB</div>':''}
   ${latest?'<div class="resumeName">Варвар · '+(numerals[latest.n-1]||'Спадок')+' · рівень '+level(latest.data)+'</div>':''}
   ${line(latest?'Продовжити':'Почати гру',go,true)}
   ${latest?line('Вибір героя','#heroes'):''}
   ${line('Налаштування','#settings')}
   </nav>`
 }
 function backupText(n){
   const text=heroFile(n.startsWith('copy.')?places.readCopy(n.slice(5)):n.startsWith('before.')?places.readBefore(n.slice(7)):places.read(n).hero)
   parseBackup(text)
   return text
 }
 const vacant=n=>places.vacant(n)
 function restoreBackup(n,text){
   const h=parseBackup(text)
   if(!ids.includes(n))throw Error()
   places.create(n,{...h,played:Date.now()})
 }
 function backups(){
   const canShare=typeof File==='function'&&globalThis.navigator?.share&&navigator.canShare
   const buttons=slots.filter(o=>o.data).map(({n,data})=>
     `<div class="backupHero"><strong>${n==='legacy'?'Спадок':'Варвар '+n} · Рівень ${level(data)}</strong>
       <button type="button" data-export="${n}">Зберегти у файл</button>
       ${canShare?`<button type="button" data-export="${n}" data-share="yes">Поділитися…</button>`:''}</div>`).join('')
   const free=slots.some(o=>!o.data&&!o.blocked)
   const copies=[...ids,'legacy'].flatMap(n=>['copy.'+n,'before.'+n]).map(key=>{
     const [kind,slot]=key.split('.'),n=slot==='legacy'?slot:+slot
     try{
       const h=JSON.parse(backupText(key)).hero
       const date=new Date(h.played)
       const when=Number.isFinite(date.getTime())?date.toLocaleString('uk-UA'):''
       return `<div class="backupHero"><strong>${n==='legacy'?'Спадок':'Варвар '+n} · Рівень ${h.lv}</strong>
         <small>${kind==='before'?'До оновлення збережень · ':''}${when}</small>
         ${free?`<button type="button" data-copy="${key}">Відновити копію</button>`:''}
         <button type="button" data-export="${key}">Зберегти у файл</button></div>`
     }catch{return ''}
   }).join('')
   return `<details class="backups"><summary>Резервні копії</summary>
     ${buttons}
     ${canShare&&buttons?'<p>На iPhone натисни «Поділитися…» та вибери «Зберегти у Файли».</p>':''}
     ${free?'<label>Відновити з файлу<input type="file" accept=".json,application/json" id="restoreHero"></label>':'<p>Для відновлення потрібне вільне місце.</p>'}
     ${copies?`<details class="autoCopies"><summary>Автокопії на пристрої</summary>
       <p>Очищення даних браузера видалить і ці копії. Для перенесення збережи файл.</p>${copies}</details>`:''}
     <div role="status"></div>
     <div id="restorePanel" hidden>
       <label>Вільне місце<select id="restoreSlot"></select></label>
       <button type="button" id="confirmHero" hidden></button>
       <button type="button" id="cancelHero">Скасувати</button>
     </div>
   </details>`
 }
 function bindBackups(){
   const box=el.querySelector('.backups')
   if(!box)return
   const note=box.querySelector('[role=status]'),confirm=box.querySelector('#confirmHero')
   const panel=box.querySelector('#restorePanel'),slot=box.querySelector('#restoreSlot')
   function reset(){
     panel.hidden=confirm.hidden=true
     confirm.onclick=null
     slot.onchange=null
     note.textContent=''
   }
   box.querySelector('#cancelHero').onclick=reset
   for(const button of box.querySelectorAll('[data-export]'))button.onclick=async()=>{
     reset()
     try{
       const n=button.dataset.export
       const text=backupText(n)
       const name='Burevii-'+n+'-Lv'+level(JSON.parse(text).hero)+'-'+new Date().toISOString().slice(0,19).replace(/:/g,'-')+'Z.json'
       const blob=new Blob([text],{type:'application/json'})
       if(blob.size>maxBackup){note.textContent='Копія перевищує '+maxBackup/1048576+' МіБ.';return}
       if(button.dataset.share){
         try{
           const payload={files:[new File([blob],name,{type:blob.type})]}
           if(!navigator.canShare(payload))throw Error()
           await navigator.share(payload)
         }catch(error){
           if(error.name!=='AbortError')note.textContent='Передавання недоступне. Натисни «Зберегти у файл».'
         }
         return
       }
       const url=URL.createObjectURL(blob)
       const link=document.createElement('a')
       link.download=name
       link.href=url
       document.body.append(link);link.click();link.remove()
       setTimeout(()=>URL.revokeObjectURL(url),60000)
     }catch{note.textContent='Не вдалося створити копію. Спочатку відкрий героя й збережи подорож.'}
   }
   const input=box.querySelector('#restoreHero')
   if(!input)return
   for(const button of box.querySelectorAll('[data-copy]'))button.onclick=()=>{
     reset()
     try{preview(backupText(button.dataset.copy))}
     catch{note.textContent='Автокопія недоступна.'}
   }
   input.onchange=async()=>{
     reset()
     const file=input.files[0]
     if(!file)return
     input.disabled=true
     try{
       if(file.size>maxBackup){note.textContent='Файл завеликий. Максимальний розмір — '+maxBackup/1048576+' МіБ.';return}
       preview(await file.text())
     }catch(e){note.textContent=e.newer?'Цей герой із новішої версії гри. Спочатку онови гру.':'Файл пошкоджений або несумісний із цією версією гри.'}
     finally{input.disabled=false;input.value=''}
   }
   function preview(text){
       const h=parseBackup(text)
       const summary='Варвар · Рівень '+h.lv+' · Золото '+h.gold+' · Рюкзак '+h.bag.length+'/36 · Скриня '+(h.storage?.length||0)+'/36'
       function offerSlots(message=''){
         const free=ids.filter(vacant)
         reset()
         if(!free.length){note.textContent='Немає вільного місця. Збереження не змінено.';return}
         note.textContent=message+summary
         slot.innerHTML=free.map(i=>`<option value="${i}">Місце ${numerals[i-1]}</option>`).join('')
         slot.value=String(free[0])
         slot.onchange=()=>{confirm.textContent='Відновити на місце '+numerals[Number(slot.value)-1]}
         slot.onchange()
         panel.hidden=confirm.hidden=false
         confirm.onclick=()=>{
           const n=Number(slot.value)
           try{
             if(!free.includes(n)||!vacant(n)){
               offerSlots('Це місце вже зайняте. Вибери інше. ')
               return
             }
             restoreBackup(n,text)
             reset()
             afterSaving(()=>location.reload(),()=>{note.textContent='Запис недоступний. Перевір вільний простір у браузері.'})
           }catch{note.textContent='Запис недоступний. Перевір вільний простір у браузері.'}
         }
       }
       try{offerSlots()}catch{note.textContent='Сховище браузера недоступне.'}
   }
 }
 function heroes(){
   const rows=slots.map(({n,data,blocked,newer})=>{
     const numeral=numerals[n-1]||'С'
     const recent=n===latest?.n
     const stats=data?`Золото · ${Number(data.gold)||0} &nbsp; Перемоги · ${Number(data.k)||0}`:'Вільне місце'
     const row=blocked?`<div class="slot locked"><span class="vacant">!</span><span>${newer?'Потрібна новіша гра<small>Запис цілий. Онови гру, щоб продовжити</small>':'Недоступно<small>Перевір резервні копії нижче</small>'}</span><span>${numeral}</span></div>`:`<a href="?journey=${n}" class="slot" data-recent="${recent}">
       <span class="${data?'warrior':'vacant'}">${data?'':'＋'}</span>
       <span>${recent?'<em>Остання подорож</em>':''}${data?(n==='legacy'?'Спадок':'Варвар')+' · рівень '+level(data):'Новий Варвар'}<small>${stats}</small></span>
       <span>${numeral}</span></a>`
     if(!blocked&&!data)return row
     return `<div class="saveRow">${row}<button type="button" class="eraseHero" data-erase="${n}" aria-label="Видалити збереження · ${n==='legacy'?'Спадок':numeral}">
       <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg></button></div>`
   }).join('')
   return `<h2>Вибір героя</h2>${inTrial?'<p><strong>Тестове сховище · IndexedDB</strong><br>У звичайному сховищі залишився попередній прогрес. Перед поверненням збережи героя у файл.</p>':''}${rows}${backups()}

    <p>Прогрес зберігається в цьому браузері. Кожна подорож починається в таборі.</p>`
 }
 function settings(){
   const choices=(name,title,options)=>`<fieldset><legend>${title}</legend><div class="${name}">
     ${Object.entries(options).map(([value,label])=>`<label><input type="radio" name="${name}" value="${value}"${prefs[name]===value?' checked':''}><span>${label}</span></label>`).join('')}
   </div></fieldset>`
   return `<h2>Налаштування</h2>
   ${choices('quality','Графіка',{low:'Ощадна',normal:'Збалансована',high:'Висока'})}
   ${choices('weather','Атмосфера',{light:'День',evening:'Вечір',snow:'Завірюха',storm:'Вечірня завірюха'})}
   ${Object.entries({volume:'Гучність',ambience:'Оточення',effects:'Ефекти'}).map(([key,label])=>
     `<label class="mixRow">${label}<output for="${key}"></output><input id="${key}" type="range" min="0" max="100" step="5"></label>`).join('')}
   <p>Динамік у грі вмикає звук. Налаштування застосуються під час входу в гру.</p>`
 }
 function render(){
   const page=location.hash.slice(1),sub=['heroes','settings'].includes(page)
   el.innerHTML=`<div class="menuBody ${sub?'sheet':''}">${sub?(page==='heroes'?heroes():settings())+line('Назад','#'):title()}<div role="status"></div></div>`
   const status=el.querySelector('[role=status]')
   if(page==='settings'){
     for(const input of el.querySelectorAll('input')){
       const percent=input.type==='range'?input.parentElement.querySelector('output'):null
       if(percent){
         input.value=prefs[input.id]
         percent.value=input.value+'%'
       }
       input.oninput=()=>{
         prefs[input.name||input.id]=percent?+input.value:input.value
         if(percent)percent.value=input.value+'%'
         try{writeNote('bur.settings',prefs)}
         catch{status.textContent='Налаштування не вдалося зберегти.'}
       }
     }
   }
   if(page==='heroes'){
     bindBackups()
     for(const button of el.querySelectorAll('[data-erase]'))button.onclick=()=>{
       const saved=slots.find(o=>String(o.n)===button.dataset.erase)
       if(!saved?.original?.some(v=>v!=null))return
       const {n,data,original}=saved
       const name=n==='legacy'?'Спадок':'Місце '+numerals[n-1]
       const info=data?' · Варвар · рівень '+level(data):' · недоступне збереження'
       if(!window.confirm(name+info+'\nВидалити збереження та його місцеву резервну копію назавжди? Завантажені файли залишаться.'))return
       try{
         withSlot(n,()=>{
           const now=places.marks(n)
           if(!now||now.some((v,i)=>v!==original[i])){window.alert('Збереження змінилося. Онови сторінку й перевір героя.');return}
           if(!places.remove(n))throw Error()
           afterSaving(()=>location.reload())
         }).then(free=>{if(!free)window.alert('Цього героя відкрито в іншій вкладці. Спочатку закрий її.')},()=>window.alert('Не вдалося завершити видалення. Перевір сховище браузера.'))
       }catch{window.alert('Не вдалося завершити видалення. Перевір сховище браузера.')}
     }
     for(const a of el.querySelectorAll('a.slot'))a.onclick=e=>{
       try{
         const current=inspect(new URL(a.href).searchParams.get('journey'))
         if(current.blocked)throw Error()
         writeNote('bur.settings',prefs)
       }catch{e.preventDefault();status.textContent='Слот недоступний. Перевір сховище браузера.'}
     }
   }
   el.scrollTop=0
 }
 window.addEventListener('hashchange',render)
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&location.hash)location.hash=''})
 render()
}
// CORE-15A. ?storage=db turns the trial of IndexedDB on in this browser, ?storage=local turns it off. The heroes of localStorage stay there.
const storageTrial=(()=>{
 const wanted=new URLSearchParams(location.search).get('storage'),flag='bur.storage'
 try{if(wanted==='db')browserShelf.set(flag,'db');if(wanted==='local')browserShelf.remove(flag);return browserShelf.get(flag)==='db'}catch{return false}
})()
if(storageTrial){
 const tag=document.createElement('script');tag.src='storage-db.js'+(/\?.*$/.exec(document.currentScript?.src||'')?.[0]||'')
 const refuse=e=>{document.body.innerHTML='<p>'+(e?.slot?'Героя '+e.slot+' відкрито в іншій вкладці. Закрий її й онови сторінку.':'Нове сховище недоступне. Героїв не змінено.')+'</p><a style="color:inherit" href="./?storage=local">Повернутися до звичайного сховища</a>'}
 tag.onerror=refuse
 tag.onload=async()=>{try{const db=await openDatabaseShelf(),moved=await moveHeroes(db);useShelf(db);globalThis.bureviiStorage=()=>({mode:'db',moved,...db.state()});launchGame()}catch(e){refuse(e)}}
 document.body.append(tag)
}else launchGame()
