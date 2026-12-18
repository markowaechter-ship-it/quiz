'use strict';
const {randomInt}=require('node:crypto');

// Mini game before the finale (multiplayer show only). One of five games, all
// played at the same time on the phones; the big screen shows everybody.
// The server sends one plan per round (when Pixel looks, what pops up where),
// so everyone gets the same game, and phones report their progress.
// Only the bomb lives on the server: it decides who holds it and when it blows.
// MINISPIEL=aus turns the round off, MINISPIEL=<id> always picks that game.

const games={
 schaut:{title:'Pixel schaut!',icon:'🔦',ms:30000,rule:'Finger halten: schleichen. Loslassen: stillstehen. Wer sich bewegt, wenn Pixel schaut, fliegt zurück.'},
 turm:{title:'Avatar-Turm',icon:'🏗️',ms:30000,rule:'Tippen lässt den Avatar fallen. Wer daneben stapelt, verliert auch den obersten. Der höchste Turm gewinnt.'},
 tomaten:{title:'Tomatenschlacht',icon:'🍅',ms:30000,rule:'Triff Pixel mit Tomaten. Gold zählt dreifach. Die Katze kostet zwei Treffer.'},
 museum:{title:'Nachts im Museum',icon:'🕯️',ms:45000,rule:'Dein Finger ist die Taschenlampe. Finde, was gesucht wird, und tippe es an.'},
 bombe:{title:'Heisse Bombe',icon:'💣',ms:36000,rule:'Hast du die Bombe, tippe jemanden an und wirf sie weiter. Jeder Knall kostet 40 Punkte.'},
};
const bank=Object.entries(games).map(([id,g])=>({type:'mini',mini:id,category:'Minispiel',text:g.title,showBeat:''}));
const READ=6500, GRACE=1500, FINDS=5, HOLES=6, HOLD=450, BOOM_COST=40;
// Things in the museum. The clues live here, the pictures in arcade/minispiel.js.
const things={
 apfel:'Fiel Newton angeblich auf den Kopf',krone:'Trägt, wer regiert',schluessel:'Öffnet, was zu ist',knochen:'Davon träumt jeder Hund',
 helm:'Schützt den Kopf eines Ritters',uhr:'Läuft, hat aber keine Beine',globus:'Die ganze Welt auf einem Tisch',buch:'Hat einen Rücken, aber keinen Bauch',
 pilz:'Steht im Wald auf einem Bein',fisch:'Schläft mit offenen Augen',schwert:'Steckte für König Artus im Stein',ei:'War es vor dem Huhn da?',
};

const isMini=q=>q?.type==='mini';
const enabled=()=>process.env.MINISPIEL!=='aus';
// Comes right before the finale, so no other round changes its place.
function insert(questions,take){
 if(!enabled())return questions;
 const forced=bank.find(q=>q.mini===process.env.MINISPIEL);
 return [...questions.slice(0,-1),{...(forced||take(bank))},questions.at(-1)];
}

const between=(a,b)=>a+randomInt(b-a+1);
function shuffle(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function makePlan(id,ms){
 if(id==='schaut'){
  const looks=[];let t=between(2200,3200);
  while(t<ms-3100){
   const fake=looks.length>0&&!looks.at(-1).fake&&randomInt(4)===0, warn=between(480,760), until=fake?t+warn+250:t+warn+between(1300,2300);
   looks.push({at:t,see:t+warn,until,fake});t=until+between(1500,3400);
  }
  return {looks};
 }
 if(id==='tomaten'){
  const pops=[],free=Array(HOLES).fill(0);let t=700,n=0;
  while(t<ms-1400){
   const open=free.flatMap((until,hole)=>until+250<t?[hole]:[]);
   if(open.length){
    const hole=open[randomInt(open.length)], roll=randomInt(100), kind=n>1&&roll<24?'katze':n>3&&roll<33?'gold':'pixel';
    const stay=Math.round((kind==='gold'?850:1350)-t/ms*350);
    pops.push({at:t,until:t+stay,hole,kind});free[hole]=t+stay;n++;
   }
   t+=between(420,900)-Math.round(t/ms*200);
  }
  return {pops};
 }
 if(id==='museum'){
  const picked=shuffle(Object.keys(things)).slice(0,10), slots=shuffle([...Array(12).keys()]).slice(0,10);
  return {items:picked.map((thing,i)=>({thing,slot:slots[i]})),finds:picked.slice(0,FINDS).map(thing=>({thing,clue:things[thing]}))};
 }
 return {};
}
function nextBoom(m,now){m.boomAt=now+between(6000,11000);}

function begin(r,now=Date.now()){
 const q=r.questions[r.i];
 if(!isMini(q)){return;}
 const g=games[q.mini];
 r.startsAt=now+READ;r.deadline=r.startsAt+g.ms+GRACE;
 r.mini={round:r.i,id:q.mini,seed:randomInt(1e9),plan:makePlan(q.mini,g.ms),live:new Map()};
 if(q.mini==='bombe'){
  const ids=[...r.players.keys()];
  Object.assign(r.mini,{holder:ids[randomInt(ids.length)],from:null,since:r.startsAt,booms:[],throws:0});
  nextBoom(r.mini,r.startsAt);
 }
}
const current=r=>r.mini?.round===r.i&&isMini(r.questions[r.i])?r.mini:undefined;

// The bomb blows between requests: catch up before anyone reads or throws.
function tick(r,now=Date.now()){
 const m=current(r);
 if(!m||m.id!=='bombe'||r.phase!=='question')return;
 const end=r.startsAt+games.bombe.ms;
 while(m.boomAt<=now&&m.boomAt<=end){
  const at=m.boomAt, victim=m.holder, others=[...r.players.keys()].filter(id=>id!==victim);
  m.booms.push({id:victim,at});
  m.from=null;m.holder=others[randomInt(others.length)]??victim;m.since=at+1400;
  nextBoom(m,m.since);
 }
}

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const limits={schaut:100,turm:60,tomaten:120,museum:FINDS};
function act(r,p,b,error,now=Date.now()){
 const m=current(r);
 if(!m||r.phase!=='question'||b.i!==r.i||b.game!==r.game)error(409,'Das Minispiel ist schon vorbei.');
 if(now<r.startsAt)error(409,'Gleich geht es los.');
 if(m.id==='bombe'){
  tick(r,now);
  if(b.to===undefined)return;
  const target=[...r.players.values()].find(x=>x.name===b.to);
  // Too late is normal here (it just blew up): no error, the new state says it all.
  if(m.holder!==p.id||now<m.since+HOLD||!target||target.id===p.id||now>r.startsAt+games.bombe.ms)return;
  if(m.from===target.id&&r.players.size>2)return;
  m.from=p.id;m.holder=target.id;m.since=now;m.throws++;
  return;
 }
 const v=Number(b.v);
 if(!Number.isFinite(v))error(400,'Ungültige Eingabe.');
 const old=m.live.get(p.id);
 if(old?.done)return;
 const num=(x,max)=>Number.isFinite(Number(x))?clamp(Math.round(Number(x)),0,max):0;
 m.live.set(p.id,{v:clamp(Math.round(v*10)/10,0,limits[m.id]),n:num(b.n,99),x:num(b.x,1000),y:num(b.y,1000),done:b.done===true});
 if(b.done===true)r.answers.set(p.id,0);
}

function raw(r,id){
 const m=r.mini;
 if(m.id==='bombe')return m.booms.filter(x=>x.id===id).length;
 return m.live.get(id)?.v||0;
}
// Every game gives at most 100 points, like a normal question.
function points(m,v,best){
 if(m.id==='schaut')return v>=100?100:Math.floor(v*.8);
 if(m.id==='museum')return Math.round(v/FINDS*100);
 if(m.id==='bombe')return Math.max(0,100-BOOM_COST*v);
 return best>0?Math.round(v/best*100):0;
}
const times=n=>n===1?'einmal':n+'-mal';
function label(m,v,n){
 if(m.id==='schaut')return (v>=100?'Am Ziel':Math.floor(v)+' % geschafft')+(n?', '+times(n)+' erwischt':'');
 if(m.id==='turm')return v===1?'1 Avatar hoch':v+' Avatare hoch';
 if(m.id==='tomaten')return v===1?'1 Treffer':v+' Treffer';
 if(m.id==='museum')return v+' von '+FINDS+' gefunden';
 return v?times(v)+' explodiert':'Heil geblieben';
}
function close(r,add){
 const m=current(r);if(!m)return;
 tick(r,Math.min(Date.now(),r.deadline));
 const list=[...r.players.values()].map(p=>({id:p.id,v:raw(r,p.id),n:m.live.get(p.id)?.n||0}));
 const best=Math.max(0,...list.map(x=>x.v));
 // Nobody touched the phone: nobody gets points for a bomb that was never thrown.
 const idle=m.id==='bombe'&&!m.throws;
 m.result=list.map(x=>({...x,points:idle?0:points(m,x.v,best),label:label(m,x.v,x.n)})).sort((a,b)=>b.points-a.points);
 for(const x of m.result)add(x.id,x.points);
}

function snapshot(r,p,closed){
 const m=current(r);if(!m)return {};
 const g=games[m.id], person=id=>r.players.get(id);
 const out={id:m.id,icon:g.icon,rule:g.rule,ms:g.ms,seed:m.seed,plan:m.plan,
  players:[...r.players.values()].map(x=>{const l=m.live.get(x.id);return {name:x.name,avatar:x.avatar,v:raw(r,x.id),n:l?.n||0,x:l?.x||0,y:l?.y||0,done:!!l?.done};})};
 if(m.id==='bombe')out.bomb={holder:person(m.holder)?.name,from:person(m.from)?.name,since:m.since,throws:m.throws,booms:m.booms.map(b=>({name:person(b.id)?.name,at:b.at}))};
 if(closed&&m.result)out.result=m.result.map(x=>({name:person(x.id)?.name||'?',avatar:person(x.id)?.avatar,points:x.points,label:x.label}));
 return out;
}

function comment(r){
 const m=current(r), list=m?.result;if(!list?.length)return undefined;
 const name=x=>r.players.get(x.id)?.name||'?', first=list[0], last=list.at(-1);
 const any=lines=>lines[m.seed%lines.length];
 if(m.id==='schaut'){
  const loud=[...list].sort((a,b)=>b.n-a.n)[0];
  if(loud.n>=3)return name(loud)+' wurde '+times(loud.n)+' erwischt. Leise ist anders.';
  return first.v>=100?name(first)+' hat mir den Pokal geklaut. Ich habe doch geschaut!':'Niemand hat den Pokal. Ich habe eben gute Augen.';
 }
 if(m.id==='turm')return !first.v?'Kein einziger Turm. Die Schwerkraft dankt.':any([name(first)+' stapelt '+first.v+' Leute. Die Haftpflicht ist informiert.',name(first)+' baut hoch hinaus. Unten weint jemand.']);
 if(m.id==='tomaten')return !first.v?'Kein Treffer. Danke, das war nett von euch.':any([name(first)+' hat mich '+times(first.v)+' getroffen. Ich merke mir Gesichter.','Ich rieche nach Pizza. Danke, '+name(first)+'.']);
 if(m.id==='museum')return first.v>=FINDS?name(first)+' findet alles. Bitte die Taschen öffnen.':!first.v?'Nichts gefunden. Das Museum ist sicher vor euch.':name(first)+' hat die besten Augen. Oder das hellste Handy.';
 if(!m.throws)return 'Niemand hat geworfen. Mutig. Oder eingeschlafen.';
 return last.v?name(last)+' ist '+times(last.v)+' explodiert. Die Augenbrauen wachsen nach.':'Kein Knall? Die Bombe beschwert sich beim Hersteller.';
}
module.exports={games,bank,things,isMini,enabled,insert,makePlan,begin,tick,act,close,snapshot,comment,points,READ,FINDS};
