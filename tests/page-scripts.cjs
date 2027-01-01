// CORE-13A. What breaks silently when two people add scripts to one page: a second function of the same name, a lost file, a forgotten version.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),dist=__dirname+'/../dist/',read=f=>fs.readFileSync(dist+f,'utf8')
const page=read('index.html'),launch=read('launch.js')
const files=[...page.matchAll(/<script[^>]* src="([^"]+)"/g)].map(m=>m[1].split('?')[0])
assert.ok(files.length>30);assert.equal(new Set(files).size,files.length,'a script stands on the page twice')
const names=new Map
// All scripts share one scope. Lines tell which names may be global; the engine itself confirms it, refusing a second let of the same name.
const isGlobal=(file,name)=>{try{new vm.Script(read(file)+'\nlet '+name);return false}catch(e){return /already been declared/.test(e.message)}}
for(const file of files){
 assert.ok(fs.existsSync(dist+file),file+' is missing')
 if(file==='three.min.js')continue
 for(const [,name] of new Set(read(file).matchAll(/^(?:async )?(?:function\*?|class|const|let|var) ([\w$]+)/gm)))(names.get(name)||names.set(name,new Set).get(name)).add(file)
}
for(const [name,places] of names)if(places.size>1){
 const real=[...places].filter(file=>isGlobal(file,name))
 assert.ok(real.length<2,`${name} is declared in ${real.join(' and ')}: of two functions the later one wins in silence`)
}
assert.ok(names.size>500,'the test no longer sees the names: '+names.size)
// One version for the whole page, or a returning player gets old and new files together.
const versions=new Set([...page.matchAll(/\?v=(\d+)/g),...launch.matchAll(/\?v=(\d+)/g)].map(m=>m[1]))
assert.equal(versions.size,1,'different versions: '+[...versions])
// Everything is served from the same folder: the packed game must not need the network.
for(const file of fs.readdirSync(dist).filter(f=>/\.(js|css|html)$/.test(f)&&f!=='three.min.js'))
 assert.deepEqual([...read(file).matchAll(/https?:\/\/[^\s"'`)]+/g)].map(m=>m[0]).filter(x=>!x.includes('//www.w3.org/')),[],file+' asks another site')
console.log('page scripts passed: '+files.length+' scripts, '+names.size+' names, version '+[...versions][0])
