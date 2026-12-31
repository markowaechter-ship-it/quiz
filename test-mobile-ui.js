'use strict';
// Optional real-browser regression: install Playwright without changing the
// production dependency list, then run node test-mobile-ui.js.
// npm install --no-save --package-lock=false playwright && npx playwright install chromium
// CHROMIUM_EXECUTABLE may point to an existing Chromium binary.
const assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const {chromium,devices}=require('playwright');
const port=18977,origin='http://127.0.0.1:'+port;
const child=spawn(process.execPath,[__dirname+'/server.js'],{env:{...process.env,PORT:String(port),SPIELSTAND:'aus',MINISPIEL:'aus',PUBLIC_ORIGIN:'',RENDER_EXTERNAL_URL:'',HOST_PASSWORD:''},stdio:['ignore','pipe','inherit']});
const ready=new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('exit',c=>reject(Error('Server exited '+c)))});
async function api(route,data){
 const r=await fetch(origin+'/api/'+route,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
 const j=await r.json();assert.equal(r.status,200,JSON.stringify(j));return j;
}
const control=(host,action)=>api('control',{...host,action});
const answer=(player,s,value)=>api('answer',{...player,i:s.i,phase:s.phase,game:s.game,retry:!!s.retry?.active,answer:value});
const avatar=require('./avatars').catalog[0].id;
async function room(mode){
 const host=await api('create',{mode,duration:90});
 const players=await Promise.all(['Nina','Luca','Kim'].map(name=>api('join',{code:host.code,name,avatar})));
 return {host,players};
}
async function measure(page,label){
 for(const [width,height] of [[320,568],[375,667],[390,844],[412,915],[430,932],[667,375]]){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const m=await page.evaluate(()=>{
   const rect=e=>e.getBoundingClientRect(), pane=rect(document.querySelector('#app')), cabinet=rect(document.querySelector('.cabinet')), main=rect(document.querySelector('main'));
   return {width:innerWidth,main:[main.left,main.right],pane:[pane.left,pane.right],cabinet:[cabinet.left,cabinet.right],clipped:[...document.querySelectorAll('#app button,#app input,#app .round-meta,#app .question')].filter(e=>{const b=rect(e);return b.width&&(b.left<-1||b.right>innerWidth+1)}).map(e=>e.id||e.className)};
  });
  assert.ok(Math.abs(m.pane[0]-(m.width-m.pane[1]))<=2,JSON.stringify({label,width,m}));
  assert.ok(Math.abs(m.cabinet[0]-m.pane[0])<=1&&Math.abs(m.main[1]-m.pane[1])<=1,JSON.stringify({label,width,m}));
  assert.deepEqual(m.clipped,[],JSON.stringify({label,width,m}));
 }
 await page.setViewportSize({width:320,height:568});
}
async function watchInput(page,inputId,draft){
 const input=page.locator('#'+inputId);
 await input.fill(draft);await input.focus();
 await page.evaluate(id=>{window.liveInput=document.getElementById(id);window.blurCount=0;liveInput.addEventListener('blur',()=>blurCount++);},inputId);
}
async function assertInput(page,inputId,draft,count){
 await page.waitForFunction(n=>document.querySelector('.status-line')?.textContent.includes(n+'/3'),count);
 const result=await page.evaluate(id=>({same:window.liveInput===document.getElementById(id),focus:document.activeElement?.id,blur:window.blurCount,value:document.getElementById(id)?.value}),inputId);
 assert.deepEqual(result,{same:true,focus:inputId,blur:0,value:draft});
}
async function connect(page,player){
 await page.goto(origin);await page.evaluate(p=>start('player',p.code,p.key),player);
 await page.waitForSelector('.lobby-layout');
}
(async()=>{let browser;try{
 await ready;
 browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await browser.newPage({...devices['iPhone SE'],viewport:{width:320,height:568},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const {host,players:[a,b,c]}=await room('mix');await connect(page,a);
 await measure(page,'Lobby');
 let s=await control(host,'next');await page.waitForSelector('#a0');
 await measure(page,'Wissensfrage');
 for(const p of [a,b,c])await answer(p,s,0);
 s=await control(host,'next');assert.equal(s.question.type,'estimate');
 await page.waitForSelector('#estimate-answer');await measure(page,'Schätzfrage');
 await watchInput(page,'estimate-answer','123');
 await answer(b,s,25);await assertInput(page,'estimate-answer','123',1);
 await page.locator('#estimate-answer').press('4');await answer(c,s,50);await assertInput(page,'estimate-answer','1234',2);
 await page.locator('#typed button').click();await page.waitForFunction(()=>document.body.dataset.phase==='result');
 assert.equal((await api('state',a)).selected,1234);assert.equal(await page.locator('#typed').count(),0);
 await measure(page,'Schätz-Auflösung');
 s=await control(host,'next');await page.waitForSelector('#a0');
 for(const p of [a,b,c])await answer(p,s,0);
 s=await control(host,'next');await page.waitForSelector('#estimate-answer');assert.equal(await page.locator('#estimate-answer').inputValue(),'');
 console.log('Schätzfragen: zwei Antworten anderer Geräte, Fokus/Knoten/Wert bleiben, Abgabe und neue leere Eingabe geprüft. Zentrierte Ansichten auf sechs Viewports geprüft.');

 const show=await room('show'),[p1,p2,p3]=show.players;await connect(page,p1);
 for(let i=0;i<5;i++){
  const q=await control(show.host,'next');
  let r;for(const p of show.players)r=await answer(p,q,q.question.type==='estimate'?250:0);
  if(r.retry?.active){const previous=r;for(const p of show.players)r=await answer(p,previous,1);}
  assert.equal(r.phase,'result');
 }
 s=await control(show.host,'next');assert.equal(s.question.type,'bluff');assert.equal(s.question.stage,'write');
 await page.waitForSelector('#bluff-answer');await measure(page,'Bluff');
 await watchInput(page,'bluff-answer','Meine Idee');
 await answer(p2,s,'Antwort der zweiten Person');await assertInput(page,'bluff-answer','Meine Idee',1);
 await page.locator('#bluff-answer').press('End');await page.locator('#bluff-answer').press('!');await answer(p3,s,'Antwort der dritten Person');await assertInput(page,'bluff-answer','Meine Idee!',2);
 await page.locator('#typed button').click();await page.waitForSelector('#a0');assert.equal(await page.locator('#typed').count(),0);
 assert.equal((await api('state',p1)).question.stage,'vote');
 await measure(page,'Bluff-Abstimmung');
 assert.deepEqual(errors,[]);
 console.log('Bluff-Fragen: Text, Fokus und unveränderter DOM-Knoten bei zwei anderen Antworten; Wechsel zur Abstimmung korrekt.');
}finally{await browser?.close();child.kill()}})().catch(e=>{console.error(e);process.exitCode=1});
