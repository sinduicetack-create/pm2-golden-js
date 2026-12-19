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
