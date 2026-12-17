'use strict';
const {randomInt}=require('node:crypto');
const rounds=[
 {type:'estimate',category:'Vögel & andere Tiere',text:'Wie viele Herzen hat ein Oktopus?',value:3,unit:'Herzen'},
 {type:'estimate',category:'Brett- & Denkspiele',text:'Wie viele Felder hat ein normales Schachbrett?',value:64,unit:'Felder'},
 {type:'estimate',category:'Schweiz: Kultur & Symbole',text:'Wie viele Kantone hat die Schweiz?',value:26,unit:'Kantone'},
 {type:'estimate',category:'Physik',text:'Bei wie vielen Grad Celsius gefriert reines Wasser bei normalem Luftdruck?',value:0,unit:'°C'},
];
const modes={classic:'Klassiker',estimate:'Schätzduell'};
function pick(demo){
 const classics=demo.slice();for(let i=classics.length-1;i>0;i--){const j=randomInt(i+1);[classics[i],classics[j]]=[classics[j],classics[i]];}
 return rounds.flatMap((round,i)=>[classics[i],round]);
}
function startClock(r,phase,text){
 const reading=r.controllerOnly?Math.max(5000,Math.min(15000,Math.ceil(text.length/19)*1000)):0;
 r.phase=phase;r.startsAt=Date.now()+reading;r.deadline=r.startsAt+r.duration;
}
function close(r){
 const q=r.questions[r.i],type=q.type||'classic';
 const add=(id,n)=>{if(r.players.has(id))r.players.get(id).score+=n};
 r.phase='result';r.revealedAt=Date.now();
 for(const [id,answer] of r.answers){
  if(type==='estimate')add(id,Math.max(0,100-Math.round(100*Math.abs(answer-q.value)/Math.max(1,Math.abs(q.value)))));
  else if(answer===q.correct)add(id,100);
 }
}
function question(r,p){
 const q=r.questions[r.i];if(!q||r.phase==='end')return null;
 const closed=r.phase==='result',type=q.type||'classic';
 const out={type,mode:modes[type],category:q.category,text:q.text};
 if(type==='estimate'){out.unit=q.unit;if(closed){out.value=q.value;out.guesses=[...r.answers.entries()].map(([id,value])=>({name:r.players.get(id).name,value,gap:Math.abs(value-q.value)})).sort((a,b)=>a.gap-b.gap);}}
 else{out.options=q.options;if(closed){out.correct=q.correct;out.counts=q.options.map((_,i)=>[...r.answers.values()].filter(a=>a===i).length);}}
 return out;
}
function submit(r,p,b,error){
 const q=r.questions[r.i], n=b.answer;
 if(r.phase!=='question'||b.i!==r.i||(b.phase!==undefined&&b.phase!==r.phase))error(409,'Diese Frage ist nicht mehr offen.');
 if(Date.now()<r.startsAt)error(409,'Erst lesen. Die Antwortzeit hat noch nicht begonnen.');
 if(r.answers.has(p.id))error(409,'Deine Eingabe ist schon gespeichert.');
 if(q.type==='estimate'?typeof n!=='number'||!Number.isFinite(n)||Math.abs(n)>1e12:!Number.isInteger(n)||n<0||n>3)error(400,'Antwort ungültig.');
 r.answers.set(p.id,n);
}
module.exports={pick,close,question,submit,startClock};
