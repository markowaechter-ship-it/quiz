'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const ereignisse=require('./ereignisse'), show=require('./gameshow'), mix=require('./spielmix');
const classics=[...require('./fragen.json'),...require('./fragenpool.json')];

// Question 4 always has an event, question 7 sometimes; never twice the same.
for(let k=0;k<30;k++){
 const qs=mix.pickShow(classics,false,new Set());
 assert(qs[3].event,'Frage 4 hat ein Ereignis');
 const evs=qs.filter(q=>q.event).map(q=>q.event);
 assert.equal(new Set(evs).size,evs.length);
 assert(qs.every((q,i)=>!q.event||i===3||i===6));
 assert(!qs[7].event,'kein Ereignis im Finale');
 assert.match(qs[3].showBeat,new RegExp(ereignisse.events[qs[3].event].title));
}
assert.equal(ereignisse.snapshot({event:'nebel'}).icon,'🌫️');

// End to end: "Doppelt oder nichts" scoring and Pixel's nicknames.
const port=18798, game=spawn(process.execPath,[__dirname+'/server.js'],{env:{...process.env,PORT:String(port),SPIELSTAND:'aus',MINISPIEL:'aus',PUBLIC_ORIGIN:'',HOST_PASSWORD:''},stdio:['ignore','pipe','inherit']});
const ready=new Promise((resolve,reject)=>{game.stdout.once('data',resolve);game.once('exit',c=>reject(Error('Server exited '+c)))});
const avatar=require('./avatars').catalog[0].id;
async function api(p,data,status=200){
 const r=await fetch('http://127.0.0.1:'+port+'/api/'+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(p==='join'?{avatar,...data}:data)});
 const j=await r.json();assert.equal(r.status,status,p+' '+JSON.stringify(j));return j;
}
(async()=>{
 try{
  await ready;
  let checkedDouble=false, sawNick=false;
  for(let attempt=0;attempt<12&&!checkedDouble;attempt++){
   const h=await api('create',{mode:'show'}), host={code:h.code,key:h.key};
   const p=[];for(const n of ['Anna','Ben','Cleo'])p.push({code:h.code,key:(await api('join',{code:h.code,name:n})).key});
   for(let i=0;i<4;i++){
    const s=await api('control',{...host,action:'next'});
    if(s.question.type==='bluff'){await require('./bluff-testhilfe').playBluff(api,p,s);continue;}
    if(i<3){for(const [k,pl] of p.entries())await api('answer',{...pl,i:s.i,answer:s.question.type==='estimate'?k*10:k%4});const r=await api('control',{...host,action:'reveal'});if(r.retry?.active)for(const [k,pl] of p.entries())await api('answer',{...pl,i:r.i,answer:(k+1)%4,retry:true});continue;}
    assert.ok(s.question.event,'Ereignis an Frage 4');
    if(s.question.event.id!=='doppelt'){assert.equal(s.question.points,100);break;}
    assert.equal(s.question.points,200);
    const before=Object.fromEntries(s.participants.map(x=>[x.name,x.score]));
    for(const [k,pl] of p.entries())await api('answer',{...pl,i:s.i,answer:k});
    const r=await api('state',host);
    assert.equal(r.phase,'result','keine zweite Chance bei Doppelt oder nichts');
    for(const x of r.participants){
     const k=['Anna','Ben','Cleo'].indexOf(x.name);
     assert.equal(x.score-before[x.name],k===r.question.correct?200:0-Math.min(50,before[x.name])||0);
    }
    sawNick=r.participants.some(x=>x.nick);
    checkedDouble=true;
   }
  }
  assert(checkedDouble,'Doppelt oder nichts kam in 12 Spielen vor');
  assert(sawNick,'nach vier Fragen hat jemand einen Spitznamen');
  console.log('Zufallsereignisse: Verteilung, Ansage, Doppelt-oder-nichts-Wertung und Spitznamen geprüft.');
 }finally{game.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
