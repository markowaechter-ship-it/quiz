'use strict';
const fs=require('node:fs'), crypto=require('node:crypto');

// Service worker and app manifest.
// The worker keeps a copy of the page and the arcade files on each device.
// When the server sleeps (free hosting) or restarts, the page still opens at
// once and Pixel shows a wake-up screen until the server answers again.
// Game data (/api/...) is never cached.

const assets=()=>fs.readdirSync(__dirname+'/arcade').filter(n=>/^[a-z0-9-]+\.(css|js|png|webp|ttf)$/.test(n)).sort().map(n=>'/arcade/'+n);

function version(html){
 const h=crypto.createHash('sha256').update(html);
 for(const a of assets())h.update(a).update(fs.readFileSync(__dirname+a));
 return h.digest('hex').slice(0,12);
}

function worker(html){
 const v=version(html), list=JSON.stringify(['/',...assets(),'/manifest.webmanifest']);
 return `'use strict';
const CACHE='pixel-quiz-${v}', PRECACHE=${list};
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(PRECACHE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pixel-quiz-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
function timeout(ms){return new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),ms));}
self.addEventListener('fetch',e=>{
 const req=e.request, url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/api/')||url.pathname==='/healthz'||url.pathname==='/sw.js')return;
 if(req.mode==='navigate'||url.pathname==='/'){
  // Fresh page when the server answers quickly, the saved page otherwise.
  e.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   try{const res=await Promise.race([fetch(req),timeout(3500)]);if(res.ok)cache.put('/',res.clone());return res;}
   catch{return (await cache.match('/'))||fetch(req);}
  })());
  return;
 }
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE), hit=await cache.match(req,{ignoreSearch:true});
  if(hit)return hit;
  const res=await fetch(req);
  if(res.ok&&url.pathname.startsWith('/avatar/'))cache.put(req,res.clone());
  return res;
 })());
});
`;
}

const manifest=JSON.stringify({
 name:'Pixel-Quiz Arcade',short_name:'Pixel-Quiz',start_url:'/',scope:'/',display:'standalone',
 background_color:'#1a0e34',theme_color:'#1a0e34',lang:'de',
 icons:[{src:'/arcade/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any maskable'},{src:'/arcade/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]
});

module.exports={worker,manifest,version};
