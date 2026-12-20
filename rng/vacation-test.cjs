'use strict'
const a=require('node:assert/strict'),J=require('./journey.cjs'),V=require('./vacation.cjs')
a.deepEqual(Array.from({length:9},(_,i)=>V.vacationFee(10+i)),[100,110,120,130,140,150,160,170,170])
for(const [job,season,stress,sense,weight] of [
 ['vacation-mountain',3,12,16,30],
 ['vacation-coast',2,12,10,-30],
 ['vacation-coast',4,24,10,0],
 ['vacation-mountain',2,21,13,0]
]){
 const s={gold:100,age:10,stress:30,sense:10,familyRelation:99}
 const v=V.vacationStart(s,job,season,3000)
 for(let i=0;i<3;i++)V.vacationDay(s,v)
 V.vacationClose(s,v)
 a.deepEqual([s.gold,s.stress,s.sense,s.vacationWeightDelta??0,s.familyRelation,v.days,s.vacations],[0,stress,sense,weight,100,3,1])
}
let s=J.create('Trip')
a.throws(()=>J.act(s,'vacation-coast'))
for(const x of ['health-enable','care-enable','vacation-enable'])s=J.act(s,x)
const plan='month:vacation-mountain,vacation-coast,free'
s=J.act(J.act(s,plan),plan)
a.equal(s.gold,40)
s=J.act(s,plan)
a.equal(s.gold,10)
a.deepEqual(s.log.slice(-3,-1).map(x=>[x.vacation.paid,x.delta,x.vacation.days]),[[false,0,10],[false,0,10]])
a.deepEqual(J.load(J.save(s)),s)
