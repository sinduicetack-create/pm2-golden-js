'use strict'
const {debitWalletFloor}=require('./wallet.cjs')
const {i16,add16}=require('./win16-width.cjs')
// Segment 18 (through age 14), segment 19 (from 15), normal recent-life topic.
const replies=[
 ['familyRelation',[20,50,80],[0x42f,0x45e,0x481,0x4ac],[0x44d,0x480,0x4c1,0x4de]],
 ['butler',[20,50,80],[0x56c,0x59f,0x5d2,0x5f1],[0x5a0,0x5b9,0x5e0,0x62d]],
 ['familyWord8a69',[20,50,80],[0x6c7,0x6e6,0x71b,0x746],[0x707,0x72c,0x775,0x7b0]],
 ['familyWord8a6b',[1,10,50],[0x821,0x85c,0x895,0x8ce],[0x883,0x8a4,0x8d3,0x90a]],
 ['moral',[30,80,200],[0x9b6,0x9d1,0x9fa,0xa2f],[0x9ea,0xa0d,0xa38,0xa5b]],
 ['sense',[30,80,200],[0xb14,0xb53,0xb80,0xbb1],[0xb26,0xb53,0xb76,0xbb5]],
 ['stress',[30,60,100],[0xc8b,0xcae,0xcd9,0xd0c],[0xc89,0xca2,0xcc5,0xcea]]
]
const dayKey=s=>s.date.year*10000+s.date.month*100+s.date.day
const allowanceAmount=age=>20+(age-10)*10
function recentTalk(s,roll){
 if(!Number.isInteger(roll)||roll<1||roll>7)throw RangeError('father talk roll')
 const date=dayKey(s),repeat=s.fatherTalkDate===date
 const rel=i16(s.familyRelation??0)
 const n={...s,familyRelation:repeat?rel:Math.min(100,add16(rel,1)),fatherTalkDate:date,
  fatherTalkCount:add16(s.fatherTalkCount??0,1),fatherRecentCount:add16(s.fatherRecentCount??0,1)}
 const [key,limits,young,older]=replies[roll-1],value=i16(n[key]??0)
 const pos=limits.filter(x=>value>=x).length, text=(s.age<=14?young:older)[pos]
 return {...n,fatherReply:{kind:'recent',text,segment:s.age<=14?18:19,gain:n.familyRelation-rel}}
}
function allowance(s){
 const date=dayKey(s),amount=allowanceAmount(s.age)
 if(s.fatherAllowanceDate===date)throw Error('今天已經給過零用錢')
 if(s.gold<amount)throw Error('持有金額不足')
 const stress=Math.max(0,s.stress-20)
 return {...s,gold:debitWalletFloor(s.gold,amount),stress,fatherAllowanceDate:date,fatherTalkDate:date,
  fatherTalkCount:add16(s.fatherTalkCount??0,1),fatherAllowanceCount:add16(s.fatherAllowanceCount??0,1),
  fatherReply:{kind:'allowance',amount,relief:s.stress-stress,text:s.age<=14?0x2e2f:0x2f2f,segment:s.age<=14?18:19}}
}
module.exports={dayKey,allowanceAmount,recentTalk,allowance}
