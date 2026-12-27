'use strict'
const a=require('node:assert/strict'),{consumeEgg,priorEggGate}=require('./cooking-festival.cjs')
const J=require('./journey.cjs'),free='month:free,free,free'
let s=['work-enable','egg-enable','festival-art-enable'].reduce(J.act,J.create('Joy',false,'A'))
for(let i=0;i<21;i++){
 if(s.phase==='egg-choice')break
 const k=s.cookingHidden<100?'job37':'nursery'
 s=J.act(s,'month:'+k+','+k+',free')
 if(s.phase==='announcement')s=['continue','festival-cooking','festival-cook','festival-return-plan'].reduce(J.act,s)
}
a.equal(s.festivalResult.scores[0],141)
const choice=s.phase==='egg-choice'?s:J.act(s,free)
for(const eat of [true,false]){
 let next=J.act(J.load(J.save(choice)),eat?'egg-eat':'egg-keep')
 if(!eat)next=J.act(J.act(next,free),'egg-continue')
 a.deepEqual([next.stamina,next.sense,next.bag],[eat?75:25,eat?183:283,[]])
 a.throws(()=>J.act(next,'egg-continue'))
 a.deepEqual(J.load(J.save(next)),next)
}
const duplicate={bag:[16,34,35,34],sense:999}
consumeEgg(duplicate,'sense')
a.deepEqual(duplicate,{bag:[16,35,34],sense:1099})
a.equal(priorEggGate(s,{illness:0,trouble:0},()=>1),true)
a.equal(priorEggGate(s,{illness:90,trouble:0},()=>a.fail()),false)
