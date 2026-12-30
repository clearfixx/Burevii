const T=require('../../dist/three.min.js'),fs=require('fs')
const dir=require('path').join(__dirname,'../../dist')
const api=Function('west','crossing',['woodland','sectors'].map(k=>fs.readFileSync(dir+'/'+k+'.js','utf8')).join('\n')+';return {appendWoodland,forestSectors,streamLand}')({left:-2810,top:-1390,bottom:-405,ford:-1960},{pass:false})
const recipes=[],wind={ranges:[],tips:[]}
api.appendWoodland(T,[],[],wind,recipes)
const bins=api.forestSectors(recipes,[-360,620,270]),stream=api.streamLand(T,new T.Scene(),{shadowMap:{}},bins,wind)
const move=[],zoom=[]
function step(x,z,out){
 const l=stream.stats.loads,t=performance.now()
 stream.update(x,-755,393/z,852/z)
 if(stream.stats.loads>l)out.push(performance.now()-t)
}
for(let i=0;i<4;i++){
 for(let x=0;x>=-2000;x-=5)step(x,1,move)
 for(let x=-2000;x<=0;x+=5)step(x,1,move)
 for(let j=0;j<6;j++){step(-740,2,zoom);step(-740,1,zoom)}
}
console.log('Forest loads: count, median, p95, max (ms). Movement then zoom.')
for(const a of [move,zoom]){a.sort((x,y)=>x-y);console.log(a.length,...[.5,.95,.999].map(p=>a[Math.floor(p*a.length)]?.toFixed(2)))}
