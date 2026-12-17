'use strict';
const {randomInt}=require('node:crypto');
const steps=Object.freeze([50,150,300,600,1000,1800,3000,5000]);
const saves=Object.freeze([2,4]);
const intro='Eine falsche Antwort beendet den Lauf. Nach Frage 3 und 5 bleiben deine Punkte gesichert.';

function pick(pool,previous=[]){
 const avoid=new Set(previous.map(q=>q.text)), available=pool.filter(q=>!avoid.has(q.text)), selected=[];
 for(let i=0;i<steps.length;i++){
  const categories=new Set(selected.map(q=>q.category));
  const fresh=available.filter(q=>!categories.has(q.category));
  const candidates=fresh.length?fresh:available;
  const q=candidates[randomInt(candidates.length)];
  available.splice(available.indexOf(q),1);
  selected.push({...q,...(i===0?{showBeat:intro}:i===steps.length-1?{showBeat:'Letzte Frage. Ein richtiger Tipp bringt dich ans Ziel.'}:{})});
 }
 return selected;
}
const setup=()=>({cleared:0,bank:0,failed:false});
function close(r,q){
 const a=r.ladder, player=r.players.values().next().value;
 if(r.answers.get(player?.id)===q.correct){
  a.cleared=r.i+1;
  if(saves.includes(r.i))a.bank=steps[r.i];
  if(player)player.score=steps[r.i];
 }else{
  a.failed=true;
  if(player)player.score=a.bank;
 }
}
function snapshot(r){
 const a=r.ladder;
 if(!a)return undefined;
 return {cleared:a.cleared,bank:a.bank,failed:a.failed,steps,saves,won:a.cleared===steps.length,
  justSaved:r.phase==='result'&&!a.failed&&saves.includes(r.i)};
}
module.exports={steps,saves,pick,setup,close,snapshot};
