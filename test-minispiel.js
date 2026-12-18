'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const mini=require('./minispiel'),show=require('./gameshow'),mix=require('./spielmix');
const error=(status,message)=>{throw Object.assign(new Error(message),{status});};

// ---- Place in the show ----
const classics=[...require('./fragen.json'),...require('./fragenpool.json')],estimates=require('./schaetzfragen.json');
delete process.env.MINISPIEL;
const seen=new Set();
for(let n=0;n<60;n++){
 const round=show.pick(classics,estimates,false);
 assert.equal(round.length,9);assert.equal(round[7].type,'mini');assert.equal(round[8].finale,true);
 assert.equal(round.filter(q=>q.type==='mini').length,1);seen.add(round[7].mini);
}
assert.deepEqual([...seen].sort(),Object.keys(mini.games).sort(),'every game turns up');
assert.equal(show.pick(classics,estimates,true).some(q=>q.type==='mini'),false,'solo has no mini game');
process.env.MINISPIEL='aus';assert.equal(show.pick(classics,estimates,false).length,8);
process.env.MINISPIEL='turm';assert.equal(show.pick(classics,estimates,false)[7].mini,'turm');
delete process.env.MINISPIEL;

// ---- Plans ----
for(let n=0;n<200;n++){
 const looks=mini.makePlan('schaut',30000).looks;
 assert.ok(looks.length>=4);assert.ok(!looks[0].fake);
 looks.forEach((l,i)=>{assert.ok(l.see-l.at>=450,'time to react');assert.ok(l.until<=30000);assert.ok(l.until>l.see);if(i)assert.ok(l.at-looks[i-1].until>=1500,'time to sneak');});
 const pops=mini.makePlan('tomaten',30000).pops;
 assert.ok(pops.length>=18,'enough targets');
 for(let h=0;h<6;h++){const own=pops.filter(p=>p.hole===h);own.forEach((p,i)=>{assert.ok(p.until>p.at+400&&p.until<30000);if(i)assert.ok(p.at>own[i-1].until,'one thing per window');});}
 // The first 5 s teach: Pixel only, one at a time. Gold and the cat come later.
 const early=pops.filter(p=>p.at<5000);
 assert.ok(early.length>=2&&early.every(p=>p.kind==='pixel'),'only Pixel at first');
 early.forEach((p,i)=>{if(i)assert.ok(p.at>=early[i-1].until+400,'one at a time');});
 const late=pops.filter(p=>p.at>=5000);assert.equal(late[0].kind,'gold','gold is first');assert.equal(late[2].kind,'katze','the cat is third');assert.ok(late.slice(0,2).every(p=>p.kind!=='katze'),'the cat never comes first');
 assert.ok(pops.filter(p=>p.kind!=='pixel').every(p=>p.at>=5000));
 assert.ok(pops.filter(p=>p.at>=20000).length>pops.filter(p=>p.at<10000).length-3,'it speeds up');
 const m=mini.makePlan('museum',45000);
 assert.equal(new Set(m.items.map(x=>x.slot)).size,10);assert.equal(m.finds.length,mini.FINDS);
 assert.ok(m.finds.every(f=>m.items.some(x=>x.thing===f.thing)&&f.clue));
}

// ---- Rooms ----
const room=(id,names=['Ada','Ben','Cleo'])=>({phase:'question',i:0,game:1,show:true,questions:[mini.bank.find(q=>q.mini===id)],answers:new Map(),bananas:new Map(),players:new Map(names.map((name,i)=>['p'+i,{id:'p'+i,name,avatar:'a'+i,score:0}]))});
const send=(r,i,b,now)=>mini.act(r,r.players.get('p'+i),{i:r.i,game:r.game,...b},error,now);
const scores=r=>[...r.players.values()].map(p=>p.score);

{ // Sneaking: reports are clamped, "done" is final, everyone gets at most 100.
 const r=room('schaut');mini.begin(r,1000);const t=r.startsAt+10;
 assert.throws(()=>send(r,0,{v:5},r.startsAt-1),/Gleich/);
 assert.throws(()=>send(r,0,{v:'x'},t),/Ungültig/);
 assert.throws(()=>mini.act(r,r.players.get('p0'),{i:1,game:1,v:1},error,t),/vorbei/);
 send(r,0,{v:9999,n:2,done:true},t);send(r,0,{v:1},t);send(r,1,{v:50,n:'<b>',x:-4},t);
 assert.equal(r.answers.size,1);
 mix.close(r);assert.deepEqual(scores(r),[100,40,0]);
 const q=mix.question(r,r.players.get('p0'));
 assert.equal(q.mini.result[0].label,'Am Ziel, 2-mal erwischt');assert.ok(q.comment);
 assert.equal(q.mini.result[1].label,'50 % geschafft');
 assert.ok(!JSON.stringify(q).includes('"p0"'),'no player ids leave the server');
}
for(const [id,a,b,want] of [['turm',8,4,[100,50,0]],['tomaten',12,3,[100,25,0]],['museum',5,2,[100,40,0]]]){
 const r=room(id);mini.begin(r);send(r,0,{v:a},r.startsAt+1);send(r,1,{v:b},r.startsAt+1);mix.close(r);assert.deepEqual(scores(r),want,id);
}
{const r=room('turm');mini.begin(r);mix.close(r);assert.deepEqual(scores(r),[0,0,0]);assert.match(mix.question(r).comment,/Schwerkraft/);}

{ // Bomb: only the holder throws, not straight back, explosions move it on.
 const r=room('bombe');mini.begin(r,1000);const m=r.mini,s=r.startsAt;
 const idx=id=>Number(id[1]),name=id=>r.players.get(id).name;
 const first=m.holder,others=[...r.players.keys()].filter(x=>x!==first);
 send(r,idx(others[0]),{to:name(others[1])},s+600);assert.equal(m.holder,first);
 send(r,idx(first),{to:name(others[0])},s+100);assert.equal(m.holder,first,'too early');
 send(r,idx(first),{to:name(others[0])},s+600);assert.equal(m.holder,others[0]);
 send(r,idx(others[0]),{to:name(first)},s+1300);assert.equal(m.holder,others[0],'not straight back');
 send(r,idx(others[0]),{to:name(others[1])},s+1300);assert.equal(m.holder,others[1]);
 const snap=JSON.stringify(mix.question(r,r.players.get('p0')));assert.ok(!snap.includes('boomAt')&&!snap.includes(String(m.boomAt)),'the fuse stays secret');
 const at=m.boomAt;mini.tick(r,at-1);assert.equal(m.booms.length,0);
 mini.tick(r,at);assert.deepEqual(m.booms,[{id:others[1],at}]);assert.notEqual(m.holder,others[1]);
 mini.tick(r,r.startsAt+10*60000);assert.ok(m.booms.length>=3&&m.booms.length<=6);
 assert.ok(m.booms.every(b=>b.at<=s+mini.games.bombe.ms));
 const saved=JSON.parse(JSON.stringify(m.booms));r.deadline=Date.now();mix.close(r);
 const hits=id=>saved.filter(b=>b.id===id).length;
 assert.deepEqual(scores(r),[...r.players.keys()].map(id=>Math.max(0,100-40*hits(id))));
}
{const r=room('bombe',['Ada','Ben']);mini.begin(r,1000);const a=r.mini.holder,b=a==='p0'?'p1':'p0',nm=id=>r.players.get(id).name;
 send(r,Number(a[1]),{to:nm(b)},r.startsAt+500);send(r,Number(b[1]),{to:nm(a)},r.startsAt+1000);assert.equal(r.mini.holder,a,'two players may throw back');}

// ---- Explaining and getting ready ----
{ // Everybody ready: the start moves up to a short countdown, never later.
 const r=room('turm');mini.begin(r,1000);
 assert.equal(r.startsAt,1000+mini.EXPLAIN);assert.ok(mini.EXPLAIN<=20000);
 const end=r.startsAt,dead=r.deadline;
 send(r,0,{ready:true},2000);send(r,0,{ready:true},2100);assert.equal(r.startsAt,end,'one of three is not enough');
 let snap=mix.question(r,r.players.get('p0')).mini.players;assert.deepEqual(snap.map(x=>x.ready),[true,false,false]);
 assert.throws(()=>send(r,0,{v:1},2000),/Gleich/,'no game input before the start');
 send(r,1,{ready:true},3000);assert.equal(r.startsAt,end);
 send(r,2,{ready:true},4000);assert.equal(r.startsAt,4000+mini.COUNT);assert.equal(r.deadline,dead-(end-r.startsAt));
 const at=r.startsAt;send(r,0,{ready:true},4100);assert.equal(r.startsAt,at,'double ready changes nothing');
 send(r,1,{ready:true},at+50);assert.equal(r.startsAt,at,'too late is ignored');
 assert.ok(!JSON.stringify(mix.question(r,r.players.get('p0'))).includes('"p1"'));
}
{ // Late ready (after the start) never moves it back.
 const r=room('museum');mini.begin(r,1000);const end=r.startsAt;
 for(let i=0;i<3;i++)send(r,i,{ready:true},end+10);assert.equal(r.startsAt,end);
 // Ready close to the end: no later start than planned.
 const q=room('tomaten');mini.begin(q,1000);for(let i=0;i<3;i++)send(q,i,{ready:true},q.startsAt-500);assert.equal(q.startsAt,1000+mini.EXPLAIN,'ready 0.5 s before the end: a countdown would be later, so nothing moves');
}
{ // The bomb moves with the start: the fuse keeps its length.
 const r=room('bombe');mini.begin(r,1000);const fuse=r.mini.boomAt-r.startsAt,since=r.mini.since-r.startsAt;
 for(let i=0;i<3;i++)send(r,i,{ready:true},2000);
 assert.equal(r.startsAt,2000+mini.COUNT);assert.equal(r.mini.boomAt-r.startsAt,fuse);assert.equal(r.mini.since-r.startsAt,since);
 mini.tick(r,r.startsAt-1);assert.equal(r.mini.booms.length,0,'no bang before the start');
 const first=r.mini.holder,other=[...r.players.keys()].find(x=>x!==first);
 send(r,Number(first[1]),{to:r.players.get(other).name},r.startsAt+600);assert.equal(r.mini.holder,other);
}

// ---- The phone's own rules ----
const box={window:{},document:undefined,Math,Map,Set};vm.runInNewContext(fs.readFileSync(__dirname+'/arcade/minispiel.js','utf8'),box);
const P=box.window.PixelMini;
for(const thing of Object.keys(mini.things))assert.ok(P.things.includes(thing)&&P.drawn(thing),thing+' has a picture');
const looks=[{at:1000,see:1500,until:3000,fake:false},{at:5000,see:5400,until:5650,fake:true}];
assert.equal(P.watching(looks,500),0);assert.ok(P.watching(looks,1250)<1);assert.equal(P.watching(looks,2000),2);assert.equal(P.watching(looks,5600),.5);assert.equal(P.watching(looks,3000),0);
const run=hold=>{const me={v:0,n:0,done:false,seen:0,stun:0};for(let t=0;t<30000;t+=16)P.sneak(me,plan,t,16,hold(t));return me;};
let plan=looks;
const blind=run(()=>true);assert.ok(blind.n>=1);
for(let n=0;n<100;n++){
 plan=mini.makePlan('schaut',30000).looks;
 // Stops 300 ms after Pixel starts to turn, goes again 300 ms after it looks away.
 const careful=run(t=>!plan.some(l=>t>=l.at+300&&t<l.until+300));
 assert.equal(careful.n,0,'careful players are never caught');assert.equal(careful.done,true,'and reach the cup');
 assert.ok(run(()=>true).n>=1,'running blindly gets caught');
}
const tower=[];assert.equal(P.drop(tower,3),'ok');assert.equal(P.drop(tower,4),'perfect');assert.equal(tower[1],3);assert.equal(P.drop(tower,10),'ok');assert.equal(P.drop(tower,25),'miss');assert.equal(tower.length,2);
assert.equal(P.popAt([{hole:2,at:100,until:200}],150,2),0);assert.equal(P.popAt([{hole:2,at:100,until:200}],150,1),-1);

// ---- Drawing: every game, every phase, with a stub canvas ----
{
 const code=fs.readFileSync(__dirname+'/arcade/minispiel.js','utf8');
 const names=['Ada','Ben','Cleo','Dora','Emil','Fabi','Gina','Hugo','Ines','Jan'];
 for(const view of [{name:'phone',w:375,h:812,dpr:2},{name:'screen',w:1440,h:810,dpr:1},{name:'small',w:320,h:568,dpr:2}])for(const n of [1,3,10])for(const id of Object.keys(mini.games))for(const mine of [true,false]){
  if(view.name==='small'&&n===3)continue;
  let T=0,raf=null,now=0;const boxListen={},winListen={};
  const ctx=()=>new Proxy({},{get(o,k){if(k in o)return o[k];if(k==='getImageData'||k==='createImageData')return (a,b,w,h)=>{if(k==='createImageData'){w=a;h=b;}return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};};if(k==='measureText')return v=>({width:String(v).length*4});return ()=>{};},set(o,k,v){o[k]=v;return true;}});
  const el=()=>{const e={style:{},classList:{add(){},remove(){}},width:0,height:0,clientWidth:view.w,clientHeight:view.h,append(){},remove(){},setAttribute(){},addEventListener(t,f){(boxListen[t]||=[]).push(f);},removeEventListener(){},getBoundingClientRect:()=>({left:0,top:0,width:view.w,height:view.h}),getContext:()=>ctx(),focus(){},setPointerCapture(){}};return e;};
  class Img{constructor(){this.complete=true;}set src(u){const big=/(buehne|keller|museum)\.png/.test(u);this.naturalWidth=/bude/.test(u)?192:/avatar/.test(u)?16:384;this.naturalHeight=/\.svg/.test(u)?16:big?648:216;}}
  const win={devicePixelRatio:view.dpr,matchMedia:()=>({matches:false}),addEventListener(t,f){(winListen[t]||=[]).push(f);},removeEventListener(){}};
  const sandbox={window:win,document:{createElement:el,body:{append(){},classList:{add(){},remove(){}}}},Math,Map,Set,Image:Img,performance:{now:()=>T},requestAnimationFrame:f=>{raf=f;},setTimeout:()=>0,console,Float32Array,Uint8ClampedArray,JSON,Date};
  vm.runInNewContext(code,sandbox);const PM=win.PixelMini;
  const r=room(id,names.slice(0,n));mini.begin(r,1000);const sent=[];
  const state=()=>({code:'X',game:1,i:0,phase:'question',startsAt:r.startsAt,participants:[...r.players.values()].map(p=>({name:p.name,avatar:p.avatar,score:0})),question:{text:mini.games[id].title,mini:mini.snapshot(r,r.players.get('p0'),false)}});
  const options={s:state(),me:mine?'Ada':null,now:()=>now,send:b=>sent.push(b)};
  const drive=ms=>{for(let k=0;k<ms/40;k++){T+=40;raf?.(T);}};
  const fire=(t,e)=>{for(const f of boxListen[t]||[])f({preventDefault(){},pointerId:1,...e});};
  const at=(t,fn)=>{now=r.startsAt+t;mini.tick(r,now);if(fn)fn();options.s=state();PM.update(options);drive(240);};
  const label=`${id} ${n} ${view.name} ${mine?'player':'screen'}`;
  at(-15000);drive(400);
  for(const f of winListen.keydown||[])f({key:' ',repeat:false,preventDefault(){}});
  if(mine){fire('pointerdown',{clientX:view.w/2,clientY:view.h-40});fire('pointerup',{});}
  r.mini.ready=new Set([...r.players.keys()]);
  at(-2500);at(-900);at(300);
  at(2000,()=>{if(id==='bombe'){r.mini.holder='p0';r.mini.since=now-1000;}});
  for(let k=0;k<6;k++){
   if(mine){fire('pointerdown',{clientX:view.w*(.2+.12*k),clientY:view.h*(.35+.08*k)});fire('pointerup',{});}
   at(4000+k*1800,()=>{
    if(id==='tomaten'||id==='turm'||id==='schaut'||id==='museum')for(const p of r.players.values())if(p.id!=='p0')r.mini.live.set(p.id,{v:k*2+(p.id==='p1'?3:0)-(k===4?2:0),n:k,x:300+k*70,y:500,done:false});
    if(id==='bombe'&&k===3){mini.tick(r,r.mini.boomAt+1);}
   });
  }
  if(id==='bombe'){const tiles=[...r.players.values()][1];if(tiles){at(21000,()=>{mini.tick(r,r.mini.boomAt+1);r.mini.holder='p0';});if(mine){fire('pointerdown',{clientX:view.w/2,clientY:view.h*.45});fire('pointerup',{});drive(200);}}}
  at(r.mini?0:0);at(mini.games[id].ms+600);
  assert.equal(PM.failures(),0,label+': '+(PM.lastFailure()?.stack||''));
  PM.stop();
 }
}

// ---- Survives a restart ----
{const r=room('bombe');mini.begin(r);const copy=structuredClone(r);assert.deepEqual(copy.mini,r.mini);}
console.log('Minispiel: Pläne, Regeln, Punkte und Handy-Logik sind in Ordnung.');
