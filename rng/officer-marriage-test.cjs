'use strict'
const a=require('node:assert/strict'),J=require('./journey.cjs')
const {officerPlan}=require('../webtest/officer-route.cjs')
const {officerMarriageEligible,marriageCandidateOrder}=require('./butler-ending.cjs')
const minimum={relationship:90,charm:200,temperament:250,moral:30,sin:99}
a.ok(officerMarriageEligible(minimum))
for(const k of Object.keys(minimum))a.ok(!officerMarriageEligible({...minimum,[k]:minimum[k]+(k==='sin'?1:-1)}),k)
a.equal(officerMarriageEligible({...minimum,relationship:65535}),false)
a.deepEqual(marriageCandidateOrder([true,true,true,false,false]),{primary:1,alternative:2})
let s=J.create('Test'),years=[]
const act=k=>s=J.act(s,k)
for(const k of ['work-enable','health-enable','care-enable'])act(k)
for(let m=1;m<=97;m++){
 if(s.phase==='announcement'){act('continue');act('skip')}
 act('month:'+officerPlan(s).join(','))
 if(s.date.month===1&&s.date.year<=1217){
  years.push(s.date.year)
  for(const k of ['castle','castle-officer','officer-accept','back'])act(k)
 }
 if(m%12===0)a.deepEqual(J.load(J.save(s)),s)
}
a.deepEqual(years,[1210,1211,1212,1213,1214,1215,1216,1217])
a.deepEqual([s.officerVisits,s.officerRelation,s.charm,s.temperament,s.moral,s.sin,s.gold],[8,96,208,258,148,98,569])
a.equal(J.marriageOutcome(s),null)
act('adulthood')
const expected={primary:1,alternative:0,marriageScore:200,style:1,narrative:0xc71,name:'青年武官（王子）',alternativeName:''}
a.deepEqual(J.marriageOutcome(s),expected)
a.deepEqual(J.marriageOutcome(J.load(J.save(s))),expected)
