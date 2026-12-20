'use strict'
const {debitWalletFloor}=require('./wallet.cjs')
const {i16,add16}=require('./win16-width.cjs')
const catalog=require('./father-dialogue-catalog.json')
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
const ageSegment=age=>age<=14?18:19
const bands=(value,limits)=>limits.filter(x=>i16(value??0)>=x).length
function topicBase(s){
 const date=dayKey(s),repeat=s.fatherTalkDate===date,rel=i16(s.familyRelation??0)
 return {...s,familyRelation:repeat?rel:Math.min(100,add16(rel,1)),fatherTalkDate:date,
  fatherTalkCount:add16(s.fatherTalkCount??0,1),fatherRecentCount:add16(s.fatherRecentCount??0,1)}
}
function replyFor(s,prior,kind,row){
 return {kind,text:row?.[0]??null,segment:ageSegment(s.age),gain:s.familyRelation-i16(prior??0)}
}
function newTopic(s,kind,roll,context){
 const n=topicBase(s), rows=catalog[ageSegment(s.age)]
 let row
 if(kind==='study'){
  if(!Number.isInteger(roll)||roll<1||roll>3)throw RangeError('study talk roll')
  const r=context.ratings.map(i16),best=r.indexOf(Math.max(...r))
  row=rows.study[best][roll-1][bands(context.skills[best*3+roll-1],[30,60,90])]
 }else{
  if(kind!=='other'||!Number.isInteger(roll)||roll<1||roll>13)throw RangeError('other talk roll')
  const {height,weight,bustTrack,hipTrack}=context
  const bust=bustTrack??0,hip=hipTrack??0
  const choices=[0,['A','B','O','AB'].indexOf(s.blood),0,s.sign,
   bands(height,[15000,16300,17000]),bands(weight,[4500,5200]),0,
   bust+(bust&&i16(s.charm)>=120?3:0),hip,bands(n.familyRelation,[30,60,90]),
   bands(s.butler,[50,80]),bands(s.familyWord8a69,[30,80]),bands(s.familyWord8a6b,[1,10,50])]
  row=rows.other[roll-1][choices[roll-1]]
 }
 return {...n,fatherReply:replyFor(n,s.familyRelation,kind,row)}
}
function reprimand(s){
 const date=dayKey(s),rel=i16(s.familyRelation??0)
 const relation=s.fatherTalkDate===date?rel:Math.max(0,add16(rel,-2))
 const n={...s,familyRelation:relation,fatherTalkDate:date,fatherTalkCount:add16(s.fatherTalkCount??0,1),
  fatherReprimandCount:add16(s.fatherReprimandCount??0,1)}
 return {...n,fatherReply:replyFor(n,rel,'reprimand',catalog[ageSegment(s.age)].reprimand)}
}
function voiceCue(r){
 if(!r||r.text==null)return null
 // Segment 19:363D raises the shared semantic cue by 145 before building T%03d.wav.
 const offset=r.segment===19?145:0
 if(r.kind==='allowance')return 0x88+offset
 if(r.kind==='abnormal')return r.code+offset
 const rows=catalog[r.segment]?.[r.kind]
 const find=items=>typeof items?.[0]==='number'?(items[0]===r.text?items[1]:null):
  (items?.map(find).find(x=>x!=null)??null)
 const code=find(rows)
 return code==null?null:code+offset
}
function recentTalk(s,roll){
 if(!Number.isInteger(roll)||roll<1||roll>7)throw RangeError('father talk roll')
 const date=dayKey(s),repeat=s.fatherTalkDate===date
 const rel=i16(s.familyRelation??0)
 const n={...s,familyRelation:repeat?rel:Math.min(100,add16(rel,1)),fatherTalkDate:date,
  fatherTalkCount:add16(s.fatherTalkCount??0,1),fatherRecentCount:add16(s.fatherRecentCount??0,1)}
 const [key,limits,young,older]=replies[roll-1],value=i16(n[key]??0)
 const pos=limits.filter(x=>(s.healthRules&&key==='moral'?i16(n.faith):value)>=x).length, text=(s.age<=14?young:older)[pos]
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
const abnormalVoice=[null,1,2,3,4,5,6,7,8]
const abnormalLines={
 18:[[383,428,471,518],[772,793,838,851],[11766,11708],[12646,12524]],
 19:[[383,420,459,500],[746,785,822,871],[12022,11952],[12816,12752]]
}
function abnormalTalk(s,mode,h){
 if(!h.sick&&!h.bad)throw Error('正常狀態不走異常對話')
 const date=dayKey(s),same=s.fatherTalkDate===date,rel=i16(s.familyRelation??0),segment=ageSegment(s.age)
 const n={...s,fatherTalkDate:date,fatherTalkCount:add16(s.fatherTalkCount??0,1)}
 let code,text,amount=0
 const rows=abnormalLines[segment]
 if(mode==='recent'){
  const k=h.sick?0:1, index=bands(h.sick?h.illness:h.trouble,[30,60,90])
  n.fatherRecentCount=add16(s.fatherRecentCount??0,1)
  if(!same)n.familyRelation=Math.min(100,add16(rel,k?3:5))
  code=abnormalVoice[1+k*4+index];text=rows[k][index]
 }else if(mode==='allowance'){
  amount=allowanceAmount(s.age)
  if(s.fatherAllowanceDate===date)throw Error('今天已經給過零用錢')
  if(s.gold<amount)throw Error('持有金額不足')
  n.fatherAllowanceCount=add16(s.fatherAllowanceCount??0,1)
  n.fatherAllowanceDate=date
  code=h.bad?134:135;text=rows[2][Number(h.bad)]
  if(h.bad){n.gold=debitWalletFloor(s.gold,amount);n.parentalAllowanceRebel=true}
  else amount=0
 }else if(mode==='reprimand'){
  n.fatherReprimandCount=add16(s.fatherReprimandCount??0,1)
  code=h.bad?137:138;text=rows[3][Number(h.bad)]
  if(!same){
   n.stress=h.bad?Math.max(0,s.stress-Math.max(1,rel)):add16(s.stress,5)
   n.familyRelation=h.bad?Math.min(100,add16(rel,5)):Math.max(0,add16(rel,-5))
  }
 }else throw Error('未知對話')
 return {...n,fatherReply:{kind:'abnormal',mode,text,segment,code,amount,
  relief:s.stress-n.stress,gain:i16(n.familyRelation??0)-rel}}
}
module.exports={dayKey,allowanceAmount,recentTalk,allowance,newTopic,reprimand,voiceCue,abnormalTalk}
