const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8')
const files=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1])
function start(search='',hash='',localStorage={}){
 const loaded=[],events={},main={querySelector:key=>key==='.backups'?null:({}),querySelectorAll:()=>[]}
 const content={querySelectorAll:()=>files.map(file=>({remove(){},getAttribute:()=>file}))}
 const document={getElementById:()=>({content}),body:{append(node){if(node.src)loaded.push(node.src)}},
   head:{append(){}},createElement:type=>type==='main'?main:{}}
 vm.runInNewContext(read('launch.js'),{location:{search,hash},document,window:{addEventListener(k,v){events[k]=v}},URLSearchParams,localStorage})
 return {loaded,html:main.innerHTML}
}
const first=start()
assert.equal(first.loaded.length,0)
assert.match(first.html,/Почати гру/)
const store={'bur.hero.1':'{"eq":[0,0,0,0,0,0],"bag":[],"a":[],"lv":5,"played":22}','bur.hero.2':'{"eq":[0,0,0,0,0,0],"bag":[],"a":[],"lv":2,"played":45}'}
assert.match(start('','',store).html,/journey=2.*Продовжити/)
assert.equal(start('','#heroes',store).html.match(/class="slot"/g).length,3)
assert.match(start('','#settings').html,/Гучність/)
const legacySave={bur1:JSON.stringify({lv:21,eq:Array(6).fill(null),a:[],bag:[],gold:3912})}
assert.match(start('','',legacySave).html,/journey=legacy.*Продовжити/)
assert.match(start('','#heroes',legacySave).html,/Спадок · рівень 21/)
assert.deepEqual(start('?classic=1','',legacySave).loaded,files.map(f=>f+"?v=64"))
assert.deepEqual(start('?journey=legacy','',{}).loaded,[])
assert.deepEqual(start('?classic=1','',{...legacySave,'bur.hero.legacy':'broken'}).loaded,[])
for(const query of ['?journey=2','?art=light','?preview=3'])assert.deepEqual(start(query).loaded,files.map(f=>f+"?v=64"))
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
