'use strict'
const assert=require('node:assert/strict'),J=require('./journey.cjs')
const variants=require('./activity-variants-oracle.json')
for(const [id,count] of Object.entries({nursery:5,farm:5,church:5,poetry:3})){
 assert.equal(variants[id].length,count)
 assert.equal(new Set(variants[id].map(x=>JSON.stringify(x.frames))).size,count)
}
const s=J.create('Test')
function test(state,variant){
 const output=[]
 const result=J.act(state,'poetry',output)
 assert.deepEqual(output,[{kind:'poetry',variant,unverified:variant===undefined}])
 assert.equal(J.save(result),J.save(J.act(state,'poetry')))
 return result
}
test(s,0)
const f=J.act(J.act(s,'farm'),'farm')
const t=test(f,1)
assert.equal(J.save(J.load(J.save(t))),J.save(t))
test({...f,preparedBodyBurden:29,flag10:true,flag90:true},2)
test({...f,preparedBodyBurden:30,flag10:true,flag90:true},1)
test({...f,preparedBodyBurden:29,flag10:true,flag90:false},undefined)
console.log('Poetry appearance follows verified outcomes without changing replay state')

for(const [job,expected] of Object.entries({nursery:{0:0,1:2,3:4},farm:{0:2,3:0,5:4},church:{0:0,2:1,5:2}})){
 let state=J.create('Test')
 for(let i=0;i<=Math.max(...Object.keys(expected).map(Number));i++){
  const output=[]
  const updated=J.act(state,job,output)
  if(Object.hasOwn(expected,i))assert.deepEqual(output,[{kind:job,variant:expected[i]}])
  assert.equal(J.save(updated),J.save(J.act(state,job)))
  assert.equal(J.save(updated),J.save(J.load(J.save(updated))))
  state=updated
 }
}

const {jobClipStep}=require('./job-presentation.cjs')
for(const [job,days] of Object.entries(require('./job-animation-sequences.json'))){
 let timers=[0,0,0,0]
 for(const [passed,burden,values,variant,expectedDraws,expectedTimers] of days){
  const draws=[]
  const result=jobClipStep(job,timers,passed,burden>=10,(lo,hi)=>{
   assert.equal(lo,1);return values[draws.push(hi)-1]
  })
  assert.deepEqual(draws,expectedDraws)
  assert.deepEqual(result,{variant,timers:expectedTimers})
  timers=result.timers
 }
}
const daily=[]
daily.allDays=true
const dailyState=J.act(s,'nursery',daily)
assert.equal(daily.length,dailyState.work)
assert.equal(new Set(daily.map(x=>x.date.day)).size,daily.length)
assert.equal(J.save(dailyState),J.save(J.act(s,'nursery')))
