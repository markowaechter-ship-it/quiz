'use strict';
const assert=require('node:assert/strict');
const spass=require('./spass');

// Unit level: a small fake room with three players.
function room(){
 const players=new Map([['a',{id:'a',name:'Anna',score:0,avatar:'x'}],['b',{id:'b',name:'Ben',score:0,avatar:'y'}],['c',{id:'c',name:'Cleo',score:0,avatar:'z'}]]);
 return {players,show:true,i:0,startsAt:Date.now()-5000,deadline:Date.now()+15000,answers:new Map(),solo:false};
}
const classic={type:'classic',text:'Q',options:['1','2','3','4'],correct:1};

// Lone wrong answer gets roasted by name.
let r=room();
r.answers=new Map([['a',1],['b',1],['c',3]]);
spass.afterClose(r,classic);
assert.match(spass.roast(r),/Cleo/);

// Three wrong in a row: the streak line wins.
r=room();
for(let i=0;i<3;i++){r.i=i;r.answers=new Map([['a',1],['b',1],['c',0]]);spass.afterClose(r,classic);}
assert.match(spass.roast(r),/Cleo.*3\. falsche Antwort in Folge|3 richtige in Folge/);

// Awards: fastest, streak, lone wolf. Ties give no award.
r=room();
for(let i=0;i<4;i++){
 r.i=i;r.startsAt=Date.now();
 for(const [id,ms] of [['a',300],['b',2000],['c',6000]]){r.answerTimes=r.answerTimes?.round===i?r.answerTimes:Object.assign(new Map(),{round:i});r.answerTimes.set(id,ms);}
 r.answers=new Map([['a',1],['b',1],['c',i%2?2:3]]);
 spass.afterClose(r,classic);
}
const awards=spass.awards(r), titles=awards.map(a=>a.title);
assert(titles.includes('Blitzfinger'));assert.equal(awards.find(a=>a.title==='Blitzfinger').name,'Anna');
assert(titles.includes('Schnecke des Abends'));assert.equal(awards.filter(a=>a.name==='Cleo').length,2,'nobody gets more than two awards');assert(!titles.includes('Pechsträhne'));
assert(titles.includes('Einzelgänger'));
assert(awards.length<=5);

// Estimates: far-off guesses get a line, best gap feeds the award.
r=room();
r.answers=new Map([['a',100],['b',105],['c',900]]);
spass.afterClose(r,{type:'estimate',text:'E',value:100,unit:'Meter'});
assert.match(spass.roast(r),/Cleo lag 800 Meter daneben|Anna|exakt/);
assert.equal(spass.awards(r).find(a=>a.title==='Schätz-Profi')?.name,'Anna');

// Solo and tiebreak stay quiet.
r=room();r.solo=true;r.answers=new Map([['a',3]]);spass.afterClose(r,classic);assert.equal(spass.roast(r),undefined);assert.deepEqual(spass.awards(r),[]);
r=room();r.answers=new Map([['a',3],['b',1],['c',1]]);spass.afterClose(r,{...classic,tiebreak:true});assert.equal(spass.roast(r),undefined);

// Reactions: validated, rate limited, short-lived.
r=room();
const fail=(code,msg)=>{throw Object.assign(Error(msg),{status:code});};
spass.react(r,r.players.get('a'),{kind:'tomate'},fail);
assert.throws(()=>spass.react(r,r.players.get('a'),{kind:'tomate'},fail),/durchatmen/);
assert.throws(()=>spass.react(r,r.players.get('b'),{kind:'<script>'},fail),/Unbekannt/);
spass.react(r,r.players.get('b'),{kind:'herz'},fail);
assert.deepEqual(spass.reactions(r).map(x=>[x.kind,x.name]),[['tomate','Anna'],['herz','Ben']]);
r.reactions[0].at-=60000;assert.equal(spass.reactions(r).length,1);

// End to end through the server: reactions travel, awards arrive at the end.
const {spawn}=require('node:child_process');
const port=18795, game=spawn(process.execPath,[__dirname+'/server.js'],{env:{...process.env,PORT:String(port),SPIELSTAND:'aus',MINISPIEL:'aus',PUBLIC_ORIGIN:'',HOST_PASSWORD:''},stdio:['ignore','pipe','inherit']});
const ready=new Promise((resolve,reject)=>{game.stdout.once('data',resolve);game.once('exit',c=>reject(Error('Server exited '+c)))});
const avatar=require('./avatars').catalog[0].id;
async function api(path,data,status=200){
 const res=await fetch('http://127.0.0.1:'+port+'/api/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(path==='join'?{avatar,...data}:data)});
 const body=await res.json();assert.equal(res.status,status,path+': '+JSON.stringify(body));return body;
}
(async()=>{
 try{
  await ready;
  const h=await api('create',{mode:'show'}), host={code:h.code,key:h.key};
  const p=[];for(const n of ['Anna','Ben','Cleo'])p.push({code:h.code,key:(await api('join',{code:h.code,name:n})).key});
  let s=await api('control',{...host,action:'next'});
  const sent=await api('react',{...p[1],kind:'tomate'});
  assert.equal(sent.reactions.at(-1).name,'Ben');
  await api('react',{...p[1],kind:'tomate'},429);
  const seen=await api('state',host);assert(seen.reactions.some(x=>x.kind==='tomate'&&x.name==='Ben'));
  const solo=await api('create',{mode:'show',solo:true});
  await api('react',{code:solo.code,key:solo.key,kind:'herz'},409);
  // Play the whole game (Zweite Chance and Stechen included).
  const ans=(pl,st,v)=>api('answer',{...pl,i:st.i,answer:v,retry:!!st.retry?.active});
  const value=(k,q)=>q.type==='estimate'||q.tiebreak?[10,20,99999][k]:k===2?0:1;
  for(let round=0;round<8;round++){
   if(round>0)s=await api('control',{...host,action:'next'});
   if(s.question.type==='bluff'){await require('./bluff-testhilfe').playBluff(api,p,s);continue;}
   for(const [k,pl] of p.entries())await ans(pl,s,value(k,s.question));
   let r=await api('control',{...host,action:'reveal'});
   if(r.retry?.active)for(const [k,pl] of p.entries())r=await ans(pl,r,(value(k,r.question)+1)%4);
  }
  s=await api('control',{...host,action:'next'});
  for(let k=0;s.phase==='question'&&k<4;k++){
   const names=s.question.tiebreak.players;
   for(const [j,pl] of p.entries()){const n=['Anna','Ben','Cleo'][j];if(names.includes(n))await ans(pl,s,names.indexOf(n)?1e11:0);}
   s=await api('control',{...host,action:'next'});
  }
  assert.equal(s.phase,'end');
  assert(Array.isArray(s.awards),'awards in end state');
  assert(s.awards.length>=1,'at least one award');
  for(const a of s.awards)assert.ok(a.icon&&a.title&&a.name&&a.detail);
  console.log('Spass: persönliche Sprüche, Awards ('+s.awards.map(a=>a.title).join(', ')+') und Reaktionen geprüft.');
 }finally{game.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
