'use strict'
const assert=require('node:assert/strict')
const {career63,careerInput}=require('./career-ending.cjs')
const j=require('./journey.cjs')
// An isolated original-window capture (controlled age and date) emitted
// ratings 19/28/41/69, branch 7 and occupation code 63.
const reference={ratings:[19,28,41,69],skills:[15,4,0,15,8,5,20,10,11,19,22,28],sin:0,moral:41,art:10,marriagePrimary:0}
assert.deepEqual(career63(reference),{code:63})
assert.deepEqual(career63({...reference,ratings:[20,28,41,69]}),{code:null})
assert.deepEqual(career63({...reference,moral:0,sin:100}),{code:null})
assert.deepEqual(career63({...reference,art:80,skills:[15,4,0,15,8,5,20,80,11,19,22,28]}),{code:null})
let s=j.create('晴')
assert.throws(()=>j.act(s,'adulthood'),/十八歲/)
for(let i=0;i<97;i++){
 if(s.phase==='announcement')s=j.act(j.act(s,'continue'),'skip')
 s=j.act(s,'month:farm,free,free')
 if(i===95)assert.throws(()=>j.act(s,'adulthood'),/十八歲/)
}
assert.deepEqual(s.date,{year:1218,month:1,day:31})
assert.deepEqual(careerInput(s).ratings,[17,28,41,69])
const result=j.act(s,'adulthood')
assert.deepEqual(result.ending,{code:63})
assert.equal(result.gold,s.gold)
assert.equal(result.seed,s.seed)
assert.deepEqual(j.load(j.save(result)),result)
assert.throws(()=>j.act(result,'free'),/成年結算/)
