'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ladder=require('./ladder');
const dir=path.join(__dirname,'fragenpakete');
const pool=[...require('./fragen.json'),...require('./fragenpool.json'),...fs.readdirSync(dir).filter(f=>f.endsWith('.json')).flatMap(f=>require(path.join(dir,f)))];
const normal=q=>q.text.trim().replace(/\s+/g,' ').toLowerCase();
const easy=pool.find(q=>q.text==='Wie viele Ringe hat das olympische Symbol?');
const hard=pool.find(q=>q.text==='Was bedeutet die Angabe «Zodiakallicht» in der Astronomie?');
assert(easy&&hard,'difficulty anchors are real questions in the production pool');
assert(ladder.difficulty(easy)<ladder.difficulty(hard));
let previous=[];
for(let game=0;game<15;game++){
 const round=ladder.pick(pool,previous),seen=new Set(previous.map(normal)),difficulty=round.map(ladder.difficulty);
 assert.equal(round.length,8);
 assert.equal(new Set(round.map(normal)).size,8);
 assert.equal(new Set(round.map(q=>q.category)).size,8);
 assert(round.every(q=>!seen.has(normal(q))));
 assert.deepEqual(difficulty,difficulty.slice().sort((a,b)=>a-b));
 assert(difficulty[0]<difficulty[7], 'opening and finale differ in estimated difficulty');
 previous=round;
}
const eight=pool.slice(0,8);
assert.equal(ladder.pick(eight,eight).length,8); // With a tiny valid pool, only unavoidable repeats are permitted.

function room(){
 const questions=ladder.pick(pool);
 return {ladder:ladder.setup(),solo:true,phase:'lobby',i:-1,questions,answers:new Map(),players:new Map([['solo',{id:'solo',score:0}]])};
}
function finish(r,i,valid=true){
 r.i=i;r.phase='result';r.answers.clear();
 const q=r.questions[i];
 r.answers.set('solo',valid?q.correct:(q.correct+1)%4);
 ladder.close(r,q);
}
const r=room();
assert.equal(ladder.cashOut(r),false);
finish(r,2);
assert.equal(ladder.snapshot(r).bank,300);
assert.equal(ladder.cashOut(r),false);
r.phase='question';r.i=4;
assert.equal(ladder.cashOut(r),false);
finish(r,4);
r.solo=false;assert.equal(ladder.cashOut(r),false);r.solo=true;
r.retry={round:4};assert.equal(ladder.cashOut(r),false);delete r.retry;
assert.equal(ladder.snapshot(r).canCashOut,true);
assert.equal(ladder.cashOut(r),true);
assert.equal(r.phase,'result','caller transitions to end');
assert.equal(r.players.get('solo').score,1000);
assert.equal(r.ladder.bank,1000);
assert.equal(ladder.snapshot(r).cashedOut,true);
assert.equal(ladder.snapshot(r).won,false);
assert.equal(ladder.snapshot(r).canCashOut,false);
assert.equal(ladder.cashOut(r),false);
r.phase='end';assert.equal(ladder.cashOut(r),false);

const failed=room();finish(failed,2);finish(failed,4,false);
assert.equal(failed.players.get('solo').score,300);
assert.equal(ladder.cashOut(failed),false);
const later=room();finish(later,4);finish(later,5);
assert.equal(later.players.get('solo').score,1800);
assert.equal(ladder.cashOut(later),false);
const full=room();finish(full,7);
assert.equal(ladder.snapshot(full).won,true);
assert.equal(ladder.cashOut(full),false);
assert.equal(ladder.snapshot({}),undefined);
console.log('Punkte-Leiter: allmähliche Schwierigkeit, Kategorienvielfalt, keine Wiederholungen zur Vorpartie und Ausstieg nur nach Frage 5.');
