// CORE-11F. The ten heroes the task names, on three levels and three difficulties. node tools/audit/scenarios.cjs     → docs/data/core11/scenarios.json
const {arg,write,BUILDS}=require('./common.cjs'),{arena,series}=require('./survival.cjs')
const base=BUILDS['врівноважений'],andilar={...base,set:1},crowd=['knight,boar,boar'],five=['knight,knight,knight,knight,spirit',1.2]
// Groups one after another with four seconds between them, until he falls or ten minutes pass.
const march={rounds:200,limit:600,pause:4},belt={flasks:16}
const CASES=[
 ['1. Без пояса, без вампіризму',2,{},march],['2. Пояс, без вампіризму',2,{},{...march,...belt}],['3. Пояс, одна річ, 8 %',3,{leech:1},{...march,...belt}],['4. Пояс, дві речі, 16 %',3,{leech:2},{...march,...belt}],
 ['5. Пояс, Гнів Андилара, бонус 5 %',3,{set:1},{...march,...belt}],['6. Пояс, межа вампіризму, 20 %',3,{set:1,leech:2,percent:10},{...march,...belt}],['6а. Межа вампіризму, без зіль',3,{set:1,leech:2,percent:10},march],['7. Пояс, комплект зношений на 80',3,{leech:1,wear:80},{...march,...belt}],
 ['8. Похід без повернення, пояс',2,{},{rounds:500,limit:1200,pause:8,...belt},'road'],['9. Довгий бій із босом, пояс',3,{leech:1},{limit:600,...belt,tank:6},'boss'],['10. П’ятеро водночас, пояс',3,{leech:1},{...march,...belt},'five']]
const FIELD={road:[['boar'],['knight'],['boar'],['bear',1.2]],boss:[['guardian']],five:[five]}
if(require.main===module){
 const g=arena(),fights=+arg('fights',10),rows=[]
 for(const [name,kit,dress,rules,field] of CASES)for(const lv of [10,20,30])for(const difficulty of [0,1,2])rows.push({name,lv,difficulty,...series(g,{lv,kit,difficulty,foes:FIELD[field]||[crowd],dress:{...dress,build:dress.set?andilar:base},rules,fights})})
 write('core11/scenarios.json',{fights,rows})
}
