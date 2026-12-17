'use strict';
const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=readFileSync(__dirname+'/quiz.html','utf8'), js=html.split('<script>')[1].split('</script>')[0];
const stub={};const c=vm.createContext({document:{querySelector:()=>stub,getElementById:()=>stub},location:{search:'',hash:''},URLSearchParams,setInterval(){},window:{}});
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
