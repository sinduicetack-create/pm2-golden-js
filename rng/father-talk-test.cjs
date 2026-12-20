'use strict'
const a=require('node:assert/strict'),m=require('./father-talk.cjs'),J=require('./journey.cjs')
const base={date:{year:1210,month:1,day:2},age:14,gold:60,stress:22}
let t=m.recentTalk({...base,familyRelation:19},1)
a.deepEqual(t.fatherReply,{kind:'recent',text:0x45e,segment:18,gain:1})
a.equal(m.recentTalk(t,1).fatherReply.gain,0)
a.equal(m.recentTalk({...base,age:15},5).fatherReply.segment,19)
a.equal(m.recentTalk({...base,age:15,moral:200},5).fatherReply.text,0xa5b)
a.throws(()=>m.recentTalk(base,0),/roll/)
t=m.allowance(t);a.deepEqual([t.gold,t.stress,t.fatherTalkCount,t.fatherRecentCount,t.fatherAllowanceCount],[0,2,2,1,1])
a.throws(()=>m.allowance(t),/已經/)
a.throws(()=>m.allowance({...base,gold:59}),/不足/)
t=J.create('Check')
t=J.act(t,'father-talk');t=J.act(t,'father-recent')
a.deepEqual(J.load(J.save(t)),t)
t=J.act(J.act(t,'back'),'back')
a.equal(t.familyRelation,1)
t=J.act(t,'free');a.equal(t.familyRelation,0)
a.deepEqual(J.load(J.save(t)),t)
console.log('Parental recent topic, age cut, same-day allowance, rest and replay')

const skills=Array(12).fill(0)
for(const [input,expected] of [[29,37],[30,38],[60,39],[90,40]]){
 skills[0]=input
 const r=m.newTopic({...base,blood:'A'},'study',1,{ratings:[20,20,20,20],skills}).fatherReply
 a.equal(m.voiceCue(r),expected)
 a.equal(m.voiceCue({...r,text:m.newTopic({...base,age:15},'study',1,{ratings:[20,20,20,20],skills}).fatherReply.text,segment:19}),expected+145)
}
a.equal(m.voiceCue(m.newTopic({...base,blood:'O'},'other',2,{}).fatherReply),89)
a.equal(m.voiceCue(m.newTopic(base,'other',8,{bustTrack:0}).fatherReply),null)
let d=m.reprimand({...base,familyRelation:10})
a.deepEqual([d.familyRelation,d.fatherReprimandCount,m.voiceCue(d.fatherReply)],[8,1,139])
d=m.reprimand(d);a.equal(d.familyRelation,8);a.equal(d.fatherReprimandCount,2)
