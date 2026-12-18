'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const port=18789, game=spawn(process.execPath,[__dirname+'/server.js'],{
 env:{...process.env,PORT:String(port),SPIELSTAND:'aus',MINISPIEL:'aus',PUBLIC_ORIGIN:'',HOST_PASSWORD:''},
 stdio:['ignore','pipe','inherit'],
});
const ready=new Promise((resolve,reject)=>{game.stdout.once('data',resolve);game.once('exit',c=>reject(Error('Server exited '+c)))});
async function api(path,data,status=200){
 const r=await fetch('http://127.0.0.1:'+port+'/api/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(path==='join'||path==='create'&&data.remote?{avatar:require('./avatars').catalog[0].id,...data}:data)});
 const j=await r.json();assert.equal(r.status,status,JSON.stringify(j));return j;
}
const control=(h,action,status)=>api('control',{...h,action},status);
const answer=(p,s,value)=>api('answer',{...p,i:s.i,answer:value,retry:!!s.retry?.active});
const state=p=>api('state',p);
const join=(h,name)=>api('join',{code:h.code,name});
async function revealWithRetry(h,players,first){
 const r=await control(h,'reveal');
 if(!r.retry?.active)return r;
 let next;for(const [i,p] of players.entries())next=await answer(p,r,(first[i]+1)%4);
 assert.equal(next.phase,'result');return next;
}

async function play(){
 const h=await api('create',{mode:'show'}), a=await join(h,'A'),b=await join(h,'B'),c=await join(h,'C');
 const guest={code:h.code};const first=new Set(),types=[];
 let scoreBefore;
 for(let i=0;i<8;i++){
  if(i===0)await api('banana',{...a,target:'B',round:0});
  const s=await control(h,'next');
  const q=s.question;
  types.push(q.type);first.add(q.text);
  if(q.type==='bluff'){
   // Real bluff: A and B invent the same fake (merged), C accidentally writes the truth.
   const {truth}=require('./bluff-testhilfe'), real=truth(q.text);
   assert.equal(q.stage,'write');assert.equal(q.options,undefined);assert.equal(q.answer,undefined);
   const start=await answer(a,s,7).catch(e=>e);assert.match(String(start.message||''),/erfundene Antwort/);
   await answer(a,s,'Ein Gerät gegen  kalte Socken');await answer(b,s,'ein gerät gegen kalte socken!');
   const vote=await answer(c,s,real);
   assert.equal(vote.question.stage,'vote');assert.equal(vote.phase,'question');assert.equal(vote.question.options.length,2);
   const truthAt=vote.question.options.indexOf(real), fakeAt=1-truthAt;
   assert.equal((await state(a)).question.own,fakeAt);assert.equal((await state(c)).question.own,undefined);
   await answer(a,vote,fakeAt).catch(e=>assert.match(e.message,/eigenen Bluff/));
   const before=Object.fromEntries((await state(guest)).participants.map(x=>[x.name,x.score]));
   await answer(a,vote,truthAt);await answer(b,vote,truthAt);const done=await answer(c,vote,fakeAt);
   assert.equal(done.phase,'result');
   const gain=Object.fromEntries(done.participants.map(x=>[x.name,x.score-before[x.name]]));
   assert.deepEqual(gain,{A:150,B:150,C:0});
   assert.equal(done.question.correct,truthAt);assert.deepEqual(done.question.honest,['C']);
   assert.deepEqual(done.question.bluffs[0].authors,['A','B']);assert.deepEqual(done.question.bluffs[0].fooled,['C']);
   assert.match(done.question.comment,/Wahrheit/);
   scoreBefore=done.participants.reduce((t,p)=>t+p.score,0);
   continue;
  }
  assert.equal(q.correct,undefined);
  assert.equal(q.value,undefined);
  assert.equal(q.comment,undefined);
  assert.equal((await state(guest)).selected,undefined);
  if(i===0){assert(q.cue);await control(h,'reveal',409);}
  await answer(a,s,0);await answer(b,s,0);await answer(c,s,1);
  const r=await revealWithRetry(h,[a,b,c],[0,0,1]);
  assert.match(r.question.comment,/\S/);
  if(q.type==='crowd'){
   assert.deepEqual(r.question.winners,[0]);assert.deepEqual(r.question.counts,[2,1,0,0]);
   for(const user of r.participants){
    const prev=s.participants.find(x=>x.name===user.name);
    assert.equal(user.score-prev.score,user.name==='C'?0:100);
   }
  }
  if(i===7){
   assert.equal(r.question.points,200);
   const n=r.question.correct===0?2:r.question.correct===1?1:0;
   assert.equal(r.participants.reduce((t,p)=>t+p.score,0)-scoreBefore,200*n);
  }
  scoreBefore=r.participants.reduce((t,p)=>t+p.score,0);
 }
 assert.deepEqual(types,['classic','estimate','weird','classic','crowd','bluff','classic','classic']);
 let end=await control(h,'next');
 for(let k=0;end.phase==='question';k++){
  assert.equal(end.question.mode,'Stechen');assert.ok(k<3);
  const names=end.question.tiebreak.players;
  for(const [j,p] of [a,b,c].entries()){const me=end.participants.find(x=>x.name===['A','B','C'][j]);if(names.includes(me?.name))await answer(p,end,names.indexOf(me.name)?1e11:0);}
  end=await control(h,'next');
 }
 assert.equal(end.phase,'end');
 await control(a,'rematch',403);
 const rematch=await control(h,'rematch');
 assert.equal(rematch.phase,'lobby');assert.equal(rematch.game,1);
 assert(rematch.participants.length===3&&rematch.participants.every(x=>x.score===0));
 assert.equal((await state(a)).banana.used,false);
 for(let i=0;i<8;i++){
  const s=await control(h,'next');assert(!first.has(s.question.text));
  if(s.question.type==='bluff'){await require('./bluff-testhilfe').playBluff(api,[a,b,c],s);continue;}
  for(const p of [a,b,c])await answer(p,s,i===4?0:1);
  const r=await revealWithRetry(h,[a,b,c],Array(3).fill(i===4?0:1));if(i===4)assert.deepEqual(r.question.winners,[0]);
 }
 const solo=await api('create',{mode:'show',solo:true});
 let weird=0;
 for(let i=0;i<8;i++){const s=await control(solo,'next');assert.notEqual(s.question.type,'crowd');if(s.question.type==='weird')weird++;const first=await answer(solo,s,0);assert.equal((first.retry?.active?await answer(solo,first,1):first).phase,'result');}
 assert.equal(weird,2);
}
async function online(){
 const h=await api('create',{mode:'show',controllerOnly:true,remote:true,name:'Nina'});
 assert.equal(h.pairingLink,undefined);
 const b=await join(h,'Luca');
 const screen={code:h.code};
 assert.equal((await state(h)).controls,true);
 assert.equal((await state(b)).controls,false);
 assert.equal((await state(screen)).me,undefined);
 assert.equal((await state(screen)).participants.length,2);
 await control(screen,'next',403);
 const s=await control(h,'next');
 for(const viewer of [h,b,screen])assert.deepEqual((await state(viewer)).question,s.question);
 const solo=await api('create',{mode:'show',controllerOnly:true,remote:true,solo:true});
 assert.equal((await state(solo)).me,'Du');
}
(async()=>{try{
 await ready;await Promise.all([play(),online()]);
 console.log('Gameshow: Handy-Lobby, unabhängiger Spielschirm, Solo, acht Runden, Mehrheitswertung, Finale und Revanche ohne Wiederholungen geprüft.');
}finally{game.kill()}})().catch(e=>{console.error(e);process.exitCode=1});
