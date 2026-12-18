'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const port=18795;
const script=`
 const ladder=require('./ladder'), real=ladder.pick;
 ladder.pick=(pool,previous)=>real(pool,previous).map(q=>({...q,correct:0}));
 require('./server');
`;
const child=spawn(process.execPath,['-e',script],{cwd:__dirname,env:{...process.env,PORT:String(port),SPIELSTAND:'aus',MINISPIEL:'aus',PUBLIC_ORIGIN:'',HOST_PASSWORD:''},stdio:['ignore','pipe','inherit']});
const ready=new Promise((yes,no)=>{child.stdout.once('data',yes);child.once('exit',c=>no(Error('Server exited '+c)));});
async function api(path,b,status=200){
 const r=await fetch('http://127.0.0.1:'+port+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
 const v=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(v));return v;
}
const make=()=>api('create',{mode:'ladder',solo:true}), control=(h,action)=>api('control',{...h,action}), score=r=>r.participants[0].score;
const answer=(p,i,n)=>api('answer',{...p,i,answer:n});
async function run(h,count,expected){
 const texts=[];
 for(let i=0;i<count;i++){
  const s=await control(h,'next');texts.push(s.question.text);
  assert.equal(s.question.type,'classic');assert.equal(s.question.correct,undefined);
  assert.equal(s.ladder.cleared,i);
  const r=await answer(h,i,0);assert.equal(r.phase,'result');
  assert.equal(score(r),r.ladder.steps[i]);assert.equal(r.ladder.justSaved,[2,4].includes(i));
 }
 if(count<8){
  const s=await control(h,'next');const bad=await answer(h,s.i,1);
  assert.equal(bad.phase,'result');assert.equal(bad.ladder.failed,true);assert.equal(bad.retry,undefined);assert.equal(bad.question.correct,0);
 }
 const end=await control(h,'next');
 assert.equal(end.phase,'end');assert.equal(score(end),expected);assert.equal(end.ladder.won,count===8);
 return texts;
}
(async()=>{try{
 await ready;
 await run(await make(),0,0);
 await run(await make(),4,300);
 await run(await make(),6,1000);
 const win=await make();const seen=await run(win,8,5000);
 const again=await control(win,'rematch');assert.equal(again.phase,'lobby');assert.equal(again.ladder.bank,0);assert.equal(again.ladder.failed,false);
 const first=await control(win,'next');assert(!seen.includes(first.question.text));assert.equal(score(first),0);
 const group=await api('create',{mode:'ladder'});assert.equal((await api('state',group)).ladder,undefined);
 const mix=await api('create',{mode:'show',solo:true});assert.equal((await api('state',mix)).ladder,undefined);
 console.log('Solo-Leiter: Meilensteine 300 und 1000, Rückfall, Finale 5000, keine Wiederholungen und unveränderter Solo-Mix.');
}finally{child.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
