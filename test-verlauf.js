'use strict';
const assert=require('node:assert/strict');
const verlauf=require('./verlauf'), mix=require('./spielmix');
const fs=require('node:fs');
const classics=[...require('./fragen.json'),...require('./fragenpool.json')];

// Fresh questions come first, played ones only when nothing fresh is left.
const pool=[{text:'A'},{text:'B'},{text:'C'}];
verlauf.mark([{text:'A'}]);
for(let i=0;i<20;i++)assert.notEqual(verlauf.take(pool,1)[0].text,'A');
assert.deepEqual(verlauf.take(pool,2,verlauf.avoidSet([verlauf.key('B')])).map(q=>q.text),['C','A']);
assert.equal(verlauf.take(pool,3).length,3);

// Ten show games in a row: no special-round question repeats while unused ones remain.
const seen={estimate:[],weird:[],crowd:[],classic:[],bluff:[],mini:[]};
for(let g=0;g<10;g++){
 const qs=mix.pickShow(classics,false,new Set());verlauf.mark(qs);
 for(const q of qs)seen[q.type||'classic'].push(q.text);
}
const dupes=list=>list.length-new Set(list).size;
assert.equal(dupes(seen.classic),0);
assert.equal(dupes(seen.estimate),0,'40 estimates cover 10 games with 2 each');
assert.equal(dupes(seen.weird),0,'20 trick questions cover 10 games with 2 each');
assert.equal(dupes(seen.crowd),0,'20 crowd questions cover 10 games with 1 each');
assert.equal(dupes(seen.bluff),0,'24 bluff questions cover 10 games with 1 each');
assert.equal(new Set(seen.mini.slice(0,5)).size,5,'five games show all five mini games');

// Device history: hashes match the browser and keep those questions back.
assert.match(verlauf.key('Wie viele Herzen hat ein Oktopus?'),/^[0-9a-z]{1,8}$/);
assert.equal(verlauf.fromDevice(['abc','!!',5,'x'.repeat(20)]).size,1);
const html=fs.readFileSync(__dirname+'/quiz.html','utf8');
assert.match(html,/questionHash/);assert.match(html,/played:playedQuestions\(\)/);
console.log('Fragen-Gedächtnis: neue Fragen zuerst, zehn Spiele ohne Wiederholung, Geräte-Verlauf geprüft.');
