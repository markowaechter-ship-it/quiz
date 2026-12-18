'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{catalog,image}=require('./avatars');
const port=18797, p=spawn(process.execPath,[__dirname+'/server.js'],{env:{...process.env,PORT:String(port),SPIELSTAND:'aus',MINISPIEL:'aus',PUBLIC_ORIGIN:'',RENDER_EXTERNAL_URL:''},stdio:['ignore','pipe','inherit']});
const ready=new Promise((yes,no)=>{p.stdout.once('data',yes);p.once('exit',n=>no(Error('Server exit '+n)))});
const base='http://127.0.0.1:'+port;
async function api(path,body,status=200){
 const r=await fetch(base+'/api/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 const t=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(t));return t;
}
(async()=>{try{
 assert.equal(catalog.length,30);
 assert.equal(new Set(catalog.map(a=>a.id)).size,30);
 assert.equal(new Set(catalog.map(a=>a.name)).size,30);
 const groups=Object.groupBy(catalog,a=>a.group);
 assert.deepEqual(Object.values(groups).map(as=>as.length),[10,10,10]);
 assert.equal(new Set(catalog.map(a=>image(a.id))).size,30);
 await ready;
 const page=await(await fetch(base+'/')).text();
 for(const a of catalog){
  const r=await fetch(base+'/avatar/'+a.id+'.svg');
  assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/image\/svg\+xml/);
  const svg=await r.text();assert.match(svg,/viewBox="0 0 16 16" shape-rendering="crispEdges"/);
  assert.match(svg,/<rect /);assert.doesNotMatch(svg,/<script|href=/);
  assert(page.includes(a.id));
 }
 assert.equal((await fetch(base+'/avatar/missing-avatar.svg')).status,404);
 const create={remote:true,controllerOnly:true,mode:'show',name:'Keks'};
 assert.equal((await api('create',create,400)).code,'AVATAR_REQUIRED');
 const host=await api('create',{...create,avatar:catalog[0].id});
 assert.equal((await api('join',{code:host.code,name:'Gast'},400)).code,'AVATAR_REQUIRED');
 assert.equal((await api('join',{code:host.code,name:'Gast',avatar:'https://example.com/avatar'},400)).code,'AVATAR_REQUIRED');
 const guest=await api('join',{code:host.code,name:'Gast',avatar:catalog[29].id});
 const state=await api('state',{...guest,playerSession:true});
 assert.equal(state.avatar,catalog[29].id);
 assert.equal(state.participants.find(p=>p.name==='Keks').avatar,catalog[0].id);
 const round=await api('control',{...host,action:'next'});assert.equal(round.phase,'question');
 assert.equal((await api('state',{...guest,playerSession:true})).avatar,catalog[29].id);
 const solo=await api('create',{remote:true,controllerOnly:true,mode:'ladder',solo:true});
 assert.equal((await api('state',solo)).avatar,undefined);
 console.log('30 verschiedene Avatar-SVGs, Pflichtauswahl für Host und Gäste, Zustandsweitergabe und Solo-Kompatibilität geprüft.');
}finally{p.kill();}})().catch(e=>{console.error(e);process.exitCode=1});
