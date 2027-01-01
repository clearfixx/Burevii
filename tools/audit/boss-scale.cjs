// CORE-12B. How strong a boss of a repeated hunt should be. Real fights on the real code, levels 12 to 60, things of the level and older ones.
// node tools/audit/boss-scale.cjs [--fights 12] [--part 0/1] [--variants 'name;…'] [--out file]     → docs/data/core12/scale.json
const {arg,write,BUILDS}=require('./common.cjs'),{arena,series}=require('./survival.cjs')
const BOSS={'Сиволап':{key:'silver',land:'grove',min:12,levels:[12,17,22,30,35,40,45,60]},'Дзвонар':{key:'bell',land:'chapel',min:25,levels:[25,30,35,40,45,60]}}
// What a repeated boss has against the formula of the game: hp and atk multiply it, share is how much of the hero's levels above
// the first level of the boss goes into his strength. The level on his name, and of what he leaves, is always the hero's.
const VARIANTS={'чинна формула':{},'повне зростання':{pace:0},'×2 · ×1,1 · усі рівні':{hp:2,atk:1.1},'×2,5 · ×1,2 · усі рівні':{hp:2.5,atk:1.2},'×2,5 · ×1,2 · 90 % рівнів':{hp:2.5,atk:1.2,share:.9},'×2,5 · ×1,2 · 80 % рівнів':{hp:2.5,atk:1.2,share:.8},'×2,5 · ×1,2 · 65 % рівнів':{hp:2.5,atk:1.2,share:.65},'×2,5 · ×1,2 · 50 % рівнів':{hp:2.5,atk:1.2,share:.5}}
const SCALE=`var scale={};regionOf=u=>{const r=u.native&&regions.find(r=>r.id===u.native);return r&&{...r,max:60}}
 {const old=foeStats;foeStats=(key,lv,z,band)=>{if(!band||!scale.min)return old(key,lv,z,band);const V=scale,top=Math.max(V.min,lv),at=Math.round(V.min+(top-V.min)*(V.share||1)),f=old(key,at,z,band),grown=c=>V.pace===0?Math.sqrt(curve(c,at)/curve(c,V.min)):1
  // The gap of a hero below the land is counted from his real level.
  return {...f,lv:top,max:Math.round(f.max*(V.hp||1)*grown(rules.offence)),atk:f.atk*(V.atk||1)*grown(rules.defence)}}}
 {const old=outfit;outfit=(lv,kit,o={})=>{const h=old(lv,kit,o);if(o.behind){const was=old(Math.max(1,lv-o.behind),kit,o);h.eq=was.eq}return h}}`
if(require.main===module){
 const g=arena();g(SCALE);const fights=+arg('fights',12),[part,parts]=arg('part','0/1').split('/').map(Number),names=arg('variants','')?arg('variants').split(';'):Object.keys(VARIANTS),rows=[];let i=0
 for(const [boss,B] of Object.entries(BOSS))for(const variant of names)for(const lv of B.levels)for(const [kit,behind] of [[1,0],[2,0],[3,0],[2,5],[2,10]])for(const difficulty of [0,2]){
  if(i++%parts!==part||lv-behind<5)continue
  g(`scale=${JSON.stringify({...VARIANTS[variant],min:B.min})}`)
  const r=series(g,{lv,kit,difficulty,foes:[[B.key,null,B.land]],dress:{behind,leech:kit===3?1:0},rules:{flasks:16,limit:240},fights});rows.push({boss,variant,lv,kit,behind,difficulty,...r})
 }
 write('core12/scale.json',{fights,rows})
}
module.exports={BOSS,VARIANTS,SCALE}
