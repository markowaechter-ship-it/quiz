'use strict';
const {randomInt}=require('node:crypto');

// Question memory, so questions do not come back too soon.
// Three sources count as "already played":
//  - recent: questions any room on this server used lately (in memory),
//  - the room's own games (r.seen, across rematches),
//  - the host device's history (short hashes the browser sends on create).
// order() puts never-played questions first (shuffled), then the ones played
// longest ago. Nothing is ever excluded, so small pools still work.

// Same short hash as the browser computes (djb2 over the normalised text).
function key(text){
 let h=5381;const t=String(text||'').trim().toLowerCase();
 for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))>>>0;
 return h.toString(36);
}

const CAP=3000, recent=new Map();
function mark(questions){
 const now=Date.now();
 for(const q of questions||[]){const k=key(q.text);recent.delete(k);recent.set(k,now);}
 while(recent.size>CAP)recent.delete(recent.keys().next().value);
}

// Turn the device history from a request into a Set of keys (ignores junk).
function fromDevice(list){
 if(!Array.isArray(list))return new Set();
 return new Set(list.slice(-800).filter(k=>typeof k==='string'&&/^[0-9a-z]{1,8}$/.test(k)));
}

function avoidSet(...sources){
 const out=new Set();
 for(const s of sources)for(const x of s||[])out.add(typeof x==='string'?x:key(x.text));
 return out;
}

function order(pool,avoid=new Set()){
 const shuffled=pool.slice();
 for(let i=shuffled.length-1;i>0;i--){const j=randomInt(i+1);[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
 const rank=q=>{const k=key(q.text);return [(avoid.has(k)?2:0)+(recent.has(k)?1:0),recent.get(k)||0];};
 const ranked=shuffled.map((q,i)=>({q,i,r:rank(q)}));
 ranked.sort((a,b)=>a.r[0]-b.r[0]||a.r[1]-b.r[1]||a.i-b.i);
 return ranked.map(x=>x.q);
}

const take=(pool,count,avoid)=>order(pool,avoid).slice(0,count);

module.exports={key,mark,fromDevice,avoidSet,order,take,_recent:recent};
