'use strict';

// Only the activating player gets this snapshot; never return the underlying votes or voter keys.
function isOpen(r,p,now){
 if(!p||!r.players.has(p.id)||r.solo||r.players.size<2||r.phase!=='question'||r.retry?.round===r.i||!Number.isInteger(r.game))return false;
 const q=r.questions[r.i],type=q?.type||'classic';
 return !!q&&(type==='classic'||type==='weird')&&Array.isArray(q.options)&&q.options.length===4&&
  now>=r.startsAt&&now<r.deadline;
}
function otherVotes(r,id){
 const counts=[0,0,0,0];let hasVote=false;
 for(const [voter,choice] of r.answers){
  if(voter===id||!r.players.has(voter)||!Number.isInteger(choice)||choice<0||choice>3)continue;
  counts[choice]++;hasVote=true;
 }
 return hasVote?counts:undefined;
}
function snapshot(r,p){
 if(!isOpen(r,p,Date.now()))return undefined;
 const shown=r.mitlaeufer?.shown.get(p.id);
 if(shown&&shown.game===r.game&&shown.i===r.i)return {available:false,counts:shown.counts};
 if(r.mitlaeufer?.used.has(p.id)||r.answers.has(p.id)||!otherVotes(r,p.id))return undefined;
 return {available:true};
}
function activate(r,p,b,error){
 if(!p||!r.players.has(p.id))return error(403,'Bitte zuerst beitreten.');
 if(!b||b.i!==r.i||b.game!==r.game||!isOpen(r,p,Date.now()))return error(409,'Der Mitläufer-Joker ist für diese Frage nicht verfügbar.');
 if(r.mitlaeufer?.used.has(p.id))return error(409,'Du hast den Mitläufer-Joker in dieser Partie schon eingesetzt.');
 if(r.answers.has(p.id))return error(409,'Setze den Mitläufer-Joker vor deiner Antwort ein.');
 const counts=otherVotes(r,p.id);
 if(!counts)return error(409,'Warte, bis jemand eine Antwort abgegeben hat.');
 const state=(r.mitlaeufer??={used:new Set(),shown:new Map()});
 state.used.add(p.id);
 state.shown.set(p.id,{game:r.game,i:r.i,counts:Object.freeze(counts)});
 return {available:false,counts};
}
module.exports={snapshot,activate};
