const {load}=require('./runtime'),assert=require('node:assert/strict')
const visit=m=>load({search:'?world=west&art=light&view=sign&ux=hud&march='+m})
assert(!visit(3)('west.posts'))
const g=visit(4)
assert.equal(g('west.posts.length'),8)
assert(g('west.posts.every(p=>findTarget(p.x,p.y-35)===p&&findPath(hero,p,45).whole)'))
for(let index=0;index<8;index++){
 g('var post=west.posts['+index+'];hero.x=post.x;hero.y=post.y+40')
 assert(!g('blocked(hero.x,hero.y)'))
 for(let i=0;i<3;i++){
   g('var route=post.roads['+i+'];interact(post)')
   assert(g('modal&&findPath(hero,route,16).whole'))
   g('followPost(post.index,'+i+')')
   assert(g('!modal&&!!goal&&!crossing.paused'))
   assert(g('(()=>{let end=goal;while(end.next)end=end.next;return end.x===route.x&&end.y===route.y})()'))
 }
}
