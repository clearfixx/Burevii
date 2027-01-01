// A copy of dist/ without the developer tools: node tools/release/build.cjs <empty folder> [--profile release]
// --profile only for the day the owner approves the scarce loot; without it the game keeps the profile it has now.
const fs=require('node:fs'),path=require('node:path')
const [out,...rest]=process.argv.slice(2),from=path.join(__dirname,'../../dist')
if(!out||fs.existsSync(out)&&fs.readdirSync(out).length)throw Error('Вкажи порожню папку для збірки')
fs.cpSync(from,out,{recursive:true})
// A build that stops halfway leaves nothing that could be shipped by mistake.
process.on('exit',code=>{if(code)fs.rmSync(out,{recursive:true,force:true})})
const page=path.join(out,'index.html'),tag=/<script data-dev src="([^"]+)"><\/script>/g,html=fs.readFileSync(page,'utf8')
for(const [,file] of html.matchAll(tag))fs.rmSync(path.join(out,file))
fs.writeFileSync(page,html.replace(tag,''))
// Without the tools there is no test mode either: ?lab=1 is an unknown word and the ordinary journey opens.
// Each switch must be found exactly once. If the source changes, the build stops instead of shipping the mode.
fs.rmSync(path.join(out,'storage-db.js')) // the trial of IndexedDB, CORE-15A
for(const [file,from,to] of [['launch.js','const storageTrial=(()=>{','const storageTrial=false&&(()=>{'],['crossing.js',"lab:query.get('lab')==='1'",'lab:false'],
 ['launch.js',"if(script.dataset?.dev!=null&&params.get('lab')!=='1')continue // developer tools only for the test copy\n",'']]){
 const target=path.join(out,file),parts=fs.readFileSync(target,'utf8').split(from)
 if(parts.length!==2)throw Error('Тестовий режим не вимкнено: '+file)
 fs.writeFileSync(target,parts.join(to))
}
const left=fs.readdirSync(out).filter(f=>/\.(?:js|html)$/.test(f)&&/data-dev|get\(['"]lab['"]\)|(?:globalThis|window)\.workshop\b/.test(fs.readFileSync(path.join(out,f),'utf8')))
if(left.length)throw Error('У збірці лишилися інструменти розробника: '+left.join(', '))
const i=rest.indexOf('--profile')
if(i>=0){
 const file=path.join(out,'loot.js'),text=fs.readFileSync(file,'utf8'),name=rest[i+1]
 if(!new RegExp('^ '+name+':\\{','m').test(text))throw Error('Немає такого профілю: '+name)
 fs.writeFileSync(file,text.replace(/const lootDefault='\w+'/,"const lootDefault='"+name+"'"))
}
console.log('Збірка без інструментів розробника:',out)
