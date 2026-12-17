'use strict';
const {randomInt}=require('node:crypto');

// Random events on some knowledge questions in the show.
// wirbel, nebel and kopfstand only change how the question looks on screen;
// doppelt changes scoring: right answers 200 instead of 100, wrong ones lose 50.

const events={
 wirbel:{icon:'🌪️',title:'Wirbelsturm',text:'Die Antworten wechseln alle drei Sekunden die Plätze.'},
 nebel:{icon:'🌫️',title:'Nebel',text:'Die Antworten sind erst verschwommen und werden langsam klar.'},
 kopfstand:{icon:'🙃',title:'Kopfstand',text:'Die Frage steht auf dem Kopf. Handy drehen erlaubt.'},
 doppelt:{icon:'💸',title:'Doppelt oder nichts',text:'Richtig gibt 200 Punkte, falsch kostet 50.'},
};
const ids=Object.keys(events);

// Question 4 always gets an event, question 7 sometimes. Never the same twice.
function assign(questions){
 const pool=ids.slice();
 const take=()=>pool.splice(randomInt(pool.length),1)[0];
 return questions.map((q,i)=>{
  if((q.type||'classic')!=='classic'||q.finale)return q;
  if(i===3||(i===6&&randomInt(2)===0))return {...q,event:take()};
  return q;
 });
}

const snapshot=q=>q?.event&&events[q.event]?{id:q.event,...events[q.event]}:undefined;

// Points for one answer to a "doppelt" question.
function score(q,right,points){
 if(q?.event!=='doppelt')return right?points:0;
 return right?points*2:-50;
}

module.exports={events,assign,snapshot,score};
