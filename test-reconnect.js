'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const port=18796, child=spawn(process.execPath,[__dirname+'/server.js'],{env:{...process.env,PORT:String(port),SPIELSTAND:'aus',MINISPIEL:'aus',PUBLIC_ORIGIN:'',RENDER_EXTERNAL_URL:'https://pixel-test.onrender.com'},stdio:['ignore','pipe','inherit']});
const ready=new Promise((yes,no)=>{child.stdout.once('data',yes);child.once('exit',c=>no(Error('Server exited '+c)));});
const url='http://127.0.0.1:'+port;
async function api(path,b,status=200){const r=await fetch(url+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(path==='join'||path==='create'&&b.remote?{avatar:require('./avatars').catalog[0].id,...b}:b)});const v=await r.json();assert.equal(r.status,status,path+': '+JSON.stringify(v));return v;}
(async()=>{try{
 await ready;
 assert.deepEqual(await (await fetch(url+'/healthz')).json(),{ok:true});
 const js=await fetch(url+'/arcade/pixel-audio.js');assert.match(js.headers.get('content-type'),/javascript/);assert.match(await js.text(),/PixelAudio/);const show=await fetch(url+'/arcade/show.js');assert.match(show.headers.get('content-type'),/javascript/);assert.match(await show.text(),/PixelShow/);assert.match(await (await fetch(url+'/arcade/sprites.js')).text(),/PixelSprites/);assert.equal((await fetch(url+'/arcade/show.css')).status,200);
 const qa={text:'Zwei plus zwei?',options:['Vier','Drei','Fünf','Sechs'],correct:0};
 const h=await api('create',{controllerOnly:true,remote:true,name:'Nina',questions:[qa]});
 assert.deepEqual(h.addresses,['https://pixel-test.onrender.com']);
 assert((await api('state',{...h,playerSession:true})).controls);
 const b=await api('join',{code:h.code,name:'Luca'});
 const restored=await api('state',{...b,playerSession:true});
 assert.equal(restored.me,'Luca');assert.equal(restored.controls,false);assert.equal(restored.participants.length,2);
 assert.equal((await api('state',{code:h.code,playerSession:true,key:'not-valid'},403)).code,'SESSION_GONE');
 assert.equal((await api('state',{code:'unknown',playerSession:true,key:'not-valid'},404)).code,'ROOM_EXPIRED');
 assert.equal((await api('state',{code:h.code})).participants.length,2);
 await api('control',{...h,action:'next'});
 const round=await api('state',{...b,playerSession:true});
 assert.equal(round.i,0);assert.equal(round.question.correct,undefined);assert.equal(round.me,'Luca');
 const returning=await api('state',{...h,playerSession:true});
 assert.equal(returning.i,0);assert.equal(returning.controls,true);
 console.log('Wiedereinstieg: bestehende Identität, kein zweiter Sitzplatz, getrennte Rechte, klare Ablaufmeldung; öffentlicher Render-Link und Health Check.');
}finally{child.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
