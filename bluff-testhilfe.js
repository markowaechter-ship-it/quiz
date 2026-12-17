'use strict';
// Test helper: plays a bluff round so the scores stay predictable.
// Everyone "bluffs" with the real answer (dropped as honest), then votes for it.
const {bank}=require('./bluff');
const truth=text=>bank.find(q=>q.text===text).answer;
async function playBluff(api,players,s){
 for(const p of players)await api('answer',{...p,i:s.i,answer:truth(s.question.text)});
 let last;for(const p of players)last=await api('answer',{...p,i:s.i,answer:0});
 return last;
}
module.exports={playBluff,truth};
