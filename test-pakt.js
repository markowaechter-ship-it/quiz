'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const port=18791,child=spawn(process.execPath,[__dirname+'/server.js'],{
 env:{...process.env,PORT:String(port),SPIELSTAND:'aus',MINISPIEL:'aus',PUBLIC_ORIGIN:'',HOST_PASSWORD:''},stdio:['ignore','pipe','inherit'],
});
const ready=new Promise((yes,no)=>{child.stdout.once('data',yes);child.once('exit',c=>no(Error('Quizfunk exited '+c)))});
async function api(path,p,status=200){
 const r=await fetch('http://127.0.0.1:'+port+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(path==='join'||path==='create'&&p.remote?{avatar:require('./avatars').catalog[0].id,...p}:p)});
 const body=await r.json();assert.equal(r.status,status,path+': '+JSON.stringify(body));return body;
}
const q={text:'Zwei plus zwei?',options:['Vier','Drei','Fünf','Sechs'],correct:0};
const state=p=>api('state',p), control=(h,action)=>api('control',{...h,action});
const join=(h,name)=>api('join',{code:h.code,name});
const pact=(p,action,round,target,status,game=0)=>api('pact',{...p,action,round,game,target},status);
const answer=(p,i,n)=>api('answer',{...p,i,answer:n});
const values=s=>Object.fromEntries(s.participants.map(x=>[x.name,x.score]));
(async()=>{try{
 await ready;
 const h=await api('create',{questions:[q,q,q,q]}), screen={code:h.code};
 const a=await join(h,'Nina'), b=await join(h,'Luca'), c=await join(h,'Kim'), d=await join(h,'Alex');
 assert.deepEqual((await state(a)).pact.targets,['Luca','Kim','Alex']);
 await pact(h,'invite',0,'Luca',403);
 await pact(a,'invite',0,'Nina',400);
 await pact(a,'invite',0,'Luca',409,1);
 const sent=await pact(a,'invite',0,'Luca');
 assert.deepEqual(sent.pact.sent,{to:'Luca',status:'pending'});
 assert(!JSON.stringify(sent).includes(b.key));
 assert.equal((await state(b)).pact.incoming,'Nina');
 assert.equal((await state(c)).pact.incoming,undefined);
 assert.equal((await state(screen)).pact.sent,undefined);
 await pact(c,'accept',0,undefined,409);
 await pact(c,'invite',0,'Luca',409);
 await pact(b,'accept',0);
 await pact(b,'accept',0,undefined,409);
 assert.deepEqual((await state(screen)).pact.upcoming,[{from:'Nina',to:'Luca'}]);
 await control(h,'next');
 assert.equal((await state(screen)).pact.current[0].result,undefined);
 await answer(a,0,0);await answer(b,0,0);
 let result=await control(h,'reveal');
 assert.deepEqual(values(result),{Nina:150,Luca:150,Kim:0,Alex:0});
 assert.equal(result.pact.current[0].result,'both');
 assert.deepEqual(values(await state(screen)),values(result));

 await pact(a,'invite',1,'Alex',409);
 await pact(c,'invite',1,'Alex');await pact(d,'accept',1);
 await control(h,'next');await answer(c,1,0);await answer(d,1,1);
 result=await control(h,'reveal');
 assert.equal(result.pact.current[0].result,'from');
 assert.deepEqual(values(result),{Nina:150,Luca:150,Kim:100,Alex:0});

 await pact(d,'invite',2,'Luca');await pact(b,'decline',2);
 assert.deepEqual((await state(d)).pact.sent,{to:'Luca',status:'declined'});
 assert.equal((await state(screen)).pact.upcoming.length,0);
 await control(h,'next');await answer(d,2,0);await answer(b,2,0);
 result=await control(h,'reveal');
 assert.deepEqual(values(result),{Luca:250,Nina:150,Kim:100,Alex:100});
 assert.deepEqual(result.pact.current,[]);
 await pact(b,'invite',3,'Alex');await control(h,'next');
 await pact(d,'accept',3,undefined,409);
 assert.deepEqual((await state(screen)).pact.current,[]);

 const solo=await api('create',{mode:'show',solo:true});
 assert.equal((await state(solo)).pact,undefined);
 await pact(solo,'invite',0,'Gast',409);

 const rem=await api('create',{mode:'show'}), x=await join(rem,'Quiz'), y=await join(rem,'Fun');
 await pact(x,'invite',0,'Fun');await pact(y,'accept',0);
 for(let i=0;i<8;i++){
  const started=await control(rem,'next');
  if(started.question.type==='bluff'){await require('./bluff-testhilfe').playBluff(api,[x,y],started);await control(rem,'reveal');continue;}
  await answer(x,i,0);await answer(y,i,0);const result=await control(rem,'reveal');
  if(result.retry?.active)for(const player of [x,y])await api('answer',{...player,i,answer:1,retry:true});
  if(i===0){const snap=await state(x);assert.deepEqual(snap.pact.targets,[]);await pact(y,'invite',1,'Quiz',409);}
 }
 const tie=await control(rem,'next');assert.equal(tie.question.mode,'Stechen');
 await api('answer',{...x,i:tie.i,answer:0});await api('answer',{...y,i:tie.i,answer:1e11});
 await control(rem,'next');await control(rem,'rematch');
 assert.deepEqual((await state(x)).pact.targets,['Fun']);
 await pact(x,'invite',0,'Fun',409);
 await pact(x,'invite',0,'Fun',200,1);
 console.log('Notfall-Pakt: Einladung, Schutz der privaten Anfrage, Zusage, Ablehnung, Ablauf, +50 für beide, kein Abzug und Revanche geprüft.');
}finally{child.kill()}})().catch(e=>{console.error(e);process.exitCode=1});
