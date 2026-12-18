'use strict';
const {randomInt}=require('node:crypto');

// Fun layer for multiplayer games:
//  - per-player statistics while the game runs,
//  - personal comments from Pixel after each reveal ("roasts"),
//  - awards before the final scoreboard,
//  - quick reactions players send from their phones to the big screen.
// Solo games and the solo ladder are left alone.

const active=r=>!r.solo&&!r.ladder&&r.players.size>=2;
const letter=i=>String.fromCharCode(65+i);
const pick=list=>list[randomInt(list.length)];
// A calendar year reads «5 Jahre daneben», every other unit stays as it is.
const gapText=(n,unit)=>fmt(n)+' '+(unit==='Jahr'?(n===1?'Jahr':'Jahre'):unit);
const fmt=n=>new Intl.NumberFormat('de-CH',{maximumFractionDigits:2}).format(n);

function stats(r,id){
 r.stats??=new Map();
 if(!r.stats.has(id))r.stats.set(id,{answered:0,time:0,correct:0,wrongStreak:0,rightStreak:0,worstStreak:0,fastest:null,lone:0,herd:0,bananas:0,bestGap:null});
 return r.stats.get(id);
}
function reset(r){r.stats=new Map();r.roast=null;r.reactions=[];}

// Remember how long each answer took (first attempt only).
function recordAnswer(r,p){
 if(!active(r)||r.retry)return;
 r.answerTimes??=new Map();
 if(r.answerTimes.round!==r.i){r.answerTimes=new Map();r.answerTimes.round=r.i;}
 r.answerTimes.set(p.id,Math.max(0,Date.now()-r.startsAt));
}

// Called after a round was scored. Updates stats and writes r.roast.
function afterClose(r,q,initial){
 r.roast=null;
 if(!active(r)||!q||q.tiebreak)return;
 const type=q.type||'classic', name=id=>r.players.get(id)?.name;
 const times=r.answerTimes?.round===r.i?r.answerTimes:new Map();
 const answers=[...(initial||r.answers)].filter(([id])=>r.players.has(id));
 const ideas=[]; // [priority, text]
 const say=(prio,text)=>ideas.push([prio,text]);

 for(const [id] of r.players)if(!answers.some(([a])=>a===id)){
  const st=stats(r,id);st.wrongStreak++;st.rightStreak=0;st.worstStreak=Math.max(st.worstStreak,st.wrongStreak);
  say(2,name(id)+' hat gar nicht geantwortet. Vermutlich steht '+name(id)+' gerade am Kühlschrank.');
 }
 for(const [id] of answers){const st=stats(r,id),t=times.get(id);st.answered++;if(t!==undefined)st.time+=t;}

 if(type==='estimate'){
  const gaps=answers.map(([id,v])=>[id,Math.abs(v-q.value),v]).sort((a,b)=>a[1]-b[1]);
  for(const [id,gap] of gaps){const st=stats(r,id),rel=gap/Math.max(1,Math.abs(q.value));if(st.bestGap===null||rel<st.bestGap)st.bestGap=rel;}
  if(gaps.length>=2){
   const [far]=gaps.slice(-1), [near]=gaps;
   if(far[1]>0&&far[1]>=Math.abs(q.value)*.5)say(3,name(far[0])+' lag '+gapText(far[1],q.unit)+' daneben. Respekt für so viel Selbstvertrauen.');
   if(near[1]>0&&near[1]<=Math.abs(q.value)*.05)say(3,name(near[0])+' war nur '+gapText(near[1],q.unit)+' daneben. Verdächtig nah.');
  }
 }else if(Array.isArray(q.options)){
  const counts=q.options.map((_,i)=>answers.filter(([,a])=>a===i).length), top=Math.max(...counts);
  const right=type==='crowd'?(id,a)=>counts[a]===top:(id,a)=>a===q.correct;
  const correct=answers.filter(([id,a])=>right(id,a)), wrong=answers.filter(([id,a])=>!right(id,a));
  for(const [id,a] of answers){
   const st=stats(r,id), ok=right(id,a), t=times.get(id);
   if(ok){st.correct++;st.rightStreak++;st.wrongStreak=0;if(t!==undefined&&(st.fastest===null||t<st.fastest))st.fastest=t;}
   else{st.wrongStreak++;st.rightStreak=0;st.worstStreak=Math.max(st.worstStreak,st.wrongStreak);}
   if(answers.length>=3&&counts[a]===1)st.lone++;
   if(answers.length>=3&&counts[a]===top&&top>1)st.herd++;
  }
  // Lone wolf on a wrong (or unpopular) option.
  if(answers.length>=3)for(const [id,a] of answers)if(counts[a]===1&&!right(id,a))
   say(4,type==='crowd'?name(id)+' hat als Einzige(r) «'+q.options[a]+'» gewählt. '+name(id)+' geht eigene Wege.':name(id)+' hat als Einzige(r) '+letter(a)+' getippt. Mutig. Falsch, aber mutig.');
  if(type!=='crowd'){
   if(correct.length===1&&answers.length>=3)say(5,'Nur '+name(correct[0][0])+' wusste es. Der Rest war sehr kreativ.');
   if(wrong.length===1&&answers.length>=3)say(5,'Alle richtig ausser '+name(wrong[0][0])+'. '+name(wrong[0][0])+' wollte nur, dass sich die anderen gut fühlen.');
   const fast=correct.map(([id])=>[id,times.get(id)]).filter(([,t])=>t!==undefined&&t<2500).sort((a,b)=>a[1]-b[1])[0];
   if(fast)say(3,name(fast[0])+' wusste es nach '+fmt(Math.max(.1,fast[1]/1000))+' Sekunden. Hat '+name(fast[0])+' die Frage überhaupt fertig gelesen?');
   const total=Math.max(1,r.deadline-r.startsAt);
   const late=correct.map(([id])=>[id,times.get(id)]).filter(([,t])=>t!==undefined&&t>total*.8)[0];
   if(late)say(3,name(late[0])+' hat bis zur letzten Sekunde gezittert. Und lag richtig!');
  }
 }
 for(const [id] of r.players){
  const st=stats(r,id);
  if([3,5,8].includes(st.wrongStreak))say(6,name(id)+', das ist die '+st.wrongStreak+'. falsche Antwort in Folge. Soll ich langsamer sprechen?');
  if(st.rightStreak===3||st.rightStreak===5)say(6,name(id)+' hat jetzt '+st.rightStreak+' richtige in Folge. Langsam wird es unheimlich.');
 }
 // Banana victims.
 for(const trap of r.bananas?.get(r.i)?.values()||[])if(trap.hit){
  stats(r,trap.to).bananas++;
  say(5,'🍌 '+name(trap.to)+' ist auf der Banane von '+name(trap.from)+' ausgerutscht. Das gibt eine Beule.');
 }
 if(!ideas.length)return;
 const best=Math.max(...ideas.map(x=>x[0]));
 r.roast={round:r.i,text:pick(ideas.filter(x=>x[0]===best))[1]};
}

const roast=r=>r.roast?.round===r.i?r.roast.text:undefined;

// Awards for the end screen: only awards with a real winner, max five.
function awards(r){
 if(!active(r)||!r.stats?.size)return [];
 const list=[...r.players.values()].map(p=>({p,st:stats(r,p.id)}));
 const best=(score,filter=()=>true)=>{
  const c=list.filter(x=>filter(x.st)).map(x=>({...x,v:score(x.st)})).filter(x=>Number.isFinite(x.v));
  if(!c.length)return null;const top=Math.max(...c.map(x=>x.v));const w=c.filter(x=>x.v===top);return w.length===1?w[0]:null;
 };
 const out=[];
 // Spread the fun: nobody collects more than two awards.
 const count=new Map();
 const add=(icon,title,winner,detail)=>{if(!winner||(count.get(winner.p.id)||0)>=2)return;count.set(winner.p.id,(count.get(winner.p.id)||0)+1);out.push({icon,title,name:winner.p.name,avatar:winner.p.avatar,detail:detail(winner)});};
 add('⚡','Blitzfinger',best(st=>-(st.fastest??Infinity),st=>st.fastest!==null),w=>'Richtig nach '+fmt(Math.max(.1,w.st.fastest/1000))+' Sekunden');
 add('🐢','Schnecke des Abends',best(st=>st.time/Math.max(1,st.answered),st=>st.answered>=3&&st.time/st.answered>=3000),w=>'Im Schnitt '+fmt(w.v/1000)+' Sekunden pro Antwort');
 add('🎯','Schätz-Profi',best(st=>-(st.bestGap??Infinity),st=>st.bestGap!==null&&st.bestGap<=.25),w=>w.st.bestGap===0?'Einmal exakt getroffen':'Nur '+Math.max(1,Math.round(w.st.bestGap*100))+' % daneben');
 add('🍌','Bananen-Opfer',best(st=>st.bananas,st=>st.bananas>0),w=>w.st.bananas+'× ausgerutscht');
 add('🦄','Einzelgänger',best(st=>st.lone,st=>st.lone>=2),w=>w.st.lone+'× als Einzige(r) eine Antwort gewählt');
 add('🐑','Herdentier',best(st=>st.herd,st=>st.herd>=3),w=>w.st.herd+'× mit der Mehrheit gestimmt');
 add('🌧️','Pechsträhne',best(st=>st.worstStreak,st=>st.worstStreak>=3),w=>w.st.worstStreak+' falsche Antworten in Folge');
 return out.slice(0,5);
}

// Reactions: players tap a pixel emoji, it flies across every screen.
const kinds=['tomate','party','schock','kacke','herz'];
const COOLDOWN=1200, KEEP=8000;
function react(r,p,b,error){
 if(r.solo)error(409,'Reaktionen gibt es nur im Mehrspieler-Modus.');
 if(!kinds.includes(b.kind))error(400,'Unbekannte Reaktion.');
 const now=Date.now();r.reactions??=[];r.lastReaction??=new Map();
 if(now-(r.lastReaction.get(p.id)||0)<COOLDOWN)error(429,'Kurz durchatmen.');
 r.lastReaction.set(p.id,now);
 r.reactionSeq=(r.reactionSeq||0)+1;
 r.reactions.push({id:r.reactionSeq,kind:b.kind,name:p.name,at:now});
 r.reactions=r.reactions.filter(x=>now-x.at<KEEP).slice(-40);
}
function reactions(r){
 if(r.solo||!r.reactions?.length)return undefined;
 const now=Date.now();
 return r.reactions.filter(x=>now-x.at<KEEP).map(({id,kind,name})=>({id,kind,name}));
}

// Pixel's nickname for a player, from round 3 on. Changes with the game.
function nickname(r,id){
 if(!active(r)||r.i<2||!r.stats?.has(id))return undefined;
 const st=r.stats.get(id);
 if(st.rightStreak>=3)return 'Professor';
 if(st.wrongStreak>=3)return 'Pechvogel';
 if(st.bananas>=1&&st.wrongStreak>=1)return 'Bananenopfer';
 if(st.fastest!==null&&st.fastest<1500)return 'Blitz';
 if(st.lone>=2)return 'Einzelgänger';
 if(st.herd>=3)return 'Herdentier';
 if(st.answered>=2&&st.time/st.answered>12000)return 'Schnecke';
 if(st.bestGap!==null&&st.bestGap<=.05)return 'Messgerät';
 if(st.correct===0&&st.answered>=2)return 'Optimist';
 return undefined;
}

module.exports={nickname,recordAnswer,afterClose,roast,awards,react,reactions,reset,kinds};
