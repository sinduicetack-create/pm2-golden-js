'use strict'
const a=require('node:assert/strict'),J=require('./journey.cjs'),M=require('./butler-ending.cjs')
const {candidate2Route}=require('../webtest/marriage-candidate2-route.cjs')
const {candidate4Route}=require('../webtest/marriage-candidate4-route.cjs')
for(const [primary,route] of [[2,candidate2Route],[4,candidate4Route]]){
 const {state}=route()
 a.equal(J.marriageOutcome(state).primary,primary)
 a.deepEqual(J.load(J.save(state)),state)
}
const state={officerRelation:90,familyRelation:100,butler:100,intelligence:255,temperament:255,
 charm:300,moral:100,faith:100,sin:99,sense:250,demonBargains:1,dragonBetrothed:true}
a.deepEqual(M.marriageCandidates(state),{primary:1,alternative:2,flags:[true,true,true,false,true]})
a.deepEqual(M.marriageCandidates({...state,sin:200}),{primary:3,alternative:4,flags:[false,false,true,true,true]})
a.deepEqual(M.marriageCandidates({...state,officerRelation:0,familyRelation:0,butler:0,sin:200}),{primary:4,alternative:5,flags:[false,false,false,true,true]})
// A replayable camp makes the scene once per expedition; refusal has no gain.
let trip=J.create('QA',false,'O')
for(const action of ['marriage-routes-enable','expedition-west','west-banquet:4:77:61:leave'])trip=J.act(trip,action)
a.equal(trip.demonBanquetVisits,1)
a.equal(trip.demonBargains,undefined)
a.throws(()=>J.act(trip,'west-banquet:5:77:61:4'))
a.deepEqual(J.load(J.save(trip)),trip)
console.log('Marriage campaigns: earned routes and replay, overlapping eligibility, no repeated camp.')
