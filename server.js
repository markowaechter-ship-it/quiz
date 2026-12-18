'use strict';
const http=require('node:http'), fs=require('node:fs'), os=require('node:os'), crypto=require('node:crypto');
const mix=require('./spielmix'),pact=require('./pakt'),keller=require('./keller'),crowdAlarm=require('./mitlaeufer'),retry=require('./zweite-chance'),ladder=require('./ladder'),stechen=require('./stechen'),bluff=require('./bluff'),minispiel=require('./minispiel'),verlauf=require('./verlauf'),spass=require('./spass'),qrcode=require('qrcode-generator');
const avatars=require('./avatars'), offline=require('./offline'), speicher=require('./speicher');
const html=fs.readFileSync(__dirname+'/quiz.html','utf8').replace('/* avatar catalog */[]',()=>JSON.stringify(avatars.catalog).replace(/</g,'\\u003c')), demo=require('./fragen.json'), rooms=new Map();
const serviceWorker=offline.worker(html);
const packs=fs.readdirSync(__dirname+'/fragenpakete').filter(name=>/^\d{2}\.json$/.test(name)).sort();
const classics=[...demo,...require('./fragenpool.json'),...packs.flatMap(name=>require('./fragenpakete/'+name))];
const token=()=>crypto.randomBytes(24).toString('hex');
const ips=()=>{try{return Object.values(os.networkInterfaces()).flat().filter(x=>x.family==='IPv4'&&!x.internal).map(x=>x.address)}catch{return []}};
const arcadeTypes={css:'text/css; charset=utf-8',png:'image/png',webp:'image/webp',ttf:'font/ttf'};
const port=Number(process.env.PORT||8787), ttl=6*3600e3;
const originSetting=process.env.PUBLIC_ORIGIN||process.env.RENDER_EXTERNAL_URL;
const publicOrigin=originSetting?new URL(originSetting).origin:'';
const hostPassword=process.env.HOST_PASSWORD||'';
if(publicOrigin && !publicOrigin.startsWith('https://')) throw Error('Online: PUBLIC_ORIGIN muss HTTPS verwenden.');
const safeEqual=(a,b)=>crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(),crypto.createHash('sha256').update(b).digest());
const blocked=new Map();
function allow(req,kind,max){
 const now=Date.now(), addr=process.env.TRUST_PROXY==='1' ? (String(req.headers['x-forwarded-for']||'').split(',').at(-1).trim()||req.socket.remoteAddress) : req.socket.remoteAddress;
 if(blocked.size>=3000)for(const [k,v] of blocked)if(v.until<=now)blocked.delete(k);
 const k=kind+':'+addr; let slot=blocked.get(k);
 if(!slot||slot.until<=now){if(!slot&&blocked.size>=6000)error(429,'Bitte später erneut versuchen.');slot={count:0,until:now+60e3};blocked.set(k,slot);}
 if(++slot.count>max)error(429,'Bitte eine Minute warten und erneut versuchen.');
}
const expired=(r,now=Date.now())=>now-r.created>ttl||Boolean(r.pairKey&&now>=r.pairUntil);
function qrData(url){const q=qrcode(0,'M');q.addData(url);q.make();return q.createDataURL(5,20)}
function error(s,m,code){throw Object.assign(Error(m),{status:s,code})}
function avatarChoice(value,required){
 if(avatars.has(value))return value;
 if(required||value!==undefined&&value!=='')error(400,'Wähle bitte einen Pixelavatar.','AVATAR_REQUIRED');
}
function summary(r,p){
 const target=r.answers;
 return {code:r.code,publicOrigin,phase:r.phase,i:r.i,total:r.questions.length,revealedAt:r.phase==='result'?r.revealedAt:undefined,startsAt:r.startsAt,deadline:r.deadline,now:Date.now(),answered:target.size,
 participants:[...r.players.values()].map(x=>({name:x.name,score:x.score,avatar:x.avatar,nick:spass.nickname(r,x.id)})).sort((a,b)=>b.score-a.score),
 pairing:!!r.pairKey,solo:!!r.solo,show:r.show,remote:r.remote,game:r.game,controllerOnly:!!r.controllerOnly,controls:!!p&&p.id===r.controller,me:p?.name,avatar:p?.avatar,selected:p?target.get(p.id):undefined,question:mix.question(r,p),banana:mix.bananaState(r,p),pact:pact.snapshot(r,p),keller:keller.snapshot(r,p),mitlaeufer:crowdAlarm.snapshot(r,p),retry:retry.snapshot(r,p),ladder:ladder.snapshot(r),reactions:spass.reactions(r),awards:r.phase==='end'?spass.awards(r):undefined};
}
function timed(r){return r.phase==='question'}
function finishRound(r,now=Date.now()){
 if(bluff.maybeVote(r,mix.startClock))return;
 if(retry.maybeStart(r,now))return;
 mix.close(r);
 keller.prepare(r,classics);
}
function advance(r){
 const now=Date.now();
 minispiel.tick(r,now);
 if(timed(r)&&now>=r.deadline)finishRound(r,now);
}
function checkQuestions(q){
 if(!Array.isArray(q)||!q.length||q.length>40)error(400,'Bitte 1 bis 40 Fragen eingeben.');
 return q.map(x=>{
 if(!x||typeof x.text!=='string'||!x.text.trim()||x.text.length>240||!Array.isArray(x.options)||x.options.length!==4||x.options.some(a=>typeof a!=='string'||!a.trim()||a.length>100)||!Number.isInteger(x.correct)||x.correct<0||x.correct>3)error(400,'Jede Frage braucht einen Fragetext, vier Antworten und eine richtige Antwort.');
 return {text:x.text.trim(),category:String(x.category||'Allgemeinwissen').slice(0,35),options:x.options.map(a=>a.trim()),correct:x.correct};
 });
}
async function body(req){let chunks=[],size=0;for await(const c of req){size+=c.length;if(size>65536)error(413,'Das Quiz ist zu gross.');chunks.push(c)}try{return JSON.parse(Buffer.concat(chunks).toString()||'{}')??{}}catch{error(400,'Ungültige Eingabe.');}}
const server=http.createServer(async(req,res)=>{
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"};
 function send(status,data,type='application/json; charset=utf-8'){res.writeHead(status,{...headers,'Content-Type':type});res.end(type.startsWith('application/json')?JSON.stringify(data):data)}
 try{
 const u=new URL(req.url,'http://localhost'), path=u.pathname;
 if(req.method==='GET'&&path==='/')return send(200,html,'text/html; charset=utf-8');
 const arc=path.match(/^\/arcade\/([a-z0-9-]+)\.(css|png|webp|ttf)$/);
 if(req.method==='GET'&&arc){try{return send(200,fs.readFileSync(__dirname+path),arcadeTypes[arc[2]])}catch(e){if(e.code!=='ENOENT')throw e;error(404,'Nicht gefunden.');}}
 const avatarPath=path.match(/^\/avatar\/([a-z0-9-]{1,45})\.svg$/);
 if(req.method==='GET'&&avatarPath){
  const svg=avatars.image(avatarPath[1]);if(!svg)error(404,'Avatar nicht gefunden.');
  return send(200,svg,'image/svg+xml; charset=utf-8');
 }
 if(req.method==='GET'&&path==='/healthz')return send(200,{ok:true});
 if(req.method==='GET'&&path==='/sw.js')return send(200,serviceWorker,'text/javascript; charset=utf-8');
 if(req.method==='GET'&&path==='/manifest.webmanifest')return send(200,offline.manifest,'application/manifest+json; charset=utf-8');
 if(req.method==='GET'&&(path==='/arcade/pixel-audio.js'||path==='/arcade/show.js'||path==='/arcade/sprites.js'||path==='/arcade/race.js'||path==='/arcade/minispiel.js'||path==='/arcade/kulisse.js'))return send(200,fs.readFileSync(__dirname+path),'text/javascript; charset=utf-8');
 if(req.method==='GET'&&path==='/api/config')return send(200,{protectedHost:Boolean(hostPassword)});
 if(req.method==='GET'&&path==='/api/demo')return send(200,demo);
 if(req.method==='GET'&&path==='/api/qr'){
  const code=u.searchParams.get('code'), r=rooms.get(code), requested=u.searchParams.get('origin')||'';
  if(!r||expired(r)||r.pairKey||r.phase!=='lobby')error(404,'Raum nicht gefunden.');
  const allowed=ips().map(ip=>'http://'+ip+':'+port);
  const origin=publicOrigin||(allowed.includes(requested)?requested:requested.match(/^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/)?.[0]);
  if(!origin)error(400,'Teilnahmelink ungültig.');
  const gif=Buffer.from(qrData(origin+'/?join='+code).split(',')[1],'base64');
  return send(200,gif,'image/gif');
 }
 if(req.method!=='POST'||!path.startsWith('/api/'))error(404,'Nicht gefunden.');
 if(!(req.headers['content-type']||'').startsWith('application/json'))error(415,'Ungültige Eingabe.');
 const b=await body(req), now=Date.now();
 if(path!=='/api/state')store?.changed();
 if(path==='/api/create'){
  allow(req,'create',12);
  if(b.remote===true&&b.controllerOnly!==true)error(400,'Ungültige Spielansicht.');
  if(publicOrigin&&b.controllerOnly!==true&&!hostPassword)error(400,'Öffne den Raum über den Spielschirm.');
  if(b.controllerOnly!==true&&hostPassword&&!safeEqual(String(b.password||''),hostPassword))error(403,'Das Moderationspasswort stimmt nicht.');
  for(const [key,r] of rooms)if(expired(r,now))rooms.delete(key);
  if(rooms.size>=50)error(429,'Zu viele laufende Räume.');
  let code;do{code=String(crypto.randomInt(100000,1000000))}while(rooms.has(code));
  const t=token(),solo=b.solo===true,controllerOnly=b.controllerOnly===true,remote=controllerOnly&&b.remote===true,show=!b.questions&&b.mode==='show';
  const isLadder=solo&&b.mode==='ladder'&&!b.questions;
  const played=verlauf.fromDevice(b.played);
  const questions=isLadder?ladder.pick(classics,[],played):b.questions?checkQuestions(b.questions):show?mix.pickShow(classics,solo,played):b.mode==='mix'?mix.pick(classics,played):checkQuestions(demo);
  verlauf.mark(questions);
  const hostName=remote?String(b.name||(solo?'Du':'')).trim().slice(0,22):'';
  if(remote&&!hostName)error(400,'Bitte einen Spitznamen eingeben.');
  const players=new Map();
  if(solo&&!controllerOnly)players.set(t,{id:t,name:'Du',score:0});
  if(remote)players.set(t,{id:t,name:hostName,score:0,avatar:avatarChoice(b.avatar,!solo)});
  const pairKey=controllerOnly&&!remote?token():null,pairUntil=now+5*60e3;
  const addresses=publicOrigin?[publicOrigin]:ips().map(ip=>'http://'+ip+':'+port);
  const fallback=typeof b.origin==='string'&&/^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(b.origin)?b.origin:'http://localhost:'+port;
  const pairingLink=pairKey?(addresses[0]||fallback)+'/?join='+code+'#leitung='+pairKey:null;
  rooms.set(code,{code,t,seen:new Set(played),solo,show,remote,ladder:isLadder?ladder.setup():null,game:0,controllerOnly,controller:remote?t:null,pairKey,pairUntil,created:now,phase:'lobby',i:-1,questions,duration:Math.max(8,Math.min(90,Number(b.duration)||20))*1000,deadline:0,players,answers:new Map(),bananas:new Map(),bananaUsed:new Set(),pacts:new Map(),pactUsed:new Set()});
  return send(200,{code,key:t,addresses,...(pairingLink?{pairingLink,pairingQr:qrData(pairingLink)}:{})});
 }
 const r=rooms.get(String(b.code||''));
 if(!r||expired(r,now))error(404,'Raum nicht gefunden oder abgelaufen.','ROOM_EXPIRED');
 advance(r);
 const h=typeof b.key==='string'&&(r.controllerOnly?b.key===r.controller:b.key===r.t),p=typeof b.key==='string'&&r.players.get(b.key);
 if(path==='/api/state'){
  if(b.playerSession===true&&!p)error(403,'Dieser Browser ist nicht mehr mit dem Raum verbunden.','SESSION_GONE');
  return send(200,summary(r,p));
 }
 if(path==='/api/join'){
  allow(req,'join',120);
  if(r.phase!=='lobby')error(409,'Das Quiz hat schon begonnen.');
  const pairs=typeof b.pairKey==='string'&&b.pairKey.length>0;
  if(pairs&&(!r.pairKey||!safeEqual(b.pairKey,r.pairKey)))error(403,'Dieser QR-Code für die Spielleitung ist ungültig oder wurde schon verwendet.');
  if(!pairs&&r.pairKey)error(409,'Die Spielleitung muss zuerst ihr Handy koppeln.');
  const name=String(b.name||'').trim().slice(0,22);
  if(!name)error(400,'Bitte einen Spitznamen eingeben.');
  if((r.solo&&(!r.controllerOnly||r.players.size>0))||r.players.size>=10)error(429,'Dieser Raum ist voll.');
  if([...r.players.values()].some(x=>x.name.toLowerCase()===name.toLowerCase()))error(409,'Dieser Name ist bereits vergeben.');
  const avatar=avatarChoice(b.avatar,!r.solo);
  const id=token();r.players.set(id,{id,name,score:0,avatar});if(pairs){r.controller=id;r.pairKey=null;}return send(200,{code:r.code,key:id});
 }
 if(path==='/api/keller'||path==='/api/mitlaeufer'){
  if(!p)error(403,'Bitte zuerst beitreten.');
  if(path==='/api/keller')keller.choose(r,p,b,error);else crowdAlarm.activate(r,p,b,error);
  return send(200,summary(r,p));
 }
 if(path==='/api/pact'){
  if(!p)error(403,'Bitte zuerst beitreten.');
  pact.act(r,p,b,error);return send(200,summary(r,p));
 }
 if(path==='/api/banana'){
  if(!p)error(403,'Bitte zuerst beitreten.');
  mix.throwBanana(r,p,b,error);return send(200,summary(r,p));
 }
 if(path==='/api/mini'){
  if(!p)error(403,'Bitte zuerst beitreten.');
  minispiel.act(r,p,b,error);if(timed(r)&&r.answers.size>=r.players.size)finishRound(r);return send(200,summary(r,p));
 }
 if(path==='/api/react'){
  if(!p)error(403,'Bitte zuerst beitreten.');
  spass.react(r,p,b,error);return send(200,{ok:true,reactions:spass.reactions(r)});
 }
 if(path==='/api/answer'){
  if(!p)error(403,'Bitte zuerst beitreten.');
  mix.submit(r,p,b,error);if(r.solo||r.answers.size>=stechen.expected(r))finishRound(r);return send(200,summary(r,p));
 }
 if(path!=='/api/control')error(404,'Nicht gefunden.');
 if(!h)error(403,'Nur die Moderation kann das Spiel steuern.');
 if(b.action==='rematch'&&r.phase==='end'&&(r.show||r.ladder)){
  r.previousQuestions=r.questions;for(const q of r.questions)r.seen.add(verlauf.key(q.text));
  r.questions=r.ladder?ladder.pick(classics,r.previousQuestions,r.seen):mix.pickShow(classics,r.solo||r.players.size<2,verlauf.avoidSet(r.seen));verlauf.mark(r.questions);if(r.ladder)r.ladder=ladder.setup();r.phase='lobby';r.i=-1;r.game++;
  r.answers.clear();r.bananas.clear();r.bananaUsed.clear();r.pacts.clear();r.pactUsed.clear();r.keller=null;r.mitlaeufer=null;r.retry=null;r.tiebreak=null;r.mini=null;spass.reset(r);r.deadline=0;r.startsAt=0;
  for(const x of r.players.values())x.score=0;
 }
 else if(b.action==='cashout'){if(!ladder.cashOut(r))error(409,'Du kannst nur direkt nach der zweiten Sicherheitsstufe aussteigen.');r.phase='end';}
 else if(b.action==='reveal'&&r.phase==='result'){}
 else if(b.action==='reveal'&&timed(r)){if(Date.now()<r.startsAt)error(409,'Die Lesezeit läuft noch.');if(r.retry)return send(200,summary(r,p));if(r.show&&r.answers.size<stechen.expected(r))error(409,'Warte auf alle Antworten oder den Ablauf des Timers.');finishRound(r);}
 else if(b.action==='next'&&(r.phase==='lobby'||r.phase==='result')){
  if(r.controllerOnly&&r.phase==='result'&&r.questions[r.i].type==='estimate'&&Date.now()-r.revealedAt<1350)error(409,'Die Auflösung läuft noch.');
  if(r.show&&r.phase==='lobby'&&!r.solo&&r.questions.some(q=>q.type==='crowd')!==(r.players.size>=2)){r.questions=mix.pickShow(classics,r.players.size<2,verlauf.avoidSet(r.seen,r.previousQuestions));verlauf.mark(r.questions);}
  if(r.ladder?.failed||r.i+1===r.questions.length&&!stechen.start(r))r.phase='end';
  else{if(r.phase==='result'&&r.i===3)keller.apply(r);r.i++;r.retry=null;r.answers.clear();const q=r.questions[r.i];mix.startClock(r,'question',q.text+(q.options?' '+q.options.join(' '):''));bluff.begin(r);minispiel.begin(r);}
 }else error(409,'Diese Aktion ist gerade nicht möglich.');
 send(200,summary(r,p));
 }catch(e){send(e.status||500,{error:e.status?e.message:'Beim Server ist ein Fehler aufgetreten.',code:e.status?e.code:undefined});if(!e.status)console.error(e);}
});
// Running games survive a restart (see speicher.js). SPIELSTAND=aus turns it off.
const store=process.env.SPIELSTAND==='aus'?null:speicher.autosave(rooms,r=>!expired(r));
if(store){const n=speicher.load(rooms,r=>!expired(r));if(n)console.log('Spielstand geladen: '+n+' Raum/Räume.');}
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>{store?.stop();process.exit(0);});
server.listen(port,'0.0.0.0',()=>{console.log('Quizfunk läuft: http://localhost:'+port);for(const ip of ips())console.log('Im selben WLAN: http://'+ip+':'+port)});
