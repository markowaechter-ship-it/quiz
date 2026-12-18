'use strict';
const {randomInt}=require('node:crypto');
const verlauf=require('./verlauf'), bluff=require('./bluff'), ereignisse=require('./ereignisse'), minispiel=require('./minispiel');
const weird=[
 ['Majas Vater hat vier Kinder: Nord, Ost, Süd und …?',['West','Maja','Kompass','GPS'],1,'West war so nah dran. Geografisch jedenfalls.'],
 ['Du überholst im Rennen die Person auf Platz zwei. Auf welchem Platz bist du jetzt?',['Eins','Zwei','Drei','Auf Bewährung'],1,'Platz eins fährt immer noch vor dir. Sogar mit einem Vorsprung an Selbstvertrauen.'],
 ['Wie viele Monate haben einen 28. Tag?',['Einen','Zwei','Elf','Zwölf'],3,'Der Februar war nur der lauteste Verdächtige.'],
 ['Fünf Kerzen brennen. Du pustest zwei aus. Wie viele brennen unmittelbar danach?',['Zwei','Drei','Fünf','Alle, wenn du schlecht pustest'],1,'Drei Kerzen halten die Stellung. Die anderen zwei machen Pause.'],
 ['Was wiegt mehr: ein Kilo Federn oder ein Kilo Kartoffeln?',['Federn','Kartoffeln','Beide wiegen gleich viel','Die Tüte, wenn sie reisst'],2,'Ein Kilo bleibt ein Kilo. Die Kartoffeln fühlen sich trotzdem angegriffen.'],
 ['Meine Uhr braucht für einen vollen Umlauf des Minutenzeigers genau eine Stunde. Wie lange dauert ein halber Umlauf?',['15 Minuten','20 Minuten','30 Minuten','Bis der Akku leer ist'],2,'Wer beim Uhrentest auf den Akku tippt, lebt eindeutig in der Zukunft.'],
 ['Du hast drei Gummibärchen und nimmst zwei davon in die Hand. Wie viele sind in deiner Hand?',['Eins','Zwei','Drei','Schon aufgegessen'],1,'In deiner Hand sind zwei. Im Mund wurde nicht nachgezählt.'],
 ['Welche Zahl ergibt dieselbe Zahl, wenn du sie mit sich selbst addierst?',['0','1','2','42'],0,'Null hat rein rechnerisch heute am wenigsten beigetragen.'],
 ['Wie viele Tiere jeder Art nahm Moses mit auf die Arche?',['Zwei','Sieben','Keine, das war Noah','Eins'],2,'Moses hatte an dem Tag frei. Die Arche gehört Noah.'],
 ['Ein Flugzeug stürzt genau auf der Grenze zwischen Deutschland und der Schweiz ab. Wo werden die Überlebenden begraben?',['In Deutschland','In der Schweiz','Gar nicht','Auf der Grenze'],2,'Überlebende begräbt man nicht. Man lädt sie auf einen Kaffee ein.'],
 ['Ein Bauer hat 17 Schafe. Alle bis auf neun laufen weg. Wie viele bleiben?',['8','9','17','0'],1,'Alle bis auf neun. Die neun sind geblieben und blöken stolz.'],
 ['Wie oft kannst du 10 von 100 abziehen?',['Zehnmal','Einmal','Neunmal','Unendlich oft'],1,'Danach ziehst du sie von 90 ab.'],
 ['Ein Elektrozug fährt nach Norden, der Wind weht nach Süden. In welche Richtung zieht der Rauch?',['Nach Norden','Nach Süden','Nach oben','Es gibt keinen Rauch'],3,'Elektrozüge rauchen nicht. Nicht mal nach Feierabend.'],
 ['Ein Hahn legt ein Ei genau auf den Dachfirst. Auf welche Seite rollt es?',['Links','Rechts','Hähne legen keine Eier','Es bleibt liegen'],2,'Der Hahn ist für Weckdienste zuständig, nicht für Eier.'],
 ['Wie viele Geburtstage hat ein durchschnittlicher Mensch?',['Einen','Etwa 80','365','Keinen'],0,'Geboren wird nur einmal. Gefeiert wird trotzdem jedes Jahr.'],
 ['Was gehört dir, wird aber von anderen viel öfter benutzt als von dir?',['Dein Handy','Dein Name','Dein Velo','Deine Zahnbürste'],1,'Hoffentlich war es nicht die Zahnbürste.'],
 ['Du überholst im Rennen die Person auf dem letzten Platz. Auf welchem Platz bist du jetzt?',['Vorletzter','Letzter','Das geht nicht','Erster'],2,'Hinter dem Letzten läuft niemand. Ausser in Rätseln.'],
 ['Welches Wort wird im Duden immer «falsch» geschrieben?',['Rhythmus','Falsch','Portemonnaie','Ziemlich'],1,'Es steht ja da: f-a-l-s-c-h.'],
 ['Du bekommst drei Tabletten und sollst alle 30 Minuten eine nehmen. Wie lange reichen sie?',['Eine Stunde','Anderthalb Stunden','Zwei Stunden','30 Minuten'],0,'Erste sofort, zweite nach 30, dritte nach 60 Minuten. Fertig.'],
 ['Was kommt einmal in jeder Minute vor, zweimal in jedem Moment, aber nie in tausend Jahren?',['Der Sekundenzeiger','Der Buchstabe M','Ein Herzschlag','Ein Blinzeln'],1,'Buchstaben zählen: Minute, Moment, tausend Jahre.'],
].map(([text,options,correct,punchline])=>({type:'weird',category:'Um die Ecke',text,options,correct,punchline}));
const crowd=[
 ['Welches Tier wäre der schlimmste Mitbewohner?',['Ziege','Papagei','Waschbär','Lama']],
 ['Was ist die nutzloseste Superkraft?',['Toast telepathisch wenden','Bei Regen leuchten','Mit Steinen diskutieren','Falsches WLAN erschnüffeln']],
 ['Wer sollte auf keinen Fall durch eine Hochzeit moderieren?',['Der Staubsaugerroboter','Der Ex','Ein Papagei','Das Navi']],
 ['Welche Ausrede fürs Zuspätkommen klingt am dreistesten?',['Die Ampel hatte Bindungsangst','Mein Wecker war im Homeoffice','Ich war moralisch pünktlich','Der Bus fuhr in die falsche Realität']],
 ['Was würdet ihr am wenigsten gern als Klingelton im vollen Zug hören?',['Operngesang','Babygeschrei','Meine Sprachnachricht an Mama','Eine Sirene']],
 ['Was gewinnt bei den Weltmeisterschaften der kleinen Katastrophen?',['Socken im Regen','USB-Stecker zum dritten Mal falsch','Einzelner Einkaufswagen mit kaputtem Rad','Autokorrektur im Familienchat']],
 ['Welches Essen ist auf einer Party am schnellsten weg?',['Pizza','Chips','Mini-Würstchen','Die Deko-Trauben']],
 ['Was ist die beste Ausrede, um nicht beim Umzug zu helfen?',['Der Rücken','Oma hat Geburtstag','Mein Goldfisch ist krank','Ich helfe gern (gelogen)']],
 ['Welches Haustier würde am ehesten heimlich online bestellen?',['Katze','Hund','Papagei','Hamster']],
 ['Was nervt im Zug am meisten?',['Lautes Telefonieren','Füsse auf dem Sitz','Dönergeruch','Kein WLAN']],
 ['Welches Gemüse wäre der beste Superheld?',['Brokkoli','Karotte','Aubergine','Rosenkohl']],
 ['Was würdet ihr in einer Woche ohne Handy am meisten vermissen?',['Musik','Chats','Karten-App','Wecker']],
 ['Wer gewinnt ein Wettrennen?',['Ein Huhn','Ein Pinguin','Ein Faultier auf Rollschuhen','Eine Schildkröte mit Turbo']],
 ['Welches Fondue-Missgeschick ist am schlimmsten?',['Brot fällt ins Caquelon','Der Käse brennt an','Der Rechaud geht aus','Jemand dippt doppelt']],
 ['Was ist die beste Tageszeit?',['Frühmorgens','Mittag','Feierabend','Mitternacht']],
 ['Welcher Gegenstand wäre der schlechteste Mitbewohner?',['Ein Toaster','Ein Rasenmäher','Ein Kühlschrank','Ein Wecker']],
 ['Welche Superkraft bringt im Alltag am meisten?',['Nie wieder Stau','Immer ein Parkplatz','Sofort einschlafen','Akku hält ewig']],
 ['Was würde ein Hund als Erstes kaufen, wenn er Geld hätte?',['Einen Wurstvorrat','Ein eigenes Sofa','Eine Tennisballfabrik','Eine Briefträger-Abwehr']],
 ['Welcher Wochentag ist am unbeliebtesten?',['Montag','Dienstag','Mittwoch','Sonntagabend']],
 ['Was ist das beste Pausenbrot?',['Käsebrot','Nutellabrot','Schinkenbrot','Gurke pur']],
].map(([text,options])=>({type:'crowd',category:'Was tippt die Runde?',text,options}));
const take=(pool,count,avoid)=>verlauf.take(pool,count,avoid);
const opener=[
 'Guten Abend. Bitte prüft, ob euer Halbwissen korrekt angeschnallt ist.',
 'Willkommen! Die Fragen sind vorbereitet. Bei den Antworten bin ich gespannt.',
 'Ruhm ist möglich, Ausreden sind erlaubt.',
 'Hier darf geraten werden. Hauptsache, es sieht nach Bildung aus.',
];
const allRight=['Alle richtig. Gut, dann streiche ich «Schwarmverwirrung» aus dem Protokoll.','Das war verdächtig souverän.','Ich hatte einen frechen Kommentar vorbereitet. Ihr habt ihn ruiniert.'];
const noneRight=['Niemand richtig. Das war keine Antwort, das war eine gemeinsame Stilentscheidung.','Das war geschlossen daneben. Teamgeist: ausgezeichnet.','Wir tragen das unter «spannender Ansatz» ein.'];
const split=['Halbwissen ist wie WLAN: An manchen Plätzen kommt es besser an.','Einige wussten es. Die anderen haben dafür sehr überzeugend gedrückt.','Das Feld ist geteilt. Ich würde eine Stichwahl vorschlagen, aber die richtige Antwort steht schon fest.'];
function pick(classics, estimates, solo, previous=[]){
 const avoid=previous instanceof Set?previous:verlauf.avoidSet(previous);
 const [a,b,c,d]=take(classics,4,avoid), [e,f]=take(estimates,2,avoid);
 const [w,x]=take(weird,2,avoid);
 const [vote]=take(crowd,1,avoid), [fib]=take(bluff.bank,1,avoid);
 const questions=ereignisse.assign([a,e,w,b,solo?x:vote,solo?f:fib,c,{...d,finale:true}]).map((q,i)=>({...q,showBeat:i===0?opener[randomInt(opener.length)]:q.event?ereignisse.events[q.event].icon+' '+ereignisse.events[q.event].title+'! '+ereignisse.events[q.event].text:q.finale?'Finale! Für die richtige Antwort gibt es doppelte Punkte.':q.type==='bluff'?'Bluff-Runde! Erfinde eine Antwort, auf die die anderen reinfallen.':q.type==='crowd'?'Nicht schlau sein. An die anderen denken: Was wählen die wohl?':q.type==='weird'?'Achtung, Denkfalle. Ein bisschen Misstrauen ist jetzt gesund.':q.type==='estimate'?'Eine gute Schätzung klingt selbstbewusst. Eine schlechte meistens auch.':'',voice:randomInt(3)}));
 return solo?questions:minispiel.insert(questions,list=>take(list,1,avoid)[0]);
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
