'use strict';
const {randomInt}=require('node:crypto');
const rounds=[
 {type:'estimate',category:'Tierwelt',text:'Wie viele Herzen hat ein Oktopus?',value:3,unit:'Herzen'},
 {type:'bluff',category:'Wortsalat',text:'Was ist eine Pusteblume in der Sprache der Botanik?',truth:'Der Fruchtstand des Löwenzahns',decoys:['Eine Blüte, die nur bei Sturm aufgeht','Eine Wildtulpe mit hohlem Stängel','Eine Moosart mit weissen Sporen']},
 {type:'estimate',category:'Sport',text:'Wie viele Felder hat ein normales Schachbrett?',value:64,unit:'Felder'},
 {type:'bluff',category:'Tierwelt',text:'Was ist ein Kakapo?',truth:'Ein flugunfähiger Papagei',decoys:['Ein Frosch, der in Bäumen schläft','Ein kleiner Hund aus Japan','Ein Tiefseefisch mit Schnabel']},
 {type:'estimate',category:'Schweiz',text:'Wie viele Kantone hat die Schweiz?',value:26,unit:'Kantone'},
 {type:'bluff',category:'Kurioses',text:'Was bezeichnet das Wort «Agraffe» unter anderem?',truth:'Eine verzierte Schliessklammer',decoys:['Den Schaum auf jungem Apfelsaft','Eine besonders kleine Kirchenorgel','Eine Giraffe mit auffallend kurzem Hals']}
];
const modes={classic:'Klassiker',estimate:'Schätzduell',bluff:'Bluffrunde'};
const norm=s=>s.normalize('NFKC').trim().toLocaleLowerCase('de-CH').replace(/[^\p{L}\p{N}]+/gu,'');
function pick(demo){
 const classics=demo.slice();for(let i=classics.length-1;i>0;i--){const j=randomInt(i+1);[classics[i],classics[j]]=[classics[j],classics[i]];}
 return [classics[0],rounds[0],rounds[1],classics[1],rounds[2],rounds[3],classics[2],rounds[4],rounds[5]];
}
function vote(r,q){
 const seen=new Set([norm(q.truth)]), list=[{text:q.truth,truth:true}];
 for(const [author,text] of r.bluffs){const k=norm(text);if(!seen.has(k)){seen.add(k);list.push({text,author});}}
 for(const text of q.decoys){if(list.length>=4)break;const k=norm(text);if(!seen.has(k)){seen.add(k);list.push({text});}}
 r.ballot=list.map((item,id)=>({...item,id}));
 for(let i=list.length-1;i>0;i--){const j=randomInt(i+1);[r.ballot[i],r.ballot[j]]=[r.ballot[j],r.ballot[i]];}
 r.phase='vote';r.deadline=Date.now()+r.duration;
}
function close(r){
 const q=r.questions[r.i],type=q.type||'classic';
 const add=(id,n)=>{if(r.players.has(id))r.players.get(id).score+=n};
 if(type==='bluff'&&r.phase==='bluff'){vote(r,q);return;}
 r.phase='result';
 for(const [id,answer] of r.answers){
  if(type==='estimate')add(id,Math.max(0,100-Math.round(100*Math.abs(answer-q.value)/Math.max(1,Math.abs(q.value)))));
  else if(type==='bluff'){const item=r.ballot.find(o=>o.id===answer);if(item?.truth)add(id,100);else if(item?.author&&item.author!==id)add(item.author,30);}
  else if(answer===q.correct)add(id,100);
 }
}
function question(r,p){
 const q=r.questions[r.i];if(!q||r.phase==='end')return null;
 const closed=r.phase==='result',type=q.type||'classic';
 const out={type,mode:modes[type],category:q.category,text:q.text};
 if(type==='estimate'){out.unit=q.unit;if(closed){out.value=q.value;out.guesses=[...r.answers.entries()].map(([id,value])=>({name:r.players.get(id).name,value,gap:Math.abs(value-q.value)})).sort((a,b)=>a.gap-b.gap);}}
 else if(type==='bluff'){
  if(r.phase==='vote'||closed)out.ballot=r.ballot.map(({id,text,author,truth})=>({id,text,own:!!p&&author===p.id,...(closed?{truth:!!truth,author:author?r.players.get(author).name:null,votes:[...r.answers.values()].filter(v=>v===id).length}:{})}));
 }else{out.options=q.options;if(closed){out.correct=q.correct;out.counts=q.options.map((_,i)=>[...r.answers.values()].filter(a=>a===i).length);}}
 return out;
}
function submit(r,p,b,error){
 const q=r.questions[r.i],n=b.answer;
 if(!['question','bluff','vote'].includes(r.phase)||b.i!==r.i||b.phase!==r.phase&&!(b.phase===undefined&&r.phase==='question'&&!q?.type))error(409,'Diese Phase ist nicht mehr offen.');
 const target=r.phase==='bluff'?r.bluffs:r.answers;
 if(target.has(p.id))error(409,'Deine Eingabe ist schon gespeichert.');
 if(r.phase==='bluff'){
  if(typeof n!=='string'||n.trim().length>90||norm(n).length<2)error(400,'Schreib einen Bluff mit 2 bis 90 Zeichen.');
  if(norm(n)===norm(q.truth)||q.decoys.some(x=>norm(x)===norm(n)))error(400,'Such dir bitte einen anderen Bluff.');
  if([...target.values()].some(x=>norm(x)===norm(n)))error(409,'Diesen Bluff hat schon jemand eingereicht. Versuch einen anderen.');
  target.set(p.id,n.trim());
 }else if(r.phase==='vote'){
  const item=r.ballot.find(o=>o.id===n);if(!item||item.author===p.id)error(400,'Wähl eine andere Antwort.');
  target.set(p.id,n);
 }else{
  if(q.type==='estimate'?typeof n!=='number'||!Number.isFinite(n)||Math.abs(n)>1e12:!Number.isInteger(n)||n<0||n>3)error(400,'Antwort ungültig.');
  target.set(p.id,n);
 }
}
module.exports={pick,close,question,submit};
