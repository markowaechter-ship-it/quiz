'use strict';
const assert=require('node:assert/strict'), {spawn}=require('node:child_process');
const port=18787, origin='http://127.0.0.1:'+port;
const password='Test-sehr-lang-123';
const child=spawn(process.execPath,[__dirname+'/server.js'],{env:{...process.env,PORT:String(port),SPIELSTAND:'aus',MINISPIEL:'aus',PUBLIC_ORIGIN:'https://quiz.example.com',HOST_PASSWORD:password},stdio:['ignore','pipe','inherit']});
const ready=new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('exit',c=>reject(new Error('Server beendet: '+c)))});
async function api(route,data,status=200){
 const r=await fetch(origin+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(route==='join'||route==='create'&&data.remote?{avatar:require('./avatars').catalog[0].id,...data}:data)});
 const j=await r.json();assert.equal(r.status,status,JSON.stringify(j));return j;
}
(async()=>{
 try {
  await ready;assert.match(await (await fetch(origin)).text(),/PIXEL-QUIZ ARCADE/);
  for(const [asset,type] of [['theme.css','text/css'],['logo.png','image/png'],['vt323.ttf','font/ttf']]){const r=await fetch(origin+'/arcade/'+asset);assert.equal(r.status,200);assert.ok(r.headers.get('content-type').startsWith(type));assert.ok((await r.arrayBuffer()).byteLength>100);}
  assert.equal((await (await fetch(origin+'/api/config')).json()).protectedHost,true);
  await api('create',{},403);
  const q=await (await fetch(origin+'/api/demo')).json();assert.equal(q.length,10);
  const host=await api('create',{questions:q.slice(0,2),duration:20,password});
  assert.deepEqual(host.addresses,['https://quiz.example.com']);
  const {code}=host;
  const a=await api('join',{code,name:'Mond'}), b=await api('join',{code,name:'Sonne'});
  await api('join',{code,name:'mond'},409);
  await api('control',{...a,action:'next'},403);
  await api('control',{...host,action:'next'});
  const s=await api('state',{code});assert.equal(s.phase,'question');assert.equal(s.question.correct,undefined);
  await api('answer',{...a,i:0,answer:q[0].correct});
  await api('answer',{...a,i:0,answer:q[0].correct},409);
  await api('answer',{...b,i:0,answer:(q[0].correct+1)%4});
  assert.equal((await api('state',{...a})).selected,q[0].correct);
  assert.equal((await api('state',{code})).selected,undefined);
  const r=await api('control',{...host,action:'reveal'});assert.equal(r.phase,'result');assert.equal(r.question.correct,q[0].correct);assert.equal(r.participants[0].score,100);
  await api('control',{...host,action:'next'});
  await api('answer',{...b,i:0,answer:0},409);
  await api('answer',{...b,i:1,answer:q[1].correct});
  await api('control',{...host,action:'reveal'});
  const tie=await api('control',{...host,action:'next'});assert.equal(tie.phase,'question');assert.equal(tie.question.mode,'Stechen');assert.equal(tie.question.type,'estimate');assert.equal(tie.question.value,undefined);
  assert.deepEqual(tie.question.tiebreak.players.sort(),['Mond','Sonne']);
  const tb={code,i:tie.i,phase:'question'};
  await api('answer',{...a,...tb,answer:0});await api('answer',{...b,...tb,answer:1e11});
  const decided=await api('state',{...a});assert.equal(decided.phase,'result');assert.equal(decided.question.tiebreak.winner,'Mond');assert.match(decided.question.comment||'Mond gewinnt das Stechen!',/Mond gewinnt das Stechen/);
  const end=await api('control',{...host,action:'next'});assert.equal(end.phase,'end');assert.deepEqual(end.participants.map(p=>[p.name,p.score]),[['Mond',101],['Sonne',100]]);
  console.log('OK: Moderation getrennt, zwei Teilnehmende, Antwortschutz, Auflösung, Rangliste und Online-Teilnahmelink.');
 }finally{child.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
