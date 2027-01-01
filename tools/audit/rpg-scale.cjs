// CORE-13E. Where today's rules stop when the game grows: 100 levels, a thousand kinds of things, newer heroes in older code.
// Nothing of the game is changed: the cap is raised only inside this probe. node tools/audit/rpg-scale.cjs     → docs/data/core13/rpg-scale.json
const {load,seeded}=require('../../tests/runtime.js'),{write}=require('./common.cjs')
const now=load({search:'?journey=1',random:seeded(3)}),far=load({search:'?journey=1',random:seeded(3),patch:t=>t.replace('cap:60,decay','cap:100,decay')})
const out={counts:JSON.parse(now(`JSON.stringify({uniques:Object.keys(uniques).length,collections:collections.length,locations:worlds.length,foes:mobs.length,kinds:Object.keys(foeKeys).length,prefixes:prefix.length,suffixes:suffix.length})`))}
if(far('rules.cap')!==100)throw Error('the cap is not where the probe looks for it')
// Experience for a level, and the hero with six epic things of his level.
out.levels=[30,60,80,100].map(lv=>{const [need,v]=JSON.parse(far(`JSON.stringify((()=>{s.lv=${lv};const v=heroStats(${lv},Array(6).fill(Math.round((${lv}-1)/2)),[0,1,2,3,4,5].map(j=>generateItem({slot:j,quality:3,level:${lv}},j&&undefined)));return [experience(${lv}),{hp:v.hp,attack:Math.round(v.atk),armour:+v.armor.toFixed(1),crit:+v.crit.toFixed(1)}]})())`));return {lv,need,...v}})
// The level of a thing goes above the hero's on harder journeys; both checks stop at 100.
out.ilvl=[90,93,94,97,100].map(lv=>({lv,hardest:far(`(()=>{s.lv=${lv};s.difficulty=2;try{const o=generateItem({slot:1,quality:3,level:${lv},ilvl:${lv}+challengeRules().levels},()=>.5);return 'так, '+o.ilvl}catch(e){return 'ні: '+e.message}})()`)}))
// A hero the next versions could write, shown to today's check.
const hero={v:2,lv:5,a:Array(6).fill(0),eq:Array(6).fill(null),bag:[],gold:0,xp:0,k:0,points:0},thing={j:0,n:10,q:4,level:5}
const tries={'сьогоднішній':{},'рівень 61':{lv:61},'четверта складність':{difficulty:3},'п’ятий комплект':{bag:[{...thing,set:4}]},'восьме місце (перстень)':{bag:[{...thing,j:7,q:1}]},'сьомий атрибут':{a:Array(7).fill(0)},'нове вміння':{skills:{spear:3}},'третій бос у полюванні':{hunts:{fang:{wins:1,left:0,misses:0,found:[]}}},'зілля нового виду':{potions:['huge']},'невідоме нове поле (клас)':{kin:'mage'}}
out.newer=Object.fromEntries(Object.entries(tries).map(([k,x])=>[k,now(`(()=>{try{validateHero(${JSON.stringify({...hero,...x})});return 'приймає'}catch{return 'відхиляє весь запис'}})()`)]))
// The tables of things grow.
out.things=[0,1000,5000].map(n=>({added:n,uniqueMs:+now(`(()=>{const abc=n=>String.fromCharCode(97+n%26,97+(n/26|0)%26,97+(n/676|0)%26);for(let i=0;i<${n};i++)uniques['zz'+abc(i)+'z']??={slot:i%6,only:null,name:'Річ',traits:[['а','hp',20]]};const a=performance.now();for(let i=0;i<300;i++)uniqueFrom(mobs[i%130],{},rand);return (performance.now()-a)/300})()`).toFixed(4)}))
write('core13/rpg-scale.json',out);console.log(JSON.stringify(out,null,1))
