const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8')
const files=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1])
function start(search='',hash='',localStorage={}){
 const loaded=[],events={},main={querySelector:()=>({}),querySelectorAll:()=>[]}
 const content={querySelectorAll:()=>files.map(file=>({remove(){},getAttribute:()=>file}))}
 const document={getElementById:()=>({content}),body:{append(node){if(node.src)loaded.push(node.src)}},
   head:{append(){}},createElement:type=>type==='main'?main:{}}
 vm.runInNewContext(read('launch.js'),{location:{search,hash},document,window:{addEventListener(k,v){events[k]=v}},URLSearchParams,localStorage})
 return {loaded,html:main.innerHTML}
}
const first=start()
assert.equal(first.loaded.length,0)
assert.match(first.html,/Почати гру/)
const store={'bur.hero.1':'{"eq":[],"lv":5,"played":22}','bur.hero.2':'{"eq":[],"lv":2,"played":45}'}
assert.match(start('','',store).html,/journey=2.*Продовжити/)
assert.equal(start('','#heroes',store).html.match(/class="slot"/g).length,3)
assert.match(start('','#settings').html,/Гучність/)
assert.match(start('','',{bur1:'{"lv":4}'}).html,/classic=1/)
for(const query of ['?journey=2','?art=light','?preview=3','?classic=1'])assert.deepEqual(start(query).loaded,files)
assert.equal(first.html.match(/<use href="#battleAxe"/g).length,2)
const resume=start('','',store).html
assert.equal(resume.match(/class="menuLine [^"]+" href="[^"]+"><svg aria-hidden="true"/g).length,3)
assert.match(start('','#settings').html,/class="menuLine back"/)
console.log('launch passed')
