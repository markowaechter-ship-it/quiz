'use strict';
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');

// Keeps running rooms across a server restart (deploy, crash, reboot).
// Rooms are plain data (no timers), so they are written to one JSON file a
// few seconds after any change and once more when the server is stopped.
// The file holds player keys, so it is only readable by this user.
// DATA_DIR chooses the folder; default is the system temp folder.

const file=path.join(process.env.DATA_DIR||path.join(os.tmpdir(),'pixel-quiz'),'raeume.json');

function encode(_,v){
 if(v instanceof Map)return {$map:[...v.entries()],$props:{...v}};
 if(v instanceof Set)return {$set:[...v]};
 if(v===Infinity)return {$num:'Infinity'};
 if(v===-Infinity)return {$num:'-Infinity'};
 return v;
}
function decode(_,v){
 if(v&&typeof v==='object'&&!Array.isArray(v)){
  if(Array.isArray(v.$map)){const m=new Map(v.$map);Object.assign(m,v.$props||{});return m;}
  if(Array.isArray(v.$set))return new Set(v.$set);
  if(typeof v.$num==='string')return Number(v.$num);
 }
 return v;
}

function save(rooms,keep=()=>true){
 try{
  fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
  const list=[...rooms.values()].filter(keep);
  const tmp=file+'.'+process.pid+'.tmp';
  fs.writeFileSync(tmp,JSON.stringify({savedAt:Date.now(),rooms:list},encode),{mode:0o600});
  fs.renameSync(tmp,file);
  return list.length;
 }catch(e){console.error('Spielstand konnte nicht gespeichert werden:',e.message);return 0;}
}

function load(rooms,keep=()=>true){
 try{
  const data=JSON.parse(fs.readFileSync(file,'utf8'),decode);
  let n=0;
  for(const r of data.rooms||[])if(r&&typeof r.code==='string'&&keep(r)){rooms.set(r.code,r);n++;}
  return n;
 }catch(e){if(e.code!=='ENOENT')console.error('Spielstand konnte nicht geladen werden:',e.message);return 0;}
}

// Save soon after changes; at most every two seconds.
function autosave(rooms,keep){
 let timer=null;
 const flush=()=>{timer=null;save(rooms,keep);};
 const changed=()=>{if(!timer){timer=setTimeout(flush,2000);timer.unref?.();}};
 const stop=()=>{if(timer){clearTimeout(timer);timer=null;}save(rooms,keep);};
 return {changed,stop};
}

module.exports={save,load,autosave,file,encode,decode};
