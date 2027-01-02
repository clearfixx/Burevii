const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8')
const files=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0]).filter(f=>!['save-format.js','storage.js'].includes(f))
function start(search='',hash='',localStorage={},bureviiStorage){
 const loaded=[],events={},main={querySelector:key=>key==='.backups'?null:({}),querySelectorAll:()=>[]}
 const content={querySelectorAll:()=>files.map(file=>({remove(){},getAttribute:()=>file}))}
 const document={getElementById:()=>({content}),body:{append(node){if(node.src)loaded.push(node.src)}},
   head:{append(){}},createElement:type=>type==='main'?main:{}}
 vm.runInNewContext(['save-format.js','storage.js','launch.js'].map(read).join('\n'),{location:{search,hash},document,window:{addEventListener(k,v){events[k]=v}},URLSearchParams,localStorage,bureviiStorage})
 return {loaded,html:main.innerHTML}
}
const first=start()
assert.equal(first.loaded.length,0)
assert.match(first.html,/Почати гру/)
const hero={v:2,a:Array(6).fill(0),eq:Array(6).fill(null),bag:[],gold:0,xp:0,k:0,points:0}
const store={'bur.hero.1':JSON.stringify({...hero,lv:5,played:22}),'bur.hero.2':JSON.stringify({...hero,lv:2,played:45})}
assert.match(start('','',store).html,/journey=2.*Продовжити/)
assert.equal(start('','#heroes',store).html.match(/class="slot"/g).length,6)
assert.match(start('','#settings').html,/Гучність/)
const legacySave={bur1:JSON.stringify({...hero,v:1,lv:21,gold:3912})}
assert.match(start('','',legacySave).html,/journey=legacy.*Продовжити/)
assert.match(start('','#heroes',legacySave).html,/Спадок · рівень 21/)
assert.deepEqual(start('?classic=1','',legacySave).loaded,files.map(f=>f+"?v=151"))
assert.deepEqual(start('?journey=legacy','',{}).loaded,[])
assert.deepEqual(start('?classic=1','',{...legacySave,'bur.hero.legacy':'broken'}).loaded,[])
for(const query of ['?journey=6','?journey=2','?art=light','?preview=3'])assert.deepEqual(start(query).loaded,files.map(f=>f+"?v=151"))
assert.equal(first.html.match(/<use href="#battleAxe"/g).length,2)
const resume=start('','',store).html
assert.equal(resume.match(/class="menuLine [^"]+" href="[^"]+"><svg aria-hidden="true"/g).length,3)
assert.match(start('','#settings').html,/class="menuLine back"/)
assert.equal(start('','#heroes',store).html.match(/Остання подорож/g).length,1)
const damaged={...store,'bur.hero.2':'{"eq":[],"played":99}','bur.hero.3':'{'}
assert.match(start('','',damaged).html,/journey=1.*Продовжити/)
assert.doesNotMatch(start('','#heroes',damaged).html,/journey=[23]/)
const settings=start('','#settings',{'bur.settings':'{"quality":"low","weather":"storm","volume":0}'}).html
assert.match(settings,/value="storm" checked/)
assert.match(settings,/value="low" checked/)
assert.equal(settings.match(/type="radio"/g).length,7)
console.log('launch passed')
assert.equal(settings.match(/type="range"/g).length,3)

const invalid={...store,'bur.hero.2':JSON.stringify({...hero,lv:21,bag:[{j:99,q:1,n:7}]}),'bur.copy.2':store['bur.hero.2']}
// CORE-14B. The newest record is damaged, the one before it is whole: the hero opens from it, older but alive.
assert.equal(start('?journey=2','',invalid).loaded.length,files.length)
assert.match(start('','',invalid).html,/journey=2.*Продовжити/)
assert.deepEqual(start('?journey=2','',{...invalid,'bur.copy.2':'{'}).loaded,[])
assert.match(start('','#heroes',invalid).html,/data-copy="copy.2"/)

function erase(data,n,confirm){
 const button={dataset:{erase:n}}
 const main={querySelector:()=>null,querySelectorAll:q=>q==='[data-erase]'?[button]:[]}
 const document={body:{append(){}},head:{append(){}},createElement:t=>t==='main'?main:{},getElementById:()=>({})}
 let result=''
 vm.runInNewContext(['save-format.js','storage.js','launch.js'].map(read).join('\n'),{
   location:{search:'',hash:'#heroes',reload(){result='reload'}},document,
   window:{addEventListener(){},confirm,alert(){result='blocked'}},URLSearchParams,
   localStorage:new Proxy(data,{get:(o,k)=>k==='removeItem'?key=>delete o[key]:o[k]})
 })
 assert(main.innerHTML.includes('data-erase="'+n+'"'))
 button.onclick()
 return result
}
const sample={...store,'bur.hero.6':store['bur.hero.1'],'bur.copy.6':store['bur.hero.1']}
assert.equal(erase(sample,'6',()=>false),'')
assert(sample['bur.hero.6']&&sample['bur.copy.6'])
assert.equal(erase(sample,'6',()=>{sample['bur.hero.6']=store['bur.hero.2'];return true}),'blocked')
assert.equal(sample['bur.hero.6'],store['bur.hero.2'])
assert.equal(erase(sample,'6',()=>true),'reload')
assert.deepEqual(sample,store)
const old={...legacySave,...store}
assert.equal(erase(old,'legacy',()=>true),'reload')
assert.deepEqual(old,store)
assert.deepEqual(start('?journey=7').loaded,[])

assert.doesNotMatch(first.html,/Тестове сховище/)
assert.match(start('','',{},()=>({mode:'db'})).html,/Тестове сховище/)
assert.match(start('','#heroes',{},()=>({mode:'db'})).html,/попередній прогрес/)
assert.deepEqual(start('?storage=db').loaded,['storage-db.js'])
assert.match(start('?storage=local','',{'bur.storage':'db'}).html,/Почати гру/)
