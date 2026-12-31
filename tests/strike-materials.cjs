const assert=require('node:assert/strict'),{load}=require('./runtime')
const g=load({search:'?world=west&art=light&view=guard&march=4&ux=hud&lv=22'})
for(const [kind,expected] of [['spirit','ice'],['knight','steel'],['bear','hide'],['wolf','hide']]){
 assert.equal(g(`strikeSurface({kind:'${kind}'},false)`),expected)
}
assert.equal(g("strikeSurface({kind:'spirit',bell:true},false)"),'steel')
for(const [item,expected] of [[{q:0},'wood'],[{q:2,pre:0},'steel'],[{q:4,set:1},'steel'],[null,'steel']]){
 g('s.eq[2]='+JSON.stringify(item))
 assert.equal(g('strikeSurface(hero,true)'),expected)
}
g(`const victim={x:cx,y:cam,hp:100,kind:'spirit'}
hit(hero,victim,5,true)
const frozen=fx.at(-1).contact
victim.x+=50;victim.kind='knight'`)
assert.equal(g('frozen.x'),g('cx'))
assert.equal(g('frozen.surface'),'ice')
assert.equal(g('frozen.style'),'critical')
assert.equal(g('victim.hp'),95)
g('miss(hero,victim)')
assert.equal(g('fx.at(-1).contact'),undefined)
g(`const snapshot129=JSON.stringify([fx,victim,s])
for(const surface of ['wood','steel','hide','ice']){
 for(const t of [0,.3,.95])contactFragments({...frozen,surface},t,true,surface==='wood')
}`)
assert(g('snapshot129===JSON.stringify([fx,victim,s])'))
const T=require('../dist/three.min.js')
const group=(p,x=0,y=0,z=0)=>{const a=new T.Group();p.add(a);a.position.set(x,y,z);return a}
function mesh(p,shape,color,x,y,z,w,h,d){
 const a=new T.Mesh(shape,new T.MeshStandardMaterial({color}));p.add(a)
 a.position.set(x,y,z);a.scale.set(w,h,d);return a
}
const root=new T.Group()
const rig=g('makeBarbarian')(T,root,group,mesh,new T.BoxGeometry(),new T.CylinderGeometry(1,1,1,8),[])
for(const [shield,id] of [[{q:0,j:2},'wood'],[{q:4,j:2,set:1},'1'],[{q:1,j:2,pre:0},'steel'],[null,null]]){
 g('s.eq[2]='+JSON.stringify(shield))
 rig.pose({phase:0,gait:0,forward:1,lateral:0,walk:0,shift:0,dip:0,down:0,breath:0,back:0,strike:0,follow:0,armBack:0,reach:0,crouch:0,recoil:0})
 const found=[]
 root.traverse(o=>{if(/^outfit-.*-2$/.test(o.name)&&o.visible)found.push(o.name)})
 assert.deepEqual(found,id?['outfit-'+id+'-2']:[])
}
