// A copy of dist/ without the developer tools: node tools/release/build.cjs <empty folder> [--profile release]
// --profile only for the day the owner approves the scarce loot; without it the game keeps the profile it has now.
const fs=require('node:fs'),path=require('node:path')
const [out,...rest]=process.argv.slice(2),from=path.join(__dirname,'../../dist')
if(!out||fs.existsSync(out)&&fs.readdirSync(out).length)throw Error('Вкажи порожню папку для збірки')
fs.cpSync(from,out,{recursive:true})
const page=path.join(out,'index.html'),tag=/<script data-dev src="([^"]+)"><\/script>/g,html=fs.readFileSync(page,'utf8')
for(const [,file] of html.matchAll(tag))fs.rmSync(path.join(out,file))
fs.writeFileSync(page,html.replace(tag,''))
const i=rest.indexOf('--profile')
if(i>=0){
 const file=path.join(out,'loot.js'),text=fs.readFileSync(file,'utf8'),name=rest[i+1]
 if(!new RegExp('^ '+name+':\\{','m').test(text))throw Error('Немає такого профілю: '+name)
 fs.writeFileSync(file,text.replace(/const lootDefault='\w+'/,"const lootDefault='"+name+"'"))
}
console.log('Збірка без інструментів розробника:',out)
