const {load}=require('./runtime'),assert=require('node:assert/strict')
for(const mode of ['light','evening','snow&dusk=1']){
 const g=load({search:'?art='+mode+'&world=west&march=4&view=returning&ux=hud'})
 assert(g('west.homeLights.length===5&&!blocked(hero.x,hero.y)&&!blocked(-145,160)'))
 assert(g('[...people,boxes[0]].every(p=>findPath(hero,p,45).whole)'))
 assert(g('findPath(hero,{x:0,y:218},16).whole'))
 assert(g('tentPoint(tents[0],-16,90,-13).every(Number.isFinite)'))
 g('cx=0;cam=0;W=393;H=852;Z=1')
 const draw=g('(ctx,t)=>campLanterns(ctx,t)')
 const points=[]
 const ctx={save(){},restore(){},fillRect(){},createRadialGradient(...a){assert(a.every(Number.isFinite));points.push(a);return {addColorStop(){}}}}
 draw(ctx,1)
 assert(points.length>7)
 points.length=0
 g('cx=-2300;cam=-3200')
 draw(ctx,2)
 assert.equal(points.length,0)
}
