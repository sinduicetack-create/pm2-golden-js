'use strict'
const {create,act,save,load}=require('./journey.cjs')
const assert=require('node:assert/strict')
let s=create('晴')
for(let month=1;month<=96;month++){
 if(s.phase==='announcement')s=act(act(s,'continue'),'skip')
 s=act(s,'month:farm,free,free')
 assert.equal(s.months,month)
 assert(s.gold>=0)
 if(month%12===0)assert.deepEqual(load(save(s)),s)
}
assert.deepEqual([s.date.year,s.date.month,s.date.day,s.age,s.annual,s.gold,s.stamina,s.strength,s.moral,s.seed],
 [1217,12,31,17,8,14993,842,837,326,4069355774])
// Only the measured neighborhood of 86:01D1, not a general ending classifier.
for(const [def,group,job] of [[0,7,63],[1,7,63],[2,7,63],[3,3,38],[5,3,38],[10,3,38]]){
 const ratings=[17+def,28,41,69]
 const gap=Math.max(...ratings)-Math.min(...ratings)
 assert.equal(gap>=50?7:3,group)
 assert.equal(group===7?63:38,job)
}
