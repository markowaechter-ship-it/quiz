'use strict';
const {randomInt}=require('node:crypto');
const show=require('./gameshow'),pact=require('./pakt'),retry=require('./zweite-chance'),ladder=require('./ladder'),stechen=require('./stechen');
const rounds=[
 {type:'estimate',category:'Vögel & andere Tiere',text:'Wie viele Herzen hat ein Oktopus?',value:3,unit:'Herzen'},
 {type:'estimate',category:'Brett- & Denkspiele',text:'Wie viele Felder hat ein normales Schachbrett?',value:64,unit:'Felder'},
 {type:'estimate',category:'Schweiz: Kultur & Symbole',text:'Wie viele Kantone hat die Schweiz?',value:26,unit:'Kantone'},
 {type:'estimate',category:'Physik',text:'Bei wie vielen Grad Celsius gefriert reines Wasser bei normalem Luftdruck?',value:0,unit:'°C'},
];
const modes={classic:'Klassiker',estimate:'Schätzduell',weird:'Denkfalle',crowd:'Was tippt die Runde?'};
function pick(demo){
 const classics=demo.slice();for(let i=classics.length-1;i>0;i--){const j=randomInt(i+1);[classics[i],classics[j]]=[classics[j],classics[i]];}
 return rounds.flatMap((round,i)=>[classics[i],round]);
}
const pickShow=(pool,solo,prior)=>show.pick(pool,rounds,solo,prior);
const tally=(q,answers)=>q.options.map((_,i)=>answers.filter(n=>n===i).length);
const leaders=counts=>counts.flatMap((n,i)=>n&&n===Math.max(...counts)?[i]:[]);
function startClock(r,phase,text){
 const reading=r.controllerOnly?Math.max(5000,Math.min(15000,Math.ceil(text.length/19)*1000)):0;
 r.phase=phase;r.startsAt=Date.now()+reading;r.deadline=r.startsAt+r.duration;
}
const bananaCost=1;
function canThrowBanana(r){
 const upcoming=r.questions[r.i+1];
 return !r.solo&&r.players.size>=2&&(r.phase==='lobby'||r.phase==='result')&&upcoming&&(upcoming.type||'classic')==='classic';
}
function bananaState(r,p){
 if(r.solo||r.players.size<2)return undefined;
 const list=i=>[...(r.bananas.get(i)?.values()||[])];
 const display=({from,to,hit,loss})=>({from:r.players.get(from).name,to:r.players.get(to).name,...(hit===undefined?{}:{hit,loss})});
 const queued=list(r.i+1);
 const used=p?r.bananaUsed.has(p.id):undefined;
 return {cost:bananaCost,used,round:r.i+1,targets:p&&!used&&canThrowBanana(r)?[...r.players.values()].filter(x=>x.id!==p.id&&!queued.some(j=>j.to===x.id)).map(x=>x.name):[],
  upcoming:queued.map(display),current:list(r.i).map(display)};
}
function throwBanana(r,p,b,error){
 if(!canThrowBanana(r)||b.round!==r.i+1)error(409,'Die Bananenschale ist nur vor einer Klassikerfrage verfügbar.');
 if(r.bananaUsed.has(p.id))error(409,'Du hast deinen Joker schon eingesetzt.');
 const target=[...r.players.values()].find(x=>x.id!==p.id&&x.name===b.target);
 if(!target)error(400,'Wähle eine andere Person.');
 const queued=r.bananas.get(b.round)||new Map();
 if(queued.has(target.id))error(409,'Diese Person hat für die nächste Frage schon eine Bananenschale.');
 queued.set(target.id,{from:p.id,to:target.id});r.bananas.set(b.round,queued);r.bananaUsed.add(p.id);
}
function close(r){
 const q=r.questions[r.i],type=q.type||'classic';
 const add=(id,n)=>{if(r.players.has(id))r.players.get(id).score+=n};
 const winners=type==='crowd'?leaders(tally(q,[...r.answers.values()])):[];
 r.phase='result';r.revealedAt=Date.now();
 if(r.ladder){ladder.close(r,q);return;}
 if(q.tiebreak){stechen.close(r,q);return;}
 for(const [id,answer] of r.answers){
  if(type==='estimate')add(id,Math.max(0,100-Math.round(100*Math.abs(answer-q.value)/Math.max(1,Math.abs(q.value)))));
  else if(type==='crowd'?winners.includes(answer):answer===q.correct)add(id,retry.points(r)??(q.finale?200:100));
 }
 const initial=r.retry?.initial??r.answers;
 for(const trap of r.bananas.get(r.i)?.values()||[]){
  trap.hit=initial.get(trap.to)!==q.correct;
  const loser=r.players.get(trap.hit?trap.to:trap.from);
  trap.loss=Math.min(loser.score,bananaCost);
  loser.score-=trap.loss;
 }
 pact.score(r,q,initial);
}
function question(r,p){
 const q=r.questions[r.i];if(!q||r.phase==='end')return null;
 const closed=r.phase==='result',type=q.type||'classic';
 const out={type,mode:r.ladder?'Solo-Leiter':q.tiebreak?'Stechen':q.finale?'Doppelt-Finale':modes[type],category:q.category,text:q.text,points:r.ladder?ladder.steps[r.i]:q.tiebreak?1:retry.points(r)??(q.finale?200:100)};
 const answers=[...r.answers.values()];
 const counts=q.options?tally(q,answers):[], winners=type==='crowd'?leaders(counts):[];
 if(q.showBeat&&!r.retry){out.cue=q.showBeat;}
 if(closed&&r.show)out.comment=r.retry?(counts[q.correct]?'Die zweite Chance hat sich gelohnt.':'Zwei Versuche. Die Frage hat heute gewonnen.'):show.commentary(q,answers,counts,winners);
 if(q.tiebreak){out.tiebreak=stechen.snapshot(r,p);if(closed)out.comment=stechen.comment(r);}
 if(type==='estimate'){out.unit=q.unit;if(closed){out.value=q.value;out.guesses=[...r.answers.entries()].map(([id,value])=>({name:r.players.get(id).name,value,gap:Math.abs(value-q.value)})).sort((a,b)=>a.gap-b.gap);}}
 else{out.options=q.options;if(closed){out.correct=q.correct;out.counts=counts;if(type==='crowd')out.winners=winners;}}
 return out;
}
function submit(r,p,b,error){
 const q=r.questions[r.i], n=b.answer;
 if(r.phase!=='question'||b.i!==r.i||(b.phase!==undefined&&b.phase!==r.phase))error(409,'Diese Frage ist nicht mehr offen.');
 if(Date.now()<r.startsAt)error(409,'Erst lesen. Die Antwortzeit hat noch nicht begonnen.');
 if(Boolean(b.retry)!==Boolean(r.retry)||(b.game!==undefined&&b.game!==r.game))error(409,'Diese Antwort gehört nicht zum aktuellen Versuch.');
 if(retry.isRepeat(r,p,n))error(409,'Wähle einen anderen Tipp für die zweite Chance.');
 if(!stechen.mayAnswer(r,p))error(409,'Beim Stechen spielen nur die Punktgleichen.');
 if(r.answers.has(p.id))error(409,'Deine Eingabe ist schon gespeichert.');
 if(q.type==='estimate'?typeof n!=='number'||!Number.isFinite(n)||Math.abs(n)>1e12:!Number.isInteger(n)||n<0||n>3)error(400,'Antwort ungültig.');
 r.answers.set(p.id,n);
}
module.exports={pick,pickShow,close,question,submit,startClock,bananaState,throwBanana};
