'use strict';
const assert=require('node:assert/strict');
const x=require('./october-gnx-wincount-ab.json');
const {next,scale}=require('./core.cjs');
const {updateRivalDate}=require('./monthly-rival-ratings.cjs');
assert.deepEqual(x.allFileDiffsIncludingOriginalMetadata,[0xe20,0x1114]);
for(const [a,b] of x.cases){
 assert.deepEqual({...a.initial,'8B09':4},b.initial);
 assert.equal(a.winsAfter,0);assert.equal(b.winsAfter,4);
 assert.deepEqual(a.outputs,b.outputs);assert.deepEqual(a.draws,b.draws);
 assert.deepEqual(a.winsReadsWrites,[]);assert.deepEqual(b.winsReadsWrites,[]);
 const date={month:10,day:31};
 for(const r of [a,b]){
  let seed=r.seedBefore,n=0;
  const old=Object.fromEntries(Object.keys(r.outputs).map(k=>[k,r.initial[k]]));
  const got=updateRivalDate(date,r.initial,old,(lo,hi)=>{
   const [site,L,H,before]=r.draws[n++];assert.deepEqual([lo,hi,seed],[L,H,before]);
   return scale(seed=next(seed),lo,hi);
  });
  assert.equal(seed,r.seedAfter);assert.equal(n,19);assert.deepEqual(got,r.outputs);
 }
}
console.log(`PASS: ${x.cases.length} original GNX 0/4 win-count pairs: 31 output words, 19 identical RNG draws, no result reads`);
