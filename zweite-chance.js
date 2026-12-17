'use strict';
const SECONDS=5, POINTS=50;
const current=r=>r.retry?.round===r.i?r.retry:undefined;

// Called instead of closing a normal question. The caller controls when
// the first voting period ends; a retry never reveals or scores anything.
function maybeStart(r,now=Date.now()){
 if(!r.show||r.phase!=='question'||current(r)||!r.answers.size)return false;
 const q=r.questions[r.i],type=q?.type||'classic';
 if(!q||q.finale||q.event==='doppelt'||(type!=='classic'&&type!=='weird')||!Number.isInteger(q.correct))return false;
 for(const option of r.answers.values())if(option===q.correct)return false;
 r.retry={initial:r.answers,round:r.i};
 r.answers=new Map();
 r.startsAt=now;
 r.deadline=now+SECONDS*1000;
 return true;
}

function isRepeat(r,p,option){
 const retry=current(r);
 return Boolean(r.phase==='question'&&p&&retry?.initial.has(p.id)&&retry.initial.get(p.id)===option);
}

function snapshot(r,p){
 const retry=current(r);
 if(!retry)return undefined;
 return {active:r.phase==='question',...(p&&retry.initial.has(p.id)?{previous:retry.initial.get(p.id)}:{}),points:POINTS};
}

// Still applicable in the result phase, but not in a subsequent round.
const points=r=>current(r)?POINTS:null;
module.exports={maybeStart,isRepeat,snapshot,points};
