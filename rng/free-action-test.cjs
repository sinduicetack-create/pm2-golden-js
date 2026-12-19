'use strict'
const assert=require('node:assert/strict')
const {freeActionDay}=require('./activities.cjs')
const j=require('./journey.cjs')
const {rows}=require('./free-action-oracle.json')
for(const [stress,word,expectedStress,expectedWord] of rows)
 assert.deepEqual(freeActionDay(stress,word),{stress:expectedStress,word8a65:expectedWord})

let s=j.create('Joy',false,'A')
for(let i=0;i<11;i++){
 if(s.phase==='announcement')s=j.act(j.act(s,'continue'),'skip')
 s=j.act(s,'month:farm,free,free')
}
assert.deepEqual(s.date,{year:1210,month:11,day:30})
// Browser engine regression, not an original full-game run.
const periods=[
 ['farm',1210,12,10,10,1502,29,71,20,13,11,0,3256784416],
 ['free',1210,12,20,10,1502,0,71,20,13,11,0,3256784416],
 ['church',1210,12,31,10,1515,11,83,38,13,11,1,4286711935],
 ['science',1211,1,10,11,1275,18,83,38,13,11,1,3841859241],
 ['free',1211,1,20,11,1275,0,83,38,13,11,1,3841859241],
 ['nursery',1211,1,31,11,1329,29,86,38,22,11,1,2262889693],
]
for(const [action,...want] of periods){
 s=j.act(s,action)
 const {date,age,gold,stress,moral,faith,sense,farmExp,churchExp,seed}=s
 assert.deepEqual([date.year,date.month,date.day,age,gold,stress,moral,faith,sense,farmExp,churchExp??0,seed],want)
 const loaded=j.load(j.save(s))
 assert.deepEqual(loaded,s)
 assert.equal(Object.hasOwn(loaded,'word8a65'),false)
 s=loaded
}
