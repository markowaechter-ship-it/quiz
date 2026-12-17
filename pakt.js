'use strict';
const bonus=50;
const roundList=(r,index)=>r.pacts.get(index)||[];
const lives=p=>p.status==='pending'||p.status==='accepted';
const involved=(p,id)=>p.from===id||p.to===id;
const canArrange=r=>!r.solo&&r.players.size>1&&(r.phase==='lobby'||r.phase==='result')&&
 ['classic','weird'].includes(r.questions[r.i+1]?.type||(r.questions[r.i+1]?'classic':'end'));

function snapshot(r,player){
 if(r.solo||r.players.size<2||r.phase==='end')return undefined;
 const round=r.i+1, upcoming=roundList(r,round), current=roundList(r,r.i);
 const describe=p=>({from:r.players.get(p.from).name,to:r.players.get(p.to).name,...(p.result?{result:p.result}:{})});
 const busy=id=>upcoming.some(p=>lives(p)&&involved(p,id));
 const eligible=canArrange(r);
 const incoming=eligible&&player&&upcoming.find(p=>p.to===player.id&&p.status==='pending');
 const sent=player&&upcoming.find(p=>p.from===player.id&&(p.status==='pending'||p.status==='declined'));
 const targets=eligible&&player&&!r.pactUsed.has(player.id)&&!busy(player.id)?
  [...r.players.values()].filter(x=>x.id!==player.id&&!busy(x.id)).map(x=>x.name):[];
 return {round,game:r.game,bonus,targets,
  ...(incoming?{incoming:describe(incoming).from}:{}),
  ...(sent?{sent:{to:describe(sent).to,status:sent.status}}:{}),
  upcoming:upcoming.filter(x=>x.status==='accepted').map(describe),
  current:current.filter(x=>x.status==='accepted').map(describe)};
}

function act(r,player,body,error){
 if(!canArrange(r)||body.round!==r.i+1||body.game!==r.game)
  error(409,'Diese Frage ist schon gestartet oder eignet sich nicht für einen Pakt.');
 const list=roundList(r,body.round);
 if(body.action==='invite'){
  if(r.pactUsed.has(player.id))error(409,'Du hast deine Pakt-Einladung für diese Partie schon genutzt.');
  const target=[...r.players.values()].find(x=>x.name===body.target&&x.id!==player.id);
  if(!target)error(400,'Wähle eine andere Person.');
  if(list.some(p=>lives(p)&&(involved(p,player.id)||involved(p,target.id))))error(409,'Eine der beiden Personen hat für diese Frage bereits einen Pakt oder eine Einladung.');
  list.push({from:player.id,to:target.id,status:'pending'});
  r.pacts.set(body.round,list);r.pactUsed.add(player.id);
 }else if(body.action==='accept'||body.action==='decline'){
  const pact=list.find(p=>p.to===player.id&&p.status==='pending');
  if(!pact)error(409,'Du hast für diese Frage keine offene Einladung.');
  pact.status=body.action==='accept'?'accepted':'declined';
 }else error(400,'Diese Pakt-Aktion gibt es nicht.');
}

function score(r,question,answers=r.answers){
 if(!r.pacts)return;
 for(const p of roundList(r,r.i)){
  if(p.status!=='accepted'||p.result)continue;
  const correct=id=>answers.has(id)&&answers.get(id)===question.correct;
  const from=correct(p.from), to=correct(p.to);
  p.result=from&&to?'both':from?'from':to?'to':'neither';
  if(p.result==='both')for(const id of [p.from,p.to])r.players.get(id).score+=bonus;
 }
}
module.exports={snapshot,act,score};
