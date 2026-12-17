'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const speicher=require('./speicher');

// Maps (with extra props), Sets and Infinity survive the round trip.
const m=new Map([['a',1]]);m.round=3;
const back=JSON.parse(JSON.stringify({m,s:new Set(['x']),n:Infinity},speicher.encode),speicher.decode);
assert.equal(back.m.get('a'),1);assert.equal(back.m.round,3);assert(back.s.has('x'));assert.equal(back.n,Infinity);

const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pixel-quiz-test-')), port=18797;
const avatar=require('./avatars').catalog[0].id;
function start(){
 const child=spawn(process.execPath,[__dirname+'/server.js'],{env:{...process.env,PORT:String(port),PUBLIC_ORIGIN:'',HOST_PASSWORD:'',DATA_DIR:dir},stdio:['ignore','pipe','inherit']});
 let out='';child.stdout.on('data',d=>out+=d);
 const ready=new Promise((resolve,reject)=>{child.stdout.on('data',()=>{if(out.includes('läuft'))resolve();});child.once('exit',c=>reject(Error('Server exited '+c)))});
 return {child,ready,out:()=>out};
}
async function api(p,data,status=200){
 const r=await fetch('http://127.0.0.1:'+port+'/api/'+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(p==='join'?{avatar,...data}:data)});
 const j=await r.json();assert.equal(r.status,status,p+' '+JSON.stringify(j));return j;
}
const stop=c=>new Promise(res=>{c.once('exit',res);c.kill('SIGTERM');});
(async()=>{
 let s1=start(),s2;
 try{
  await s1.ready;
  const h=await api('create',{mode:'show'}), host={code:h.code,key:h.key};
  const a=await api('join',{code:h.code,name:'Anna'}), b=await api('join',{code:h.code,name:'Ben'});
  const q=await api('control',{...host,action:'next'});
  await api('answer',{code:h.code,key:a.key,i:q.i,answer:0});
  await api('react',{code:h.code,key:b.key,kind:'herz'});
  await stop(s1.child);
  assert(fs.existsSync(path.join(dir,'raeume.json')),'Spielstand-Datei geschrieben');
  assert.equal(fs.statSync(path.join(dir,'raeume.json')).mode&0o077,0,'nur für den Server lesbar');

  s2=start();await s2.ready;
  const after=await api('state',{code:h.code,key:a.key});
  assert.equal(after.phase,'question');assert.equal(after.i,q.i);
  assert.equal(after.selected,0,'Antwort von Anna ist noch da');
  assert.deepEqual(after.participants.map(x=>x.name).sort(),['Anna','Ben']);
  await api('answer',{code:h.code,key:b.key,i:q.i,answer:1});
  const res=await api('state',host);assert(res.phase==='result'||res.answered===2||res.retry?.active,'beide Antworten zählen nach dem Neustart');
  await api('state',{code:'999999'},404);
  console.log('Spielstand: Raum, Antworten und Schlüssel überstehen einen Neustart.');
 }finally{s1.child.kill();if(s2&&s2.child.exitCode===null)await stop(s2.child);fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
