'use strict';
const {randomInt}=require('node:crypto');

const atDecision=r=>r.show&&!r.solo&&r.players.size>=2&&r.phase==='result'&&r.i===3;
const fact=q=>q.text.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();

function prepare(r,classics){
 if(!atDecision(r)||r.keller)return;
 // Map iteration is join order; strictly lower scores preserve the earliest tied player.
 let last;
 for(const p of r.players.values())if(!last||p.score<last.score)last=p;
 const used=new Set([...r.questions,...(r.previousQuestions||[])].filter(q=>q&&typeof q.text==='string').map(fact));
 const pool=new Map();
 for(const q of classics){
  if(!q||typeof q.text!=='string'||!q.text.trim()||(q.type||'classic')!=='classic'||
     typeof q.category!=='string'||!q.category.trim()||
     !Array.isArray(q.options)||q.options.length!==4||!Number.isInteger(q.correct)||q.correct<0||q.correct>=4||used.has(fact(q)))continue;
  if(!pool.has(q.category))pool.set(q.category,[]);
  pool.get(q.category).push(q);
 }
 if(!last||pool.size<3)return;
 const categories=[...pool.keys()], choices=new Map();
 for(let i=0;i<3;i++){
  const [label]=categories.splice(randomInt(categories.length),1), questions=pool.get(label);
  choices.set(label,questions[randomInt(questions.length)]);
 }
 r.keller={playerId:last.id,player:last.name,choices,chosen:null,game:r.game,applied:false};
}
function snapshot(r,p){
 const k=r.keller;
 if(!atDecision(r)||!k||k.game!==r.game)return undefined;
 return {player:k.player,choices:[...k.choices.keys()],canChoose:p?.id===k.playerId&&k.chosen===null,chosen:k.chosen};
}
function choose(r,p,b,error){
 const k=r.keller;
 if(!atDecision(r)||!k||k.game!==r.game||b?.game!==r.game)return error(409,'Die Kategorienwahl ist nicht mehr offen.');
 if(p?.id!==k.playerId)return error(403,'Nur das Schlusslicht kann die Kategorie wählen.');
 if(k.chosen!==null)return error(409,'Die Kategorie ist bereits gewählt.');
 if(typeof b.category!=='string'||!k.choices.has(b.category))return error(400,'Wähle eine der angebotenen Kategorien.');
 k.chosen=b.category;
}
function apply(r){
 const k=r.keller;
 if(!atDecision(r)||!k||k.game!==r.game||k.chosen===null||k.applied)return;
 const choice=k.choices.get(k.chosen), original=r.questions[4];
 if(!choice||!original||!r.questions[6])return;
 // Keep the crowd round, the estimate and the finale; replace the later classic.
 r.questions[4]={...choice,type:'classic',voice:r.questions[6].voice??randomInt(3),showBeat:''};
 r.questions[6]=original;
 k.applied=true;
}
module.exports={prepare,snapshot,choose,apply};
