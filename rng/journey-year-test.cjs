'use strict'
const {create,act,save,load,notices}=require('./journey.cjs')
const assert=require('node:assert/strict')
for(const blood of ['A','B','O','AB']){
 let s=create('晴',false,blood)
 for(let i=0;i<36;i++){
  if(s.phase==='announcement')s=act(act(s,'continue'),'skip')
  s=act(s,'free')
  if(i===2)assert.deepEqual([s.gold,s.moral,s.sense,s.stress],[470,blood==='A'?41:38,blood==='AB'?15:13,blood==='A'?2:0])
 }
 assert.equal(s.months,12)
 assert.equal(s.annual,1)
 assert.equal(s.age,10)
 s=act(load(save(s)),'free')
 assert.equal(s.gold,110)
 assert.deepEqual(notices(s),['元旦 · 10 歲','生日 · 11 歲'])
 assert.deepEqual(load(save(s)),s)
}
const {settleSubtotal}=require('./settlement.cjs')
const fixtures=[
 {evidence:'原版',run:'early',first:13,last:22,fail:[13],sun:[17],paid:32},
 {evidence:'原版',run:'late1',first:13,last:22,fail:[22],sun:[17],paid:32},
 {evidence:'原版',run:'early',first:23,last:31,fail:[],sun:[24,31],paid:42},
 {evidence:'原版',run:'early',first:3,last:12,fail:[11,12],sun:[3,10],paid:24},
 {evidence:'原版',run:'third',first:23,last:31,fail:[23,25,26,27,28,29,30],sun:[24,31],paid:0}
]
for(const f of fixtures){
 const count=f.last-f.first+1-f.sun.length, wins=count-f.fail.length
 assert.equal(settleSubtotal(wins*4,wins,count).wage,f.paid)
}
