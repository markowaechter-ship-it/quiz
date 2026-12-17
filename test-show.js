'use strict';
const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=readFileSync(__dirname+'/quiz.html','utf8'), js=html.split('<script>')[1].split('</script>')[0];
const stub={classList:{remove(){},toggle(){}}}, body={dataset:{}};const c=vm.createContext({document:{body,querySelector:()=>stub,getElementById:id=>['timer','typed','banana-form','banana-target'].includes(id)?null:stub},location:{search:'',hash:''},URLSearchParams,setInterval(){},window:{}});
vm.runInContext(js,c);
function stage(q,settling){return vm.runInContext('estimateStage('+JSON.stringify(q)+','+settling+')',c);}
const q={value:64,unit:'Felder',guesses:[{name:'<img>',value:65,gap:1},{name:'Rosa',value:40,gap:24}]};
const pre=stage(q,true),post=stage(q,false);
assert.match(pre,/Die Tipps sind drin/);assert.match(pre,/65 Felder/);assert.doesNotMatch(pre,/>64<|64 Felder|truth-pin|daneben|am nächsten/);
assert.match(post,/64 Felder/);assert.match(post,/truth-pin|am nächsten/);
assert.match(post,/&lt;img&gt;/);assert.doesNotMatch(post,/<img>/);
const equal=stage({value:64,unit:'Felder',guesses:[{name:'Solo',value:64,gap:0}]},false);
assert.match(equal,/--at:50%/);assert.doesNotMatch(equal,/NaN|Infinity/);
assert.match(stage({value:64,unit:'Felder',guesses:[]},false),/niemand einen Tipp/);
console.log('Schätzshow: Tipps zuerst, Auflösung danach, Solo und leere Runde geprüft.');

const stageState={phase:'question',controllerOnly:true,i:0,total:8,question:{mode:'Klassiker',category:'Natur',text:'Welches Tier ist ein Säugetier?',options:['Walhai','Delfin','Pinguin','Krokodil']},offset:0,startsAt:0,deadline:60000,participants:[],answered:0};
for(const role of ['player','screen']){
 vm.runInContext('role='+JSON.stringify(role)+';drawKey="";draw('+JSON.stringify(stageState)+')',c);
 assert.equal(body.dataset.view,role==='player'?'controller':'screen');
 assert.match(stub.innerHTML,/<strong>A<\/strong><span>Walhai/);
 assert.match(stub.innerHTML,/<strong>B<\/strong><span>Delfin/);
}
console.log('Arcade-Layout: dieselben Fragen und Antworttexte in beiden Ansichten.');

function banana(banana,player,phase='result'){
 return vm.runInContext('bananaStage('+JSON.stringify({phase,banana})+','+player+')',c);
}
const available={cost:1,current:[],upcoming:[],targets:['<Nina>']};
assert.match(banana(available,true),/Schale legen/);
assert.match(banana(available,true),/&lt;Nina&gt;/);
assert.doesNotMatch(banana(available,false),/Schale legen/);
const pending={...available,targets:[],upcoming:[{from:'Luca',to:'<Nina>'}]};
assert.match(banana(pending,false),/für die nächste Frage/);
const outcome={...pending,upcoming:[],current:[{from:'Luca',to:'<Nina>',hit:false,loss:1}]};
for(const player of [true,false])assert.match(banana(outcome,player),/Luca.*eigene[n]? Banane.*−1 Punkt/);
assert.equal(banana(outcome,true,'end'),'');
console.log('Bananenschale: Handy-Auswahl und identische Auflösung auf Handy und Spielschirm.');
