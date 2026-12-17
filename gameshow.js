'use strict';
const {randomInt}=require('node:crypto');
const weird=[
 ['Majas Vater hat vier Kinder: Nord, Ost, Süd und …?',['West','Maja','Kompass','GPS'],1,'West war so nah dran. Geografisch jedenfalls.'],
 ['Du überholst im Rennen die Person auf Platz zwei. Auf welchem Platz bist du jetzt?',['Eins','Zwei','Drei','Auf Bewährung'],1,'Platz eins fährt immer noch vor dir. Sogar mit einem Vorsprung an Selbstvertrauen.'],
 ['Wie viele Monate haben einen 28. Tag?',['Einen','Zwei','Elf','Zwölf'],3,'Der Februar war nur der lauteste Verdächtige.'],
 ['Fünf Kerzen brennen. Du pustest zwei aus. Wie viele brennen unmittelbar danach?',['Zwei','Drei','Fünf','Alle, wenn du schlecht pustest'],1,'Drei Kerzen halten die Stellung. Die anderen zwei machen Pause.'],
 ['Was wiegt mehr: ein Kilo Federn oder ein Kilo Kartoffeln?',['Federn','Kartoffeln','Beide wiegen gleich viel','Die Tüte, wenn sie reisst'],2,'Ein Kilo bleibt ein Kilo. Die Kartoffeln fühlen sich trotzdem angegriffen.'],
 ['Meine Uhr braucht für einen vollen Umlauf des Minutenzeigers genau eine Stunde. Wie lange dauert ein halber Umlauf?',['15 Minuten','20 Minuten','30 Minuten','Bis der Akku leer ist'],2,'Wer beim Uhrentest auf den Akku tippt, lebt eindeutig in der Zukunft.'],
 ['Du hast drei Gummibärchen und nimmst zwei davon in die Hand. Wie viele sind in deiner Hand?',['Eins','Zwei','Drei','Schon aufgegessen'],1,'In deiner Hand sind zwei. Im Mund wurde nicht nachgezählt.'],
 ['Welche Zahl ergibt dieselbe Zahl, wenn du sie mit sich selbst addierst?',['0','1','2','42'],0,'Null hat rein rechnerisch heute am wenigsten beigetragen.'],
].map(([text,options,correct,punchline])=>({type:'weird',category:'Um die Ecke',text,options,correct,punchline}));
const crowd=[
 ['Welches Tier wäre der schlimmste Mitbewohner?',['Ziege','Papagei','Waschbär','Lama']],
 ['Was ist die nutzloseste Superkraft?',['Toast telepathisch wenden','Bei Regen leuchten','Mit Steinen diskutieren','Falsches WLAN erschnüffeln']],
 ['Wer sollte auf keinen Fall durch eine Hochzeit moderieren?',['Der Staubsaugerroboter','Der Ex','Ein Papagei','Das Navi']],
 ['Welche Ausrede fürs Zuspätkommen klingt am dreistesten?',['Die Ampel hatte Bindungsangst','Mein Wecker war im Homeoffice','Ich war moralisch pünktlich','Der Bus fuhr in die falsche Realität']],
 ['Was würdet ihr am wenigsten gern als Klingelton im vollen Zug hören?',['Operngesang','Babygeschrei','Meine Sprachnachricht an Mama','Eine Sirene']],
 ['Was gewinnt bei den Weltmeisterschaften der kleinen Katastrophen?',['Socken im Regen','USB-Stecker zum dritten Mal falsch','Einzelner Einkaufswagen mit kaputtem Rad','Autokorrektur im Familienchat']],
].map(([text,options])=>({type:'crowd',category:'Was tippt die Runde?',text,options}));
function take(pool,count,avoid){
 const chosen=[], work=pool.filter(q=>!avoid.has(q.text));
 while(chosen.length<count&&work.length)chosen.push(work.splice(randomInt(work.length),1)[0]);
 const backup=pool.filter(q=>!chosen.includes(q));
 while(chosen.length<count&&backup.length)chosen.push(backup.splice(randomInt(backup.length),1)[0]);
 return chosen;
}
const opener=[
 'Guten Abend. Bitte prüft, ob euer Halbwissen korrekt angeschnallt ist.',
 'Willkommen! Die Fragen sind vorbereitet. Bei den Antworten bin ich gespannt.',
 'Acht Runden. Ruhm ist möglich, Ausreden sind erlaubt.',
 'Hier darf geraten werden. Hauptsache, es sieht nach Bildung aus.',
];
const allRight=['Alle richtig. Gut, dann streiche ich «Schwarmverwirrung» aus dem Protokoll.','Das war verdächtig souverän.','Ich hatte einen frechen Kommentar vorbereitet. Ihr habt ihn ruiniert.'];
const noneRight=['Niemand richtig. Das war keine Antwort, das war eine gemeinsame Stilentscheidung.','Das war geschlossen daneben. Teamgeist: ausgezeichnet.','Wir tragen das unter «spannender Ansatz» ein.'];
const split=['Halbwissen ist wie WLAN: An manchen Plätzen kommt es besser an.','Einige wussten es. Die anderen haben dafür sehr überzeugend gedrückt.','Das Feld ist geteilt. Ich würde eine Stichwahl vorschlagen, aber die richtige Antwort steht schon fest.'];
function pick(classics, estimates, solo, previous=[]){
 const avoid=new Set(previous.map(q=>q.text));
 const [a,b,c,d]=take(classics,4,avoid), [e,f]=take(estimates,2,avoid);
 const [w,x]=take(weird,2,avoid);
 const [vote]=take(crowd,1,avoid);
 return [a,e,w,b,solo?x:vote,f,c,{...d,finale:true}].map((q,i)=>({...q,showBeat:i===0?opener[randomInt(opener.length)]:q.finale?'Finale! Für die richtige Antwort gibt es doppelte Punkte.':q.type==='crowd'?'Nicht schlau sein. An die anderen denken: Was wählen die wohl?':q.type==='weird'?'Achtung, Denkfalle. Ein bisschen Misstrauen ist jetzt gesund.':q.type==='estimate'?'Eine gute Schätzung klingt selbstbewusst. Eine schlechte meistens auch.':'',voice:randomInt(3)}));
}
function commentary(q,answers,counts,leaders){
 if(q.type==='crowd')return !answers.length?'Ein klares Votum für Enthaltung.':leaders.length>1?'Unentschieden! Alle meistgewählten Antworten zählen.':'Die Runde hat entschieden. Ob die Menschheit bereit dafür ist, klären wir später.';
 if(q.type==='estimate')return !answers.length?'Nicht einmal das Bauchgefühl wollte sich festlegen.':answers.some(n=>n===q.value)?'Volltreffer! Da hat jemand entweder gewusst oder sehr professionell geraten.':'Knapp daneben ist auch eine Richtung. Die Abstände stehen unten.';
 if(q.punchline)return q.punchline;
 if(!answers.length)return 'Stille im Studio. Die richtige Antwort wäre trotzdem gern vorgestellt worden.';
 const hits=counts[q.correct];
 return (hits===answers.length?allRight:hits===0?noneRight:split)[q.voice];
}
module.exports={pick,commentary};
