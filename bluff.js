'use strict';
const {randomInt}=require('node:crypto');

// Bluff round (multiplayer only), in two steps within one question:
//  1. write: everyone invents a believable but wrong answer.
//  2. vote:  the real answer is mixed with all bluffs; everyone picks one.
// Points: 100 for finding the real answer, 50 for each person fooled by your bluff.
// A bluff that is (almost) the real answer is dropped: no points for honesty.

const bank=[
 ['Was ist ein «Petschaft»?','Ein Stempel zum Siegeln'],
 ['Was ist ein «Hagestolz»?','Ein eingefleischter älterer Junggeselle'],
 ['Was ist ein «Bovist»?','Ein Pilz, der beim Drücken Sporen staubt'],
 ['Was ist «Zinnober»?','Ein rotes Mineral'],
 ['Was ist eine «Schabracke»?','Eine verzierte Satteldecke'],
 ['Was sind «Gamaschen»?','Überzüge für Schuh und Unterschenkel'],
 ['Was ist ein «Plumeau»?','Ein dickes Federbett'],
 ['Wozu dient eine «Schnurrbarttasse»?','Ein Steg hält den Bart beim Trinken trocken'],
 ['Was ist eine «Galionsfigur»?','Die Figur vorne am Bug eines Segelschiffs'],
 ['Was misst ein «Anemometer»?','Die Windgeschwindigkeit'],
 ['Was misst ein «Hygrometer»?','Die Luftfeuchtigkeit'],
 ['Wovor fürchtet man sich bei «Hippopotomonstrosesquippedaliophobie»?','Vor langen Wörtern'],
 ['Was ist ein «Quacksalber»?','Ein Betrüger, der sich als Heiler ausgibt'],
 ['Was ist «Kummerspeck»?','Gewicht, das man sich aus Frust anisst'],
 ['Was ist ein «Tausendsassa»?','Jemand, der sehr vieles kann'],
 ['Was war ein «Pfeffersack»?','Ein Spottname für reiche Kaufleute'],
 ['Was ist ein «Lindwurm»?','Ein drachenartiges Fabelwesen'],
 ['Was ist eine «Trilobite»?','Ein ausgestorbener Gliederfüsser aus dem Meer'],
 ['Was macht ein «Sommelier»?','Er berät Gäste zum Wein'],
 ['Was ist ein «Kaleidoskop»?','Ein Rohr mit Spiegeln, das bunte Muster zeigt'],
 ['Was ist eine «Mansarde»?','Ein Zimmer direkt unter dem Dach'],
 ['Was ist ein «Origami»?','Die japanische Kunst des Papierfaltens'],
 ['Was ist «Fisimatenten» machen?','Ausflüchte und unnötige Umstände machen'],
 ['Was ist ein «Pumpernickel»?','Ein dunkles Roggenbrot'],
].map(([text,answer])=>({type:'bluff',category:'Bluff',text,answer}));

const norm=s=>String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const MAX=60;

const isBluff=q=>q?.type==='bluff';
const stage=r=>r.bluff?.round===r.i?r.bluff.stage:'write';

// Called when the next question starts. Writing gets more time than tapping.
function begin(r){
 const q=r.questions[r.i];
 if(!isBluff(q))return;
 r.bluff={round:r.i,stage:'write',fakes:new Map(),options:null,owner:null};
 r.deadline=r.startsAt+Math.max(45000,r.duration);
}

function submitWrite(r,p,value,error){
 if(typeof value!=='string')error(400,'Schreib eine erfundene Antwort.');
 const text=value.replace(/\s+/g,' ').trim().slice(0,MAX);
 if(text.length<2)error(400,'Dein Bluff ist zu kurz.');
 return text;
}

// All bluffs are in (or time is up): build the answer list and start voting.
// Returns true when the round goes on instead of closing.
function maybeVote(r,startClock){
 const q=r.questions[r.i];
 if(!isBluff(q)||stage(r)!=='write'||r.phase!=='question')return false;
 const b=r.bluff, truth=norm(q.answer), seen=new Set([truth]);
 const entries=[{text:q.answer,owner:null}];
 b.honest=[];
 for(const [id,text] of r.answers){
  if(!r.players.has(id))continue;
  const n=norm(text);
  if(n===truth||truth.includes(n)&&n.length>=truth.length*.6){b.honest.push(id);continue;}
  if(seen.has(n)){const same=entries.find(e=>norm(e.text)===n);same.owners.push(id);continue;}
  seen.add(n);entries.push({text,owner:id,owners:[id]});
 }
 for(let i=entries.length-1;i>0;i--){const j=randomInt(i+1);[entries[i],entries[j]]=[entries[j],entries[i]];}
 b.stage='vote';
 b.options=entries.map(e=>e.text);
 b.owners=entries.map(e=>e.owners||[]);
 b.correct=entries.findIndex(e=>e.owner===null);
 r.answers=new Map();
 startClock(r,'question',q.text+' '+b.options.join(' '));
 return true;
}

function submitVote(r,p,n,error){
 const b=r.bluff;
 if(!Number.isInteger(n)||n<0||n>=b.options.length)error(400,'Antwort ungültig.');
 if(b.owners[n].includes(p.id))error(409,'Auf deinen eigenen Bluff kannst du nicht tippen.');
 return n;
}

function close(r,q,add){
 const b=r.bluff;if(!b||b.round!==r.i)return;
 b.fooled=b.owners.map(()=>[]);
 for(const [id,n] of r.answers){
  if(n===b.correct)add(id,100);
  else if(b.owners[n]){b.fooled[n].push(id);for(const owner of b.owners[n])add(owner,50);}
 }
}

// What players see. Votes and owners stay hidden until the reveal.
function snapshot(r,p,closed){
 const b=r.bluff, s=stage(r);
 const out={stage:s};
 if(s==='write'){out.mine=p?r.answers.get(p.id):undefined;return out;}
 out.options=b.options;
 if(p){const own=b.owners.findIndex(o=>o.includes(p.id));if(own>=0)out.own=own;}
 if(closed){
  const name=id=>r.players.get(id)?.name||'?';
  out.correct=b.correct;
  out.counts=b.options.map((_,i)=>[...r.answers.values()].filter(n=>n===i).length);
  out.bluffs=b.options.map((text,i)=>({text,authors:b.owners[i].map(name),fooled:(b.fooled?.[i]||[]).map(name),truth:i===b.correct})).filter(x=>!x.truth);
  out.honest=(b.honest||[]).map(name);
 }
 return out;
}

function comment(r){
 const b=r.bluff;if(!b?.fooled)return undefined;
 const name=id=>r.players.get(id)?.name;
 let best=-1,bestN=0;
 b.fooled.forEach((list,i)=>{if(list.length>bestN){bestN=list.length;best=i;}});
 if(b.honest?.length)return name(b.honest[0])+' hat aus Versehen die Wahrheit geschrieben. Ehrlichkeit gibt hier leider keine Punkte.';
 if(best>=0&&bestN>=2)return b.owners[best].map(name).join(' und ')+' hat '+bestN+' Leute reingelegt. Pokerface des Abends!';
 if(best>=0)return name(b.fooled[best][0])+' ist auf den Bluff von '+b.owners[best].map(name).join(' und ')+' reingefallen.';
 const right=[...r.answers.values()].filter(n=>n===b.correct).length;
 return right?'Alle Bluffs durchschaut. Ihr seid zu misstrauisch für diese Welt.':'Niemand hat die Wahrheit gefunden. Die Bluffs waren einfach zu gut.';
}

module.exports={bank,isBluff,stage,begin,submitWrite,maybeVote,submitVote,close,snapshot,comment,MAX};
