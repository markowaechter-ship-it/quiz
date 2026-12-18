'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const port=18793;
const fake=`
 const mix=require('./spielmix');
 mix.pickShow=(bank,solo)=>Array.from({length:8},(_,i)=>{
  if(i===4&&!solo)return {type:'crowd',category:'Party',text:'Gruppenwahl',options:['A','B','C','D'],voice:0};
  return {type:'classic',category:'Proberunde',text:'Testfrage '+i,options:['Eins','Zwei','Drei','Vier'],correct:3,voice:0,finale:i===7};
 });
 require('./server');
`;
const child=spawn(process.execPath,['-e',fake],{cwd:__dirname,env:{...process.env,PORT:String(port),SPIELSTAND:'aus',MINISPIEL:'aus',PUBLIC_ORIGIN:'',HOST_PASSWORD:''},stdio:['ignore','pipe','inherit']});
const ready=new Promise((yes,no)=>{child.stdout.once('data',yes);child.once('exit',c=>no(Error('Server exit '+c)));});
async function api(path,b,status=200){
 const r=await fetch('http://127.0.0.1:'+port+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(path==='join'||path==='create'&&b.remote?{avatar:require('./avatars').catalog[0].id,...b}:b)});
 const v=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(v));return v;
}
const control=(h,action,status)=>api('control',{...h,action},status), state=p=>api('state',p);
const join=(h,name)=>api('join',{code:h.code,name});
const answer=(p,i,value,retry=false,status)=>api('answer',{...p,i,answer:value,retry},status);
const points=s=>Object.fromEntries(s.participants.map(x=>[x.name,x.score]));
(async()=>{try{
 await ready;
 const host=await api('create',{mode:'show'}),screen={code:host.code};
 const a=await join(host,'Nina'),b=await join(host,'Luca'),c=await join(host,'Kim');
 await api('banana',{...a,round:0,target:'Luca'});
 await api('pact',{...a,game:0,round:0,action:'invite',target:'Luca'});
 await api('pact',{...b,game:0,round:0,action:'accept'});
 await control(host,'next');
 assert.equal((await state(b)).mitlaeufer,undefined);
 await answer(a,0,0);
 assert.equal((await state(b)).mitlaeufer.available,true);
 assert.equal((await state(screen)).mitlaeufer,undefined);
 await api('mitlaeufer',{...host,i:0,game:0},403);
 const hint=await api('mitlaeufer',{...b,i:0,game:0});
 assert.deepEqual(hint.mitlaeufer.counts,[1,0,0,0]);assert.equal(hint.question.correct,undefined);
 await api('mitlaeufer',{...b,i:0,game:0},409);
 await answer(b,0,0);
 assert.deepEqual((await state(b)).mitlaeufer.counts,[1,0,0,0]);
 await answer(c,0,1);
 const second=await control(host,'reveal');
 assert.equal(second.phase,'question');assert.equal(second.retry.active,true);
 assert.equal(second.retry.previous,undefined);assert.equal(second.question.correct,undefined);
 assert.equal(second.deadline-second.startsAt,5000);
 assert.equal((await state(a)).retry.previous,0);
 assert.equal((await state(b)).mitlaeufer,undefined);
 assert.equal((await control(host,'reveal')).retry.active,true);
 await answer(a,0,3,false,409);
 await answer(a,0,0,true,409);
 await answer(a,0,3,true);await answer(b,0,3,true);
 const r=await answer(c,0,3,true);
 assert.equal(r.phase,'result');assert.equal(r.question.points,50);
 assert.deepEqual(points(r),{Nina:50,Kim:50,Luca:49});assert.equal(r.pact.current[0].result,'neither');
 assert.equal(r.banana.current[0].hit,true);
 for(let i=1;i<=3;i++){
  await control(host,'next');
  await answer(a,i,3);await answer(b,i,0);await answer(c,i,3);
  await control(host,'reveal');
 }
 const draft=(await state(b)).keller;assert.equal(draft.canChoose,true);assert.equal(draft.player,'Luca');assert.equal(draft.choices.length,3);
 assert.equal((await state(screen)).keller.canChoose,false);assert(!Object.hasOwn(draft,'question'));
 await api('keller',{...a,game:0,category:draft.choices[0]},403);
 await api('keller',{...b,game:1,category:draft.choices[0]},409);
 const selected=await api('keller',{...b,game:0,category:draft.choices[0]});
 assert.equal(selected.keller.chosen,draft.choices[0]);assert.equal(selected.keller.canChoose,false);
 let s=await control(host,'next');assert.equal(s.question.category,draft.choices[0]);assert.equal(s.question.type,'classic');
 for(let i=4;i<8;i++){
  if(i!==4)s=await control(host,'next');
  if(i===6)assert.equal(s.question.type,'crowd');
  for(const p of [a,b,c])await answer(p,i,3);
  const result=await control(host,'reveal');
  if(result.retry?.active)for(const p of [a,b,c])await answer(p,i,0,true);
 }
 const tie=await control(host,'next');assert.equal(tie.question.mode,'Stechen');
 const byName={Nina:a,Luca:b,Kim:c}, duel=tie.question.tiebreak.players.map(n=>byName[n]), watcher=[a,b,c].find(p=>!duel.includes(p));
 assert.ok(duel.length>=2);
 if(watcher){assert.equal((await state(watcher)).question.tiebreak.playing,false);await answer(watcher,tie.i,5,false,409);}
 for(const p of duel)await answer(p,tie.i,10);
 assert.equal((await state(duel[0])).question.tiebreak.again,true);
 const tie2=await control(host,'next');assert.equal(tie2.question.mode,'Stechen');assert.notEqual(tie2.question.text,tie.question.text);
 for(const [k,p] of duel.entries())await answer(p,tie2.i,k?1e11:-1);
 assert.equal((await state(a)).question.tiebreak.winner,tie.question.tiebreak.players[0]);
 assert.equal((await control(host,'next')).phase,'end');
 const reset=await control(host,'rematch');assert.equal(reset.game,1);assert.equal(reset.keller,undefined);
 await control(host,'next');await answer(a,0,0);assert.equal((await state(b)).mitlaeufer.available,true);

 const solo=await api('create',{mode:'show',solo:true});await control(solo,'next');
 const attempt=await answer(solo,0,0);assert.equal(attempt.retry.active,true);assert.equal(attempt.mitlaeufer,undefined);
 assert.equal((await answer(solo,0,3,true)).participants[0].score,50);
 const expiry=await api('create',{mode:'show',solo:true});await control(expiry,'next');await answer(expiry,0,0);
 await new Promise(resolve=>setTimeout(resolve,5050));
 const expired=await state(expiry);assert.equal(expired.phase,'result');assert.equal(expired.retry.active,false);assert.equal(expired.participants[0].score,0);
 console.log('Drei Sonderregeln: Browser-API, Einmalnutzung, private Stimmen, Endzeit, Autorisierung, Solo, Revanche und Kombination mit Banane/Pakt geprüft.');
}finally{child.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
