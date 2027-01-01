// CORE-13A. Who knows whom among the classic scripts of the game. Reads the code, never runs it.
// The parser is the one inside Node itself: node --expose-internals tools/audit/architecture.cjs [--show]     → docs/data/core13/architecture.json
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const acorn=require('internal/deps/acorn/acorn/dist/acorn'),walk=require('internal/deps/acorn/acorn-walk/dist/walk')
const root=path.join(__dirname,'../..'),html=fs.readFileSync(root+'/dist/index.html','utf8')
const files=[...html.matchAll(/<script (?:data-dev |defer )?src="([^"?]+)/g)].map(m=>m[1]).filter(f=>f!=='three.min.js'),dev=[...html.matchAll(/<script data-dev src="([^"?]+)/g)].map(m=>m[1])
const names=p=>p.type==='Identifier'?[p.name]:p.type==='ObjectPattern'?p.properties.flatMap(x=>names(x.value||x.argument)):p.type==='ArrayPattern'?p.elements.filter(Boolean).flatMap(names):p.type==='AssignmentPattern'?names(p.left):p.type==='RestElement'?names(p.argument):[]
const mods={},owner={},twice=[]
for(const f of files){
 const text=fs.readFileSync(root+'/dist/'+f,'utf8'),tree=acorn.parse(text,{ecmaVersion:'latest',locations:true}),decl={}
 for(const n of tree.body){
  if(n.type==='FunctionDeclaration')decl[n.id.name]='function'
  if(n.type==='VariableDeclaration')for(const d of n.declarations)for(const name of names(d.id))decl[name]=n.kind==='const'?(d.init&&/Function/.test(d.init.type)?'function':'const'):n.kind
 }
 for(const name in decl){if(owner[name])twice.push([name,owner[name],f]);owner[name]??=f}
 mods[f]={text,tree,decl}
}
// Free identifiers of a file with their scopes resolved: what it takes from others, what of theirs it writes, what it needs while still loading.
function survey(f){
 const {tree,text}=mods[f],uses={},writes={},early={},longest=[],unknown={}
 const scopes=new Map(),scopeOf=anc=>{for(let i=anc.length-1;i>=0;i--)if(scopes.has(anc[i]))return i;return -1}
 const add=(node,name)=>{if(!scopes.has(node))scopes.set(node,new Set());scopes.get(node).add(name)}
 const fn=n=>/Function/.test(n.type),block=n=>['BlockStatement','ForStatement','ForInStatement','ForOfStatement','CatchClause','SwitchStatement'].includes(n.type)
 walk.fullAncestor(tree,(n,_,anc)=>{
  const up=k=>{for(let i=anc.length-2;i>=0;i--)if(k(anc[i]))return anc[i];return null}
  if(fn(n)){for(const p of n.params)for(const x of names(p))add(n,x);if(n.type==='FunctionExpression'&&n.id)add(n,n.id.name);add(n,'arguments');longest.push([n.id?.name||'=> '+n.loc.start.line,n.loc.end.line-n.loc.start.line+1,n.end-n.start])}
  if(n.type==='FunctionDeclaration'){const o=up(x=>fn(x)||block(x));if(o)add(o,n.id.name)}
  if(n.type==='VariableDeclaration'){const o=up(x=>fn(x)||n.kind!=='var'&&block(x));if(o)for(const d of n.declarations)for(const x of names(d.id))add(o,x)}
  if(n.type==='CatchClause'&&n.param)for(const x of names(n.param))add(n,x)
 })
 const see=(n,anc,write)=>{
  for(const a of anc)if(scopes.get(a)?.has(n.name))return
  const from=owner[n.name],deep=anc.some(fn)
  if(!from){unknown[n.name]=(unknown[n.name]||0)+1;return}
  if(from===f)return
  const t=write?writes:uses;(t[from]??={})[n.name]=(t[from][n.name]||0)+1
  if(!deep)(early[from]??={})[n.name]=1
 }
 walk.ancestor(tree,{Identifier(n,_,anc){see(n,anc,false)},Pattern(){},AssignmentExpression(n,_,anc){for(const x of n.left.type==='MemberExpression'?[]:names(n.left))see({name:x},anc,true)},UpdateExpression(n,_,anc){if(n.argument.type==='Identifier')see(n.argument,anc,true)}})
 return {lines:text.split('\n').length,bytes:Buffer.byteLength(text),longLines:text.split('\n').filter(l=>l.length>200).length,widest:Math.max(...text.split('\n').map(l=>l.length)),decl:mods[f].decl,uses,writes,early,unknown,longest:longest.sort((a,b)=>b[2]-a[2]).slice(0,4)}
}
const M=Object.fromEntries(files.map(f=>[f,survey(f)]))
// Circles of mutual need, by Tarjan.
const edges=Object.fromEntries(files.map(f=>[f,[...new Set([...Object.keys(M[f].uses),...Object.keys(M[f].writes)])]])),circles=[];{let i=0;const ix={},low={},on=new Set(),st=[];const go=v=>{ix[v]=low[v]=i++;st.push(v);on.add(v);for(const w of edges[v]){if(ix[w]==null){go(w);low[v]=Math.min(low[v],low[w])}else if(on.has(w))low[v]=Math.min(low[v],ix[w])}if(low[v]===ix[v]){const c=[];let w;do{w=st.pop();on.delete(w);c.push(w)}while(w!==v);circles.push(c)}};for(const f of files)if(ix[f]==null)go(f)}
const count=(f,k)=>Object.values(M[f].decl).filter(x=>k.includes(x)).length
const spread={};for(const f of files)for(const [from,list] of Object.entries(M[f].uses))for(const name in list)(spread[name]??=new Set()).add(f)
const inline=[...new Set([html,...files.map(f=>mods[f].text)].flatMap(t=>[...t.matchAll(/on(?:click|change|input)="\s*([a-zA-Z_$][\w$]*)\(/g)].map(m=>m[1])))]
// Files both sides have touched: commits named CORE-… against VIS-…, WORLD-… and the numbered builds.
const log=execFileSync('git',['log','--no-merges','--format=@%s','--name-only','HEAD','--','dist'],{cwd:root,encoding:'utf8',maxBuffer:1e8}).split('\n'),touch={};let side=null
for(const l of log){if(l[0]==='@')side=/CORE[-‑]/.test(l)&&!/Integrate|Кампанія/.test(l)?'core':'vis';else if(l.startsWith('dist/')){const t=touch[l.slice(5)]??={core:0,vis:0};t[side]++}}
const out={files:files.map(f=>({file:f,dev:dev.includes(f),lines:M[f].lines,bytes:M[f].bytes,longLines:M[f].longLines,widest:M[f].widest,functions:count(f,['function']),consts:count(f,['const']),mutable:count(f,['let','var']),
  needs:edges[f].length,neededBy:files.filter(g=>edges[g].includes(f)).length,writesInto:Object.entries(M[f].writes).map(([g,l])=>[g,Object.keys(l)]),early:Object.entries(M[f].early).map(([g,l])=>[g,Object.keys(l),files.indexOf(g)>files.indexOf(f)]),longest:M[f].longest,touch:touch[f]||{core:0,vis:0}})),
 globals:Object.keys(owner).length,mutable:files.flatMap(f=>Object.entries(M[f].decl).filter(([,k])=>k==='let'||k==='var').map(([n])=>[n,f,files.filter(g=>Object.values(M[g].writes).some(l=>n in l))])),twice,circles:circles.filter(c=>c.length>1),
 widest:Object.entries(spread).map(([n,v])=>[n,owner[n],v.size]).sort((a,b)=>b[2]-a[2]).slice(0,25),inline:inline.length,other:Object.entries(touch).filter(([f])=>!files.includes(f))}
fs.mkdirSync(root+'/docs/data/core13',{recursive:true});fs.writeFileSync(root+'/docs/data/core13/architecture.json',JSON.stringify(out,null,1)+'\n')
if(process.argv.includes('--show')){
 for(const f of out.files)console.log(f.file.padEnd(16),f.lines,f.bytes,'fn',f.functions,'c',f.consts,'let',f.mutable,'needs',f.needs,'by',f.neededBy,'long',f.longLines,f.widest,'touch',f.touch.core+'/'+f.touch.vis,'W',JSON.stringify(f.writesInto),'big',f.longest.slice(0,2).map(x=>x.join(':')).join(' '))
 console.log('globals',out.globals,'mutable',out.mutable.length,'twice',JSON.stringify(twice),'inline',inline.length);console.log('circles',circles.filter(c=>c.length>1).map(c=>c.length+': '+c.join(' ')));console.log('widest',out.widest.map(x=>x.join(':')).join(' '))
 console.log('mutable written from outside',out.mutable.filter(x=>x[2].length).map(x=>x[0]+'('+x[1]+')←'+x[2].join('+')).join('; '));console.log('early forward',out.files.flatMap(f=>f.early.filter(e=>e[2]).map(e=>f.file+'→'+e[0]+':'+e[1])).join('; '));console.log('other',JSON.stringify(out.other))
}
