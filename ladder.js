'use strict';
const {randomInt}=require('node:crypto');
const steps=Object.freeze([50,150,300,600,1000,1800,3000,5000]);
const saves=Object.freeze([2,4]);
const intro='Eine falsche Antwort beendet den Lauf. Nach Frage 3 und 5 bleiben deine Punkte gesichert.';
const endpoint='Letzte Frage. Ein richtiger Tipp bringt dich ans Ziel.';
const anchors=new Map([
 ['Wie viele Ringe hat das olympische Symbol?',0],
 ['Wie heisst der Cowboy aus «Toy Story»?',1],
 ['Wie viele Lungenflügel hat ein Mensch normalerweise?',0],
 ['Wie viele Grad hat ein rechter Winkel?',1],
 ['Welches Gas macht den grössten Teil der trockenen Erdatmosphäre aus?',4],
 ['Welcher Begriff beschreibt die Zerlegung von weissem Licht in verschiedene Farben, etwa in einem Prisma?',7],
 ['Was bezeichnet der Siedepunkt einer Flüssigkeit bei festem Druck?',9],
 ['Was bedeutet die Angabe «Zodiakallicht» in der Astronomie?',10],
 ['Welches Prinzip erklärt, warum sich ein Druck in einer ruhenden eingeschlossenen Flüssigkeit in alle Richtungen überträgt?',10],
]);
const technical=/\b(?:[a-zäöü]*ionen|isotop[a-z]*|chromatograf\w*|oxid\w*|mohs|reflexionswinkel|phasenlage|ausdehnungskoeffizient|elektromagnet\w*|dampfdruck|eigenfrequenz|thermoelement|dehnungsmessstreifen|drehmoment|gravitation|massenzahl|metamorph\w*|zodiakallicht|brechungsindex|wellenlänge|korrelation|varianz|syllogismus|gezeitenkräfte|polarisiert|isotherm|tekton\w*)\b/i;
const familiar=/\b(?:fussball|velos?|fahrplan|zahnbürste|obst|obstbaum|vier gewinnt|ballon|katze|hunde?|zug|bus|ampel|schultheke|haltestelle|apfel|uhr|rechnen|mikrowelle|brotsorte)\b/i;
const key=s=>s.trim().replace(/\s+/g,' ').toLowerCase();

// Deterministic estimate, not a claim that every question has been factually difficulty-rated.
// Curated anchors take precedence; other signals approximate reading load and knowledge specificity.
function difficulty(q){
 if(anchors.has(q.text))return anchors.get(q.text);
 const t=q.text, answer=q.options?.[q.correct]||'';
 const opts=q.options||[];
 let score=4;
 if(t.length<=54)score-=1;
 if(t.length>100)score+=1;
 if(t.length>145)score+=1;
 if(familiar.test(t))score-=1;
 if(technical.test(t)||technical.test(answer))score+=3;
 if(answer.length>50)score+=1;
 if(/\b(?:jahrhundert|jahrtausend|ordnung|geologische\w*|umgangssprachlich|sprachfamilie|sonderzeichen)\b/i.test(t))score+=1;
 if(/\b(?:1[0-9]{3}|20[0-9]{2})\b/.test(t))score+=1;
 if(opts.length===4&&opts.every(s=>/^\d[\d.,’' ]*$/.test(s.trim())))score-=1;
 return Math.min(10,Math.max(0,score));
}

function pick(pool,previous=[],played=new Set()){
 const verlauf=require('./verlauf'), old=q=>played.has(verlauf.key(q.text))||verlauf._recent.has(verlauf.key(q.text));
 const avoid=new Set(previous.map(q=>key(q.text))), seen=new Set();
 const unique=pool.filter(q=>{
  const k=key(q.text);
  if(seen.has(k))return false;
  seen.add(k);return true;
 });
 const ranked=unique.map(q=>({q,score:difficulty(q)})).sort((a,b)=>a.score-b.score);
 if(ranked.length<steps.length)throw new RangeError('Für die Punkte-Leiter werden acht verschiedene Fragen benötigt.');
 const chosen=new Set(), categories=new Set(), selected=[];
 for(let i=0;i<steps.length;i++){
  const from=Math.floor(i*ranked.length/steps.length),to=Math.floor((i+1)*ranked.length/steps.length);
  const band=ranked.slice(from,to).filter(e=>!chosen.has(e));
  const remaining=ranked.filter(e=>!chosen.has(e));
  const unseen=remaining.filter(e=>!avoid.has(key(e.q.text)));
  const fresh0=unseen.filter(e=>!old(e.q));
  const eligible=fresh0.length?fresh0:unseen;
  // Do not repeat a previous question while any unseen material is still available.
  const all=eligible.length?eligible:remaining;
  const fresh=all.filter(e=>!categories.has(e.q.category));
  const allowed=fresh.length?fresh:all;
  const allowedSet=new Set(allowed);
  let candidates=band.filter(e=>allowedSet.has(e));
  if(!candidates.length){
   // If a band has no unused category, choose the closest difficulty elsewhere.
   const target=ranked[Math.floor((from+to-1)/2)].score;
   const distance=Math.min(...allowed.map(e=>Math.abs(e.score-target)));
   candidates=allowed.filter(e=>Math.abs(e.score-target)===distance);
  }
  const item=candidates[randomInt(candidates.length)];
  selected.push(item);chosen.add(item);categories.add(item.q.category);
 }
 // Adjacent-class fallbacks can change relative placement; never move backwards in difficulty.
 return selected.sort((a,b)=>a.score-b.score).map(({q},i)=>({...q,...(i===0?{showBeat:intro}:i===steps.length-1?{showBeat:endpoint}:{})}));
}

const setup=()=>({cleared:0,bank:0,failed:false,cashedOut:false});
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
function canCashOut(r){
 const a=r.ladder;
 if(!a||!r.solo||r.phase!=='result'||r.i!==4||a.failed||a.cashedOut||a.cleared!==5||a.bank!==steps[4]||r.retry?.round===r.i)return false;
 const player=r.players.values().next().value;
 const question=r.questions[r.i];
 return !!player&&!!question&&r.answers.has(player.id)&&r.answers.get(player.id)===question.correct;
}
function cashOut(r){
 if(!canCashOut(r))return false;
 r.ladder.cashedOut=true;
 return true;
}
function snapshot(r){
 const a=r.ladder;
 if(!a)return undefined;
 return {cleared:a.cleared,bank:a.bank,failed:a.failed,steps,saves,won:a.cleared===steps.length,
  justSaved:r.phase==='result'&&!a.failed&&saves.includes(r.i),
  canCashOut:canCashOut(r),cashedOut:!!a.cashedOut};
}
module.exports={steps,saves,pick,setup,close,snapshot,cashOut,difficulty};
