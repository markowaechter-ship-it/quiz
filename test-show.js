'use strict';
const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=readFileSync(__dirname+'/quiz.html','utf8'), js=html.split('<script>')[1].split('</script>')[0];
const stub={classList:{remove(){},toggle(){}}}, body={dataset:{}};const c=vm.createContext({document:{body,querySelector:()=>stub,getElementById:id=>['timer','typed','banana-form','banana-target','arcade-sidebar'].includes(id)?null:stub},location:{search:'',hash:''},URLSearchParams,setInterval(){},window:{}});
vm.runInContext(js,c);
function stage(q,settling){return vm.runInContext('estimateStage('+JSON.stringify(q)+','+settling+')',c);}
const q={value:64,unit:'Felder',guesses:[{name:'<img>',value:65,gap:1},{name:'Rosa',value:40,gap:24}]};
const pre=stage(q,true),post=stage(q,false);
assert.match(pre,/Die Tipps sind drin/);assert.match(pre,/65 Felder/);assert.doesNotMatch(pre,/>64<|64 Felder|truth-pin|daneben|am nächsten/);
assert.match(post,/64 Felder/);assert.match(post,/truth-pin|am nächsten/);
assert.match(post,/&lt;img&gt;/);assert.doesNotMatch(post,/<img>/);
const equal=stage({value:64,unit:'Felder',guesses:[{name:'Solo',value:64,gap:0}]},false);
assert.match(equal,/--at:50%/);assert.doesNotMatch(equal,/NaN|Infinity/);
assert.match(stage({value:64,unit:'Felder',guesses:[]},false),/niemand einen Tipp/);
console.log('Schätzshow: Tipps zuerst, Auflösung danach, Solo und leere Runde geprüft.');

const stageState={phase:'question',controllerOnly:true,i:0,total:8,question:{mode:'Klassiker',category:'Natur',text:'Welches Tier ist ein Säugetier?',options:['Walhai','Delfin','Pinguin','Krokodil']},offset:0,startsAt:0,deadline:60000,participants:[],answered:0};
for(const role of ['player','screen']){
 vm.runInContext('role='+JSON.stringify(role)+';drawKey="";draw('+JSON.stringify(stageState)+')',c);
 assert.equal(body.dataset.view,role==='player'?'controller':'screen');
 assert.match(stub.innerHTML,/<strong>A<\/strong><span>Walhai/);
 assert.match(stub.innerHTML,/<strong>B<\/strong><span>Delfin/);
}
console.log('Arcade-Layout: dieselben Fragen und Antworttexte in beiden Ansichten.');

function banana(banana,player,phase='result'){
 return vm.runInContext('bananaStage('+JSON.stringify({phase,banana})+','+player+')',c);
}
const available={cost:1,current:[],upcoming:[],targets:['<Nina>']};
assert.match(banana(available,true),/Schale legen/);
assert.match(banana(available,true),/&lt;Nina&gt;/);
assert.doesNotMatch(banana(available,false),/Schale legen/);
const pending={...available,targets:[],upcoming:[{from:'Luca',to:'<Nina>'}]};
assert.match(banana(pending,false),/für die nächste Frage/);
const outcome={...pending,upcoming:[],current:[{from:'Luca',to:'<Nina>',hit:false,loss:1}]};
for(const player of [true,false])assert.match(banana(outcome,player),/Luca.*eigene[n]? Banane.*−1 Punkt/);
assert.equal(banana(outcome,true,'end'),'');
console.log('Bananenschale: Handy-Auswahl und identische Auflösung auf Handy und Spielschirm.');

const showOpen={...stageState,show:true,game:0,question:{mode:'Was tippt die Runde?',type:'crowd',category:'Party',text:'Schlimmster Mitbewohner?',options:['Ziege','Papagei','Waschbär','Lama'],cue:'Tippe wie die anderen.',points:100}};
const showClosed={...showOpen,phase:'result',question:{...showOpen.question,winners:[2],counts:[1,0,2,0],comment:'Das hat der Waschbär nicht kommen sehen.'}};
for(const role of ['player','screen']){
 vm.runInContext('role='+JSON.stringify(role)+';drawKey="";draw('+JSON.stringify(showOpen)+')',c);
 assert.match(stub.innerHTML,/Tippe wie die anderen/);
 assert.doesNotMatch(stub.innerHTML,/MEHRHEIT|kommen sehen/);
 vm.runInContext('draw('+JSON.stringify(showClosed)+')',c);
 assert.match(stub.innerHTML,/Waschbär.*Mehrheit/);
 assert.match(stub.innerHTML,/Das hat der Waschbär nicht kommen sehen/);
 if(role==='player')assert.match(stub.innerHTML,/id="show-scores".*Zwischenstand/);
}
vm.runInContext('role="player";code="123456";drawKey="";draw({phase:"lobby",controls:true,controllerOnly:true,remote:true,show:true,participants:[],publicOrigin:"https://quiz.example"})',c);
assert.match(stub.innerHTML,/https:\/\/quiz.example\/\?join=123456/);
assert.match(stub.innerHTML,/https:\/\/quiz.example\/\?screen=123456/);
assert.match(stub.innerHTML,/Teilnahmelink kopieren/);
console.log('Gameshow-Ansicht: Moderation, Mehrheitsauflösung und getrennte Links sichtbar.');

async function verifyNewEntry(){
 vm.runInContext('home()',c);
 for(const label of ['Neues Spiel','Mitspielen','Solo spielen'])assert.match(stub.innerHTML,new RegExp(label));
 assert.doesNotMatch(stub.innerHTML,/JSON|Antwortzeit|Spielschirm öffnen/);
 vm.runInContext('setup()',c);
 assert.match(stub.innerHTML,/name="name"[^>]+required/);
 assert.match(stub.innerHTML,/<button type="submit">Raum erstellen/);
 assert.match(stub.innerHTML,/<details class="entry-extra"><summary>Spieleinstellungen<\/summary>.*name="duration".*Eigene Fragen \(JSON\)/);
 assert.doesNotMatch(stub.innerHTML,/name="duration"[^>]+required/);
 vm.runInContext('join("123456")',c);
 assert.match(stub.innerHTML,/<input type="hidden" name="code" value="123456"/);
 assert.doesNotMatch(stub.innerHTML,/inputmode="numeric"/);
 vm.runInContext('join()',c);
 assert.match(stub.innerHTML,/inputmode="numeric"/);

 const calls=[], created={code:'123456',key:'test-key'};
 c.mockAPI=(path,args)=>{calls.push({path,args});return Promise.resolve(created)};
 c.mockStart=(...args)=>calls.push({path:'navigate',args});
 c.trigger={disabled:false};c.location.origin='https://quiz.example';
 await vm.runInContext('api=mockAPI;start=mockStart;openGame({solo:true},trigger)',c);
 assert.deepEqual(calls.map(x=>x.path),['create','control','navigate']);
 assert.equal(calls[0].args.duration,20);
 assert.equal(calls[0].args.remote,true);
 assert.equal(calls[1].args.action,'next');
 assert.equal(c.trigger.disabled,false);
 calls.length=0;
 await vm.runInContext('openGame({name:"Nina",duration:""},trigger)',c);
 assert.deepEqual(calls.map(x=>x.path),['create','navigate']);
 assert.equal(calls[0].args.name,'Nina');
 assert.equal(calls[0].args.duration,20);
 console.log('Einstieg: drei klare Wege, Direktstart für Solo, Standardwerte und Raumcode aus Einladungslink.');
}
verifyNewEntry().catch(e=>{console.error(e);process.exitCode=1});

function badge(question,selected,player=true){
 const sample={phase:'result',question,participants:[{name:'Spielerin',score:0}],selected};
 return vm.runInContext('resultBadge('+JSON.stringify(sample)+','+player+')',c);
}
const classical={type:'classic',options:['Walhai','Delfin','Pinguin','Krokodil'],correct:1,counts:[0,1,0,0],points:200};
assert.match(badge(classical,1),/result-badge--good.*shape-rendering="crispEdges".*Richtig!.*\+200 Punkte/);
assert.match(badge(classical,0),/result-badge--bad.*Falsch!.*Richtig: Delfin/);
assert.match(badge(classical),/Nicht beantwortet/);
assert.match(badge(classical,undefined,false),/1 von 1 richtig.*Delfin/);
assert.match(badge({type:'estimate',value:0,unit:'°C'},0),/Genau getroffen!/);
assert.match(badge({type:'estimate',value:3,unit:'Herzen'},4),/1 Herzen daneben/);
assert.match(badge(showClosed.question,2),/Mehrheit getroffen/);
assert.match(badge(showClosed.question,0),/Nicht die Mehrheit/);
const trapMade=vm.runInContext('bananaNotice({banana:{current:[{from:"Luca",to:"Nina",hit:false,loss:1}]}})',c);
assert.match(trapMade,/Luca rutscht selbst aus! −1 P/);
console.log('Pixel-Auflösung: richtig, falsch, unbeantwortet, Schätzung, Mehrheit und öffentliche Joker-Pointe geprüft.');
const requestPact={targets:['<Nina>'],bonus:50,current:[],upcoming:[],incoming:'<Alex>'};
const displayPact=(fn,pact,player)=>vm.runInContext(fn+'({pact:'+JSON.stringify(pact)+'},'+player+')',c);
assert.match(displayPact('pactPanel',requestPact,true),/Pakt anbieten/);
assert.match(displayPact('pactPanel',requestPact,true),/&lt;Nina&gt;/);
assert.match(displayPact('pactNotice',requestPact,true),/&lt;Alex&gt;.*Annehmen.*Ablehnen/);
assert.equal(displayPact('pactNotice',requestPact,false),'');
assert.match(displayPact('pactNotice',{...requestPact,incoming:undefined,current:[{from:'A',to:'B',result:'both'}]},false),/Je \+50 Punkte/);
assert.match(displayPact('pactNotice',{...requestPact,current:[{from:'A',to:'B',result:'from'}]},false),/A wusste es. B hatte Vertrauen. Kein Pakt-Bonus./);
console.log('Notfall-Pakt-Ansicht: private Einladungen und öffentliche Auflösung.');
const kellerFixture={phase:'result',keller:{player:'<Luca>',choices:['Physik','Kino','Europa'],canChoose:true}};
const kellerView=(s,player)=>vm.runInContext('kellerStage('+JSON.stringify(s)+','+player+')',c);
assert.match(kellerView(kellerFixture,true),/&lt;Luca&gt;.*Physik.*Kino.*Europa/);
assert.doesNotMatch(kellerView(kellerFixture,false),/button/);
assert.match(kellerView({phase:'result',keller:{...kellerFixture.keller,chosen:'Europa'}},true),/Kellerwahl.*Europa/);
const hintFixture={phase:'question',mitlaeufer:{counts:[1,0,2,0]}};
const hintView=(s,player)=>vm.runInContext('mitlaeuferStage('+JSON.stringify(s)+','+player+')',c);
assert.match(hintView(hintFixture,true),/nur für dich.*A 1.*C 2/);
assert.equal(hintView(hintFixture,false),'');
assert.equal(hintView({...hintFixture,retry:{active:true}},true),'');
const retried={...stageState,show:true,now:Date.now(),retry:{active:true,previous:0,points:50}};
vm.runInContext('role="player";drawKey="";draw('+JSON.stringify(retried)+')',c);
assert.match(stub.innerHTML,/Zweite Chance!/);
assert.match(stub.innerHTML,/id="a0" disabled.*Erster Tipp/);
assert.doesNotMatch(stub.innerHTML,/id="a1" disabled/);
console.log('Drei Sonderregeln sichtbar: Kategorienwahl, private Stimmen und gesperrter erster Tipp.');
const ls={cleared:3,bank:300,failed:false,steps:[50,150,300,600,1000,1800,3000,5000],saves:[2,4],justSaved:true};
const ladderView=(s,i)=>vm.runInContext('ladderStage('+JSON.stringify({ladder:s,i})+')',c);
assert.match(ladderView(ls,2),/Meilenstein erreicht! 300 Punkte/);
assert.match(ladderView(ls,2),/aria-current="step".*Stufe 3/);
assert.match(ladderView({...ls,justSaved:false,failed:true},3),/Dein Lauf endet hier. Gesichert: 300 Punkte/);
console.log('Solo-Leiter-Ansicht: aktuelle Stufe, Sicherheitsstufen und gesicherte Punkte.');
const deviceStore=new Map(),tabStore=new Map();
const simulated=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
c.localStorage=simulated(deviceStore);
c.sessionStorage=simulated(tabStore);
const testKey='1'.repeat(48);
vm.runInContext('role="player";code="123456";key='+JSON.stringify(testKey)+';saveTicket({me:"Nina",phase:"question"});home()',c);
assert.match(stub.innerHTML,/Letzte Runde fortsetzen/);
assert.equal(vm.runInContext('resumeTicket("123456").key',c),testKey);
assert(!stub.innerHTML.includes(testKey));
vm.runInContext('join("123456")',c);
assert.match(stub.innerHTML,/Fortsetzen als Nina/);
assert(!stub.innerHTML.includes(testKey));
vm.runInContext('saveTicket({me:"Nina",phase:"end"});home()',c);
assert.doesNotMatch(stub.innerHTML,/Letzte Runde fortsetzen/);
console.log('Wiedereinstieg im Browser: aktiven Raum anbieten, Schlüssel nicht rendern, abgeschlossenen Raum vergessen.');
const catalog=require('./avatars').catalog;
c.mockAvatars=catalog;
vm.runInContext('avatarCatalog.push(...mockAvatars);role="";setup()',c);
assert.match(stub.innerHTML,/Pixelavatar.*Pflicht/);
assert.match(stub.innerHTML,/Avatar auswählen/);
const firstAvatar=catalog[0];
const gallery=vm.runInContext('avatarOptions('+JSON.stringify(firstAvatar.group)+','+JSON.stringify(firstAvatar.id)+')',c);
assert.equal((gallery.match(/data-avatar=/g)||[]).length,10);
assert.match(gallery,/aria-pressed="true"/);
assert(gallery.includes('/avatar/'+firstAvatar.id+'.svg'));
assert.equal(vm.runInContext('requireAvatar({elements:{avatar:{value:'+JSON.stringify(firstAvatar.id)+'}}})',c),true);
vm.runInContext('join("123456")',c);
assert.match(stub.innerHTML,/Pixelavatar.*Pflicht/);
const lobby={phase:'lobby',i:-1,controls:true,remote:true,controllerOnly:true,show:true,participants:[{name:'Alex',score:0,avatar:firstAvatar.id}],publicOrigin:'https://quiz.example'};
vm.runInContext('role="player";code="123456";drawKey="";draw('+JSON.stringify(lobby)+')',c);
assert(stub.innerHTML.includes('/avatar/'+firstAvatar.id+'.svg'));
assert.match(stub.innerHTML,/Alex/);
console.log('Avatar-Auswahl im Browser: Pflichtfeld, zehn Figuren je Gruppe, gewählte Figur und Anzeige in der Lobby.');
