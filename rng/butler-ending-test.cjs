'use strict';
const assert=require('node:assert/strict');
const {consolationButlerRelationship,butlerMarriageEligible,marriageCandidateOrder}=require('./butler-ending.cjs');
const {rows,precedence}=require('./butler-ending-oracle.json');
for(const [wins,relation,charm,sense,branch,after,flag,primary,alt] of rows){
 assert.equal(consolationButlerRelationship(wins,relation),after);
 const got=butlerMarriageEligible({relationship:after,charm,sense});
 assert.equal(+got,flag);
 assert.deepEqual(marriageCandidateOrder([false,false,got,false,false]),{primary,alternative:alt});
}
for (const [mask,primary,alternative] of precedence){
 const flags=Array.from({length:5},(_,i)=>!!(mask&(1<<i)));
 assert.deepEqual(marriageCandidateOrder(flags),{primary,alternative});
}
console.log(`PASS: ${rows.length} original outcome-to-butler-eligibility pairs and ${precedence.length} ends-priority combinations`);
