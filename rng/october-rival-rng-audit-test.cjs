'use strict'
const assert=require('node:assert/strict')
const a=require('./october-rival-rng-audit.json')
const {next,scale}=require('./core.cjs')
const {RIVAL_RULES,updateMonthlyRivalRatings,updateRivalDate}=require('./monthly-rival-ratings.cjs')
const annual=[
 ['0F8A','8AE5',50,120],['0F9D','8AE9',70,100],['0FBA','8AF5',5,10],
 ['0FCD','8AF7',40,100],['0FE0','8AF9',50,100],['0FF3','8AFB',70,100],
 ['1006','8B07',1,3],['101D','8B11',20,30],['1050','8B25',5,10]
]
const fixed={'8AEF':5,'8AF1':5,'8B0D':1,'8B15':1,'8B17':1,'8B19':1,'8B1B':1,'8B1D':1,'8B1F':1,'8B21':1,'8B23':1,'8B29':1}
for(const e of [...a.vectors,a.native]){
 let seed=e.seed
 const append=e.date[1]===10&&e.date[2]===31
 assert.equal(e.trace.length,10+(append?9:0))
 const pct=[], expected={}
 for(const [i,[site,lo,hi,after,draw,field,value]] of e.trace.entries()){
  seed=next(seed)
  assert.equal(seed,after)
  assert.equal(scale(seed,lo,hi),draw)
  if(i<10){
   const [dst,,a,b]=RIVAL_RULES[i]
   assert.deepEqual([field,lo,hi],[dst,a,b])
   pct.push(draw);expected[field]=value
  }else{
   assert.deepEqual([site,field,lo,hi],annual[i-10])
   assert.equal((e.annualBefore[field]+draw)&65535,value)
  }
 }
 assert.deepEqual(updateMonthlyRivalRatings(e.inputs,pct),expected)
 for(const [field,plus] of Object.entries(fixed))assert.equal(e.fixedAfter[field],(e.fixedBefore+(append?plus:0))&65535)
 let at=0;
 const before={...e.annualBefore,...Object.fromEntries(Object.keys(fixed).map(k=>[k,e.fixedBefore]))};
 const production=updateRivalDate({month:e.date[1],day:e.date[2]},e.inputs,before,(lo,hi)=>{
  const [,actualLo,actualHi,,value]=e.trace[at++];
  assert.deepEqual([lo,hi],[actualLo,actualHi]);
  return value;
 });
 assert.equal(at,e.trace.length);
 const checked={...before,...expected,...e.fixedAfter};
 if(append)for(const [, ,,, ,field,value] of e.trace.slice(10))checked[field]=value;
 assert.deepEqual(production,checked);

}
assert(a.native.seedBeforeDirectlyObserved)
console.log('PASS: '+(a.vectors.length+1)+' original vectors through existing JS monthly updater and RNG, incl. all 38 endpoints and archived Oct 31.')
