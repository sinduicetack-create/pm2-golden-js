'use strict'
const a=require('node:assert/strict'),C=require('./care.cjs'),J=require('./journey.cjs')
const s={gold:200,stress:3,familyRelation:1,butler:97,parentalAllowanceRebel:true}
C.surveillanceDay(s);a.deepEqual([s.stress,s.familyRelation],[1,0])
a.deepEqual(C.surveillanceClose(s,{illness:0,trouble:0},()=>a.fail()),{encountered:true})
a.deepEqual([s.butler,s.gold,s.parentalAllowanceRebel],[100,200,undefined])
const low={...s,gold:199}
a.equal(C.surveillanceClose(low,{illness:0,trouble:100},()=>a.fail()).encountered,false)
for(const [injured,trouble,expected] of [[0,0,false],[1,10,false],[0,10,true]]){
 const st={...s,stamina:injured?-20:10,stress:trouble,faith:0,moral:0,workConditionsRules:true}
 a.equal(C.restOptions(st).includes('surveillance'),expected)
}
a.throws(()=>J.act(J.create('No'), 'surveillance'))
