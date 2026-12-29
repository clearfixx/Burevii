// Expected pressure over ten ordinary encounters. Full health per fight,
// persistent wear; no talents, techniques, travel time, bosses or quest gold.
// Use game formulas, sample attack events rather than animation frames.
// Failed fights count toward wear and earn nothing. Sell every drop in camp.
const {load,seeded}=require('../tests/runtime.js')
const run=load({search:'?art=light&world=west&ux=hud&view=free'})
const trip=run(`(lv,tier,rng,lootRng)=>{
 Object.assign(s,previewHero(lv,0),{k:10,difficulty:tier})
 if(lv===1)s.eq[0]={j:0,n:8,q:1,pre:1}
 let earned=0,wins=0,rare=0,seconds=0
 for(const name of ['Вовк','Іклан','Вепр','Крижаний дух','Вепр','Вовк','Іклан','Вепр','Крижаний дух','Вартовий руїн']){
   const foe={name};fitFoe(foe,true)
   let a=calc(),next=a.raw.wind,enemy=foeWindup(foe),t=0
   hero.hp=a.hp
   while(t<90&&hero.hp>0&&foe.hp>0){
     const at=Math.min(next,enemy)
     hero.hp=Math.min(a.hp,hero.hp+(at-t)*a.regen*.25);t=at
     if(next<=enemy){
       foe.hp-=strikeDamage(a,foe,rng()*100<a.crit)
       next+=1/a.rate
     }else{
       enemy+=foeInterval(foe)
       if(rng()*100<evasion(a,foe))continue
       const dmg=Math.round(takenDamage(a,foe,rng()*100<a.block)*rage(t))
       hero.hp-=dmg
       if(dmg>0)wearGear(dmg)
       a=calc()
     }
   }
   seconds+=t
   const o=roll(0,lootRng)
   if(foe.hp<=0){wins++;earned+=quote('sell',o).price;if(o.q>=2)rare++}
 }
 const cost=damagedGear().reduce((v,o)=>v+repairCost(o),0)
 return {wins,earned,cost,net:earned-cost,wear:s.eq[0].wear||0,rare,seconds}
}`)
console.log('lv tier wins gold bill net wear rare seconds')
for(const lv of [1,10,21,40,60])for(const tier of [0,1,2]){
 const data=Array.from({length:80},(_,i)=>trip(lv,tier,seeded(1234+i*104729),seeded(7391+i*15485863)))
 console.log(lv,tier,...Object.keys(data[0]).map(k=>+(data.reduce((sum,d)=>sum+d[k],0)/data.length).toFixed(1)))
}
