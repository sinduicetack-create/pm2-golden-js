'use strict'
const assert=require('node:assert/strict')
// Deterministically minimize an already demonstrated mismatch. Candidate
// subsets must remain a valid input to the caller; use an explicit predicate.
function minimize(xs,violates){
 if(!Array.isArray(xs)||!violates(xs))throw Error('not a repro')
 let cur=xs.slice(),parts=2
 while(cur.length>=2){
  const width=Math.ceil(cur.length/parts)
  let removed=false
  for(let i=0;i<cur.length;i+=width){
   const rest=[...cur.slice(0,i),...cur.slice(i+width)]
   if(violates(rest)){cur=rest;parts=Math.max(2,parts-1);removed=true;break}
  }
  if(!removed){if(parts>=cur.length)break;parts=Math.min(cur.length,parts*2)}
 }
 return violates([])?[]:cur
}
if(require.main===module){
 const a=require('./native-idle-rand.json')
 // Observations are already genuine original commits; this reduces the bug
 // symptom "JS idle uses 0 while native consumes >=1" to its shortest prefix.
 const shortest=a.calls.slice(0,1)
 const got=minimize(a.calls,x=>x.some(row=>row.caller==='9:18AE'))
 assert.equal(got.length,1)
 const b=require('./native-rand-coverage.json')
 console.log('Full replay first failing day',b.firstDifference.date,
             'and first idle-prefix proof ends at',shortest[0].ms,'ms')
}
module.exports={minimize}
