'use strict'
const {debitWalletFloor}=require('./wallet.cjs')
const {effectiveDiscountWord}=require('./castle-fidelity.cjs')
const {i16,add16,sub16,percentLong16}=require('./win16-width.cjs')
const {healthStatus}=require('./health.cjs')
const {travelKinds}=require('./vacation.cjs')
function hospitalQuote(s){
 const h=healthStatus(s)
 const listPrice=2*h.illness
 const discount=Math.min(50,Math.max(0,Math.trunc(effectiveDiscountWord(s)/100)*5))
 const cost=listPrice-percentLong16(listPrice,discount)
 return {sick:h.sick,listPrice,cost,discount,relief:Math.min(i16(s.stress),h.illness+1)}
}
function hospitalTreatment(s){
 const q=hospitalQuote(s)
 if(!q.sick)return {state:s,receipt:{...q,kind:'healthy',cost:0,relief:0}}
 if(s.gold<q.cost)return {state:s,receipt:{...q,kind:'insufficient',cost:0,relief:0,required:q.cost}}
 return {state:{...s,gold:debitWalletFloor(s.gold,q.cost),stress:sub16(s.stress,q.relief)},
  receipt:{...q,kind:'treated'}}
}
const careKinds=Object.freeze({
 'care-family':'在家休養・父親照顧',
 'care-steward':'在家休養・管家照顧',
 'care-sanatorium':'療養院'
})
function restOptions(s){
 const h=healthStatus(s)
 return h.sick?Object.keys(careKinds):['free',...(s.vacationRules?Object.keys(travelKinds):[]),...(h.bad&&s.workConditionsRules?['surveillance']:[])]
}
// 118:0932–0956; includes Sundays. Birthday and annual events live outside this loop.
function surveillanceDay(s){
 s.stress=Math.max(0,sub16(s.stress,2))
 s.familyRelation=Math.max(0,sub16(s.familyRelation??0,2))
}
// Original 8:373B and 8:3BB2 warn, rather than disable work and lessons.
// 118:1209–1274, followed by the butler change at 118:1553.
function surveillanceClose(s,status,draw){
 const clear=!!s.parentalAllowanceRebel
 delete s.parentalAllowanceRebel
 const encountered=status.illness<90&&s.gold>=200&&(clear||(status.trouble>=1&&draw(1,100)<=status.trouble))
 if(encountered)s.butler=Math.min(100,add16(s.butler??0,5))
 return {encountered}
}
function scheduleCareWarning(s,jobs){
 const illness=healthStatus(s).illness
 if(illness<10||jobs.some(job=>Object.hasOwn(careKinds,job)))return 0
 return illness>=60?2:1
}
function careStart(s,kind,days){
 if(!Object.hasOwn(careKinds,kind)||!Number.isInteger(days)||days<1||days>13)throw RangeError('illness schedule')
 if(kind==='care-sanatorium')return {requested:kind,kind,dailyG:20,days,spent:0,daysTreated:0,fallback:false}
 const fallback=kind==='care-family'&&s.gold<10*days
 return {requested:kind,kind:fallback?'care-steward':kind,dailyG:kind==='care-family'&&!fallback?10:0,
  days,spent:0,daysTreated:0,fallback}
}
function careDay(s,r){
 if(r.kind==='care-sanatorium'&&s.gold<r.dailyG)return
 if(r.dailyG)s.gold=debitWalletFloor(s.gold,r.dailyG)
 s.stress=Math.max(0,sub16(s.stress,r.kind==='care-sanatorium'?11:2))
 const relation=r.kind==='care-family'?'familyRelation':r.kind==='care-steward'?'butler':null
 if(relation)s[relation]=Math.max(0,Math.min(100,add16(s[relation]??0,1)))
 r.spent+=r.dailyG
 r.daysTreated++
}
// 6:00F6–011C. The original threshold is capped illness score 100,
// separately from the 90-point sick portrait. A skipped check leaves it unchanged.
function chronicIllness(prior,illness,skip=false){
 const months=skip?i16(prior):illness<100?0:add16(prior,1)
 return {months,terminal:!skip&&months>=2}
}
module.exports={scheduleCareWarning,hospitalQuote,hospitalTreatment,careKinds,restOptions,careStart,careDay,chronicIllness,surveillanceDay,surveillanceClose}
