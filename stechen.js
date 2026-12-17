'use strict';
const {randomInt}=require('node:crypto');

// Sudden-death estimate round. When the last question is over and two or
// more players share first place, only those players get one more estimate
// question. Whoever is closest gets one extra point and wins. If they are
// equally close again, the next "Weiter" starts another tiebreak.
const bank=[
 ['Musik & Instrumente','Wie viele Tasten hat ein klassisches Klavier?',88,'Tasten'],
 ['Körper & Gesundheit','Wie viele Knochen hat ein erwachsener Mensch?',206,'Knochen'],
 ['Geschichte','In welchem Jahr fiel die Berliner Mauer?',1989,''],
 ['Schweiz: Orte & Landschaft','Wie hoch ist das Matterhorn?',4478,'Meter'],
 ['Politik & Welt','Wie viele Staaten sind Mitglied der UNO?',193,'Staaten'],
 ['Schweiz: Orte & Landschaft','Wie lang ist der Gotthard-Basistunnel?',57,'Kilometer'],
 ['Weltraum','In welchem Jahr landeten erstmals Menschen auf dem Mond?',1969,''],
 ['Weltraum','Wie weit ist der Mond im Mittel von der Erde entfernt?',384400,'Kilometer'],
 ['Körper & Gesundheit','Wie viele Zähne hat ein erwachsener Mensch mit Weisheitszähnen?',32,'Zähne'],
 ['Zahlen & Zeit','Wie viele Sekunden hat eine Stunde?',3600,'Sekunden'],
 ['Schweiz: Orte & Landschaft','Wie tief ist der Genfersee an seiner tiefsten Stelle?',310,'Meter'],
 ['Brett- & Denkspiele','Wie viele Felder hat ein Sudoku?',81,'Felder'],
].map(([category,text,value,unit])=>({type:'estimate',tiebreak:true,category,text,value,unit}));

const current=r=>r.tiebreak?.round===r.i?r.tiebreak:undefined;

function start(r){
 if(r.solo||r.ladder||r.players.size<2)return false;
 const players=[...r.players.values()], top=Math.max(...players.map(p=>p.score));
 const tied=players.filter(p=>p.score===top).map(p=>p.id);
 if(tied.length<2)return false;
 const used=new Set(r.questions.map(q=>q.text)), fresh=bank.filter(q=>!used.has(q.text)), pool=fresh.length?fresh:bank;
 r.questions.push({...pool[randomInt(pool.length)]});
 r.tiebreak={ids:tied,round:r.questions.length-1,winners:null};
 return true;
}

// How many answers the current round waits for before it can be revealed.
const expected=r=>current(r)?.ids.length??r.players.size;

function mayAnswer(r,p){const t=current(r);return !t||t.ids.includes(p.id);}

function close(r,q){
 const t=current(r);
 const gaps=[...r.answers].filter(([id])=>t.ids.includes(id)).map(([id,n])=>[id,Math.abs(n-q.value)]);
 const best=Math.min(...gaps.map(g=>g[1]));
 const winners=gaps.filter(g=>g[1]===best).map(g=>g[0]);
 t.winners=winners.length===1?winners:[];
 for(const id of t.winners)r.players.get(id).score+=1;
}

function snapshot(r,p){
 const t=current(r);if(!t)return undefined;
 const name=id=>r.players.get(id)?.name;
 return {players:t.ids.map(name).filter(Boolean),playing:p?t.ids.includes(p.id):false,winner:t.winners?.length?name(t.winners[0]):undefined,again:Array.isArray(t.winners)&&!t.winners.length};
}

function comment(r){
 const s=snapshot(r);
 return s.winner?s.winner+' gewinnt das Stechen!':'Wieder Gleichstand! Es gibt noch ein Stechen.';
}

module.exports={start,expected,mayAnswer,close,snapshot,comment,bank};
