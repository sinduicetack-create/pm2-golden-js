'use strict'
const a=require('node:assert/strict'),H=require('./health.cjs'),F=require('./father-talk.cjs'),J=require('./journey.cjs')
for(const [stress,stamina,moral,faith,sick,bad,severeSick,severeBad,type] of [
 [9,0,0,0,false,false,false,false,1],[10,0,0,0,true,true,false,false,2],
 [90,0,90,0,true,false,true,false,3],[89,90,0,0,false,true,false,false,2],
 [90,90,0,0,false,true,false,true,2],[100,0,100,91,true,false,true,false,3],
 [19,40,0,10,false,false,false,false,1],[0,99,99,99,false,false,false,false,4]
]){
 const h=H.healthStatus({stress,stamina,moral,faith})
 a.deepEqual([h.sick,h.bad,h.severeSick,h.severeBad,h.type],[sick,bad,severeSick,severeBad,type])
}
const q=(type,severeSick=false,severeBad=false)=>({type,severeSick,severeBad})
for(const [x,y,want] of [[q(1),q(2,false,true),5],[q(2),q(2,true,true),1],
 [q(3,true),q(3,true),0],[q(3,true),q(4),3],[q(2,false,true),q(1),4],[q(1),q(2),2]])
 a.equal(H.healthNotice(x,y),want)
const base={date:{year:1210,month:1,day:2},age:10,gold:500,stress:62,familyRelation:40}
const sick={sick:true,bad:false,illness:30,trouble:0},bad={sick:false,bad:true,illness:0,trouble:90}
let t=F.abnormalTalk(base,'allowance',sick);a.deepEqual([t.gold,t.stress,t.fatherReply.code],[500,62,135])
t=F.abnormalTalk(base,'allowance',bad);a.deepEqual([t.gold,t.stress,t.fatherReply.code],[480,62,134])
t=F.abnormalTalk(base,'reprimand',sick);a.deepEqual([t.familyRelation,t.stress,t.fatherReply.code],[35,67,138])
t=F.abnormalTalk(base,'reprimand',bad);a.deepEqual([t.familyRelation,t.stress,t.fatherReply.code],[45,22,137])
t=F.abnormalTalk(t,'reprimand',bad);a.deepEqual([t.familyRelation,t.stress],[45,22])
t=F.abnormalTalk(base,'recent',{...sick,bad:true});a.deepEqual([t.familyRelation,F.voiceCue(t.fatherReply)],[45,2])
const original=J.create('Old')
a.deepEqual(J.load(J.save(original)),original)
a.equal(J.act(original,'father-talk').healthRules,undefined)
console.log('Mild/severe health branches, recovery priorities and parental reactions')
