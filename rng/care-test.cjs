'use strict'
const a=require('node:assert/strict'),C=require('./care.cjs'),J=require('./journey.cjs')
const s={gold:161,stress:120,stamina:30,moral:40,faith:20,discountWord:250}
a.deepEqual(C.hospitalQuote(s),{sick:true,listPrice:180,cost:162,discount:10,relief:91})
a.equal(C.hospitalTreatment(s).receipt.kind,'insufficient')
const paid=C.hospitalTreatment({...s,gold:162})
a.deepEqual([paid.state.gold,paid.state.stress,paid.receipt.kind],[0,29,'treated'])
a.equal(C.hospitalTreatment({...s,stress:39}).receipt.kind,'healthy')
function run(kind,s,d){
 const copy={...s}
 const r=C.careStart(copy,kind,d)
 for(let i=0;i<d;i++)C.careDay(copy,r)
 return [copy,r]
}
const [stay,r]=run('care-sanatorium',{gold:45,stress:60},4)
a.deepEqual([stay.gold,stay.stress,r.daysTreated,r.spent],[5,38,2,40])
const [home,h]=run('care-family',{gold:29,stress:60},3)
a.deepEqual([home.gold,home.stress,home.butler,h.fallback,h.spent],[29,54,3,true,0])
a.deepEqual(C.chronicIllness(1,99),{months:0,terminal:false})
a.deepEqual(C.chronicIllness(1,100),{months:2,terminal:true})
a.deepEqual(C.chronicIllness(1,100,true),{months:1,terminal:false})
a.deepEqual(C.restOptions(s),['care-family','care-steward','care-sanatorium'])
a.equal(C.scheduleCareWarning(s,['farm','farm']),2)
a.equal(C.scheduleCareWarning(s,['farm','care-family']),0)
let start=J.create('Check')
a.throws(()=>J.act(start,'care-enable'))
start=J.act(J.act(start,'health-enable'),'care-enable')
a.throws(()=>J.act(start,'care-steward'),/健康狀況/)
a.deepEqual(J.load(J.save(start)),start)
console.log('Hospital exact affordability, rest fallback, illness limits and persistence')
