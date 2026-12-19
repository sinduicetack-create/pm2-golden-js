'use strict'
const assert=require('node:assert/strict')
const {start,day,replay,advanceDate,closeMonth}=require('./web-nursery.cjs')
const {readFileSync}=require('fs')
const {join}=require('path')
const row=require('./fixtures/nursery-start-fields.json')
const startAB=()=>start({parent:'A',daughter:'B',parentAge:30,parentMonth:1,parentDay:4,birthMonth:1,birthDay:2,blood:'AB'})
const s0=startAB()
for(const k of ['age','gold','stamina','charm','art','moral','stress','sense','intelligence','temperament'])assert.equal(s0[k],row[k],k)
assert.deepEqual(s0.date,{year:row.year,month:row.month,day:row.day})
assert.equal(row.policy,3)
assert.equal(replay(s0,{type:'cancel'},[]).state,s0)
assert.equal(advanceDate(s0,{year:1211,month:1,day:1}).age,10)
assert.equal(advanceDate(s0,{year:1211,month:1,day:1}).birthdayNotice,false)
assert.equal(advanceDate(s0,{year:1211,month:1,day:2}).age,11)
assert.equal(advanceDate(s0,{year:1211,month:1,day:2}).birthdayNotice,true)
assert.equal(closeMonth({...s0,blood:'A',moral:998,faith:0,stress:1088}).moral,1001)
assert.equal(closeMonth({...s0,blood:'B',stress:1}).stress,0)
assert.equal(closeMonth({...s0,blood:'O'}).sense,13)
assert.equal(closeMonth(s0).sense,15)
assert.equal(closeMonth({...s0,blood:'AB',faith:0,stress:127}).flag90,false)
assert.equal(closeMonth({...s0,blood:'AB',faith:0,stress:128}).flag90,true)
let s=replay(s0,{type:'plan'},[]).state
assert.equal(s.gold,470)
let days=0, payouts=[],rolls=0,expected=13
while(s.plan){
 const prev=s, random=(lo,hi)=>lo
 const {state,outcome}=day(s,{type:'day'},random)
 assert.deepEqual(replay(prev,{type:'day'},outcome.draws).state,state)
 if(outcome.payout)payouts.push(outcome.payout)
 if(outcome.monthClosed){rolls++;expected+=2}
 if(outcome.result!=='休息')expected++
 assert.equal(state.sense,expected)
 days++;s=state
}
assert.equal(rolls,1)
assert.equal(days,29)
assert.equal(payouts.length,3)
assert.equal(s.date.day,31)
assert.throws(()=>closeMonth(s),/already closed/)
console.log('PASS: native boot fixture, original date/age ordering, all blood branches, 29-day reproducible nursery')
