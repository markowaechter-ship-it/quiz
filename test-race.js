'use strict';
const assert=require('node:assert/strict');
global.window={};require('./arcade/race.js');
const {plan,progress}=window.PixelRace;
const list=o=>Object.entries(o).map(([name,score])=>({name,score,avatar:'x'})).sort((a,b)=>b.score-a.score);
const by=r=>Object.fromEntries(r.players.map(p=>[p.name,p]));

let r=plan({id:'a',before:list({Marko:300,Nina:200,Luca:100}),after:list({Marko:300,Nina:400,Luca:150}),slipped:[]}),p=by(r);
assert.equal(p.Nina.act,'rocket');assert.equal(r.players.filter(x=>x.act==='rocket').length,1);
assert.ok(['sleep','treadmill','snail','pigeon'].includes(p.Marko.act));assert.equal(p.Marko.passed,true);
assert.deepEqual([p.Nina.rankFrom,p.Nina.rankTo,r.leader,r.newLeader,r.last],[2,1,'Nina',true,'Luca']);
assert.ok(p.Nina.x0<p.Nina.x1&&p.Marko.x0===p.Marko.x1);

r=plan({id:'b',before:list({Marko:100,Nina:90}),after:list({Marko:99,Nina:85}),slipped:['Marko']});p=by(r);
assert.equal(p.Marko.act,'slip');assert.equal(p.Nina.act,'hook');assert.equal(r.last,null);

r=plan({id:'c',before:list({Marko:0,Nina:0}),after:list({Marko:0,Nina:0})});
assert.equal(r.frozen,true);assert.equal(r.leader,null);
for(const x of r.players)assert.ok(Number.isFinite(x.x0)&&Number.isFinite(x.x1));

// A tie at the top has no crown; somebody who joined late starts at zero.
r=plan({id:'d',before:list({Marko:100,Nina:0}),after:list({Marko:100,Nina:100,Spaet:50})});
assert.equal(r.leader,null);assert.equal(by(r).Spaet.from,0);
assert.deepEqual(r.players.map(x=>x.startRow).sort(),[0,1,2]);

// Every vehicle starts at 0 and arrives exactly at 1.
for(const act of ['rocket','chicken','toilet','pogo','dog','run','slip','hook']){
 assert.equal(progress(act,0),0,act);assert.ok(Math.abs(progress(act,9999)-1)<1e-9,act);
 for(let t=0;t<6000;t+=20)assert.ok(progress(act,t)>=0&&progress(act,t)<=1,act+t);
}
assert.ok(new Set(Array.from({length:40},(_,i)=>plan({id:'w'+i,before:[],after:list({A:1,B:2})}).world)).size===4);
console.log('Zwischenstand-Rennen: Rakete, Nieten, Banane, Krone, Gleichstand und Nachzügler geprüft.');
