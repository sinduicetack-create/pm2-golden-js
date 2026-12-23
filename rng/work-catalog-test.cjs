'use strict'
const a=require('node:assert/strict'),C=require('./work-catalog.cjs'),J=require('./journey.cjs')
a.deepEqual(Array.from({length:9},(_,i)=>C.jobMenu(i+10).length),[6,8,10,11,13,14,15,15,15])
a.deepEqual([0,9,10,29,30,59,60,89,90].map(n=>C.jobRate('farm',n)),[10,10,12,12,14,14,17,17,20])
a.deepEqual([0,10,30,60,90].map(n=>C.jobRate('nursery',n)),[4,5,5,6,8])
a.deepEqual([0,10,30,60,90].map(n=>C.jobRate('housework',n)),[0,0,0,0,0])
for(const job of C.workCatalog.filter(x=>x.paid)){
 const subtotal=C.jobRate(job.key,9)*7
 const rate=C.closePaidPeriod(job.key,{experience:9,work:7,wins:7,subtotal})
 a.deepEqual([rate.wage,rate.experience],[subtotal+Math.floor(subtotal/2),10])
 a.equal(C.closePaidPeriod(job.key,{experience:9,work:7,wins:0,subtotal:0}).experience,9)
 a.equal(C.closePaidPeriod(job.key,{experience:9,work:7,wins:1,subtotal:C.jobRate(job.key,9)}).bonus,0)
}
let s=J.act(J.create('Check'),'work-enable')
a.throws(()=>J.act(s,'job39'),/年齡/)
s=J.act(s,'housework')
a.equal(s.log.at(-1).delta,0)
a.equal(s.log.at(-1).work>0,true)
a.deepEqual(J.load(J.save(s)),s)
console.log('Work menu by age, independent wages and earned grades, unpaid home management; save replay')
