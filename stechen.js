'use strict';
const verlauf=require('./verlauf');

// Sudden-death estimate round. When the last question is over and two or
// more players share first place, only those players get one more estimate
// question. Whoever is closest gets one extra point and wins. If they are
// equally close again, the next "Weiter" starts another tiebreak.
const bank=require('./schaetzfragen.json').map(q=>({...q,tiebreak:true}));

const current=r=>r.tiebreak?.round===r.i?r.tiebreak:undefined;

function start(r){
 if(r.solo||r.ladder||r.players.size<2)return false;
 const players=[...r.players.values()], top=Math.max(...players.map(p=>p.score));
 const tied=players.filter(p=>p.score===top).map(p=>p.id);
 if(tied.length<2)return false;
 const [q]=verlauf.take(bank,1,verlauf.avoidSet(r.questions,r.seen));
 verlauf.mark([q]);r.seen?.add(verlauf.key(q.text));
 r.questions.push({...q});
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
