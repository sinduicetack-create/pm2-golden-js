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

{
const test=require('node:assert/strict')
const J=require('./journey.cjs')
let s=['work-enable','health-enable','care-enable'].reduce(J.act,J.create('Joy',false,'A'))
for(let i=1;i<=97;i++){
 if(s.phase==='announcement')s=['continue','skip'].reduce(J.act,s)
 const sick=J.healthStatus(s).sick
 const k=sick?'care-steward':s.sense<250?'nursery':s.age>=15&&s.charm<200?'job44':s.sin>0?'church':'free'
 const month=[k,k,k]
 if(k==='job44')month[1]=month[2]='free'
 s=J.act(s,'month:'+month.join(','))
}
const end=J.act(s,'adulthood')
test.deepEqual([s.butler,s.charm,s.sense,s.temperament,s.planet,s.gold],[100,202,271,15,6,970])
test.deepEqual(J.butlerOutcome(J.load(J.save(end))),{primary:3,marriageScore:0})
for(const patch of [{butler:99},{charm:199},{sense:249},{temperament:200},{planet:1}])test.equal(J.butlerOutcome({...end,...patch}),null)
}
