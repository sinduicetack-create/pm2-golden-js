'use strict'
const {settleSubtotal}=require('./settlement.cjs');
const {creditWallet}=require('./wallet.cjs');
const {i16,percentLow16}=require('./win16-width.cjs')
// Values are scaled guest draws. Decision replay starts after 05c8.
function step(state,action,rngValues){
 const s={...state}, calls=[],branches=[]
 if(!Array.isArray(rngValues))throw TypeError('supply draws explicitly')
 function draw(site,lo,hi){
  const value=rngValues[calls.length]
  if(value===undefined)throw RangeError('exhausted at '+site)
  if(!Number.isInteger(value)||value<lo||value>hi)throw RangeError('range at '+site)
  calls.push({ordinal:calls.length+1,site,lo,hi,value})
  return value
 }
 function done(){
  if(calls.length!==rngValues.length)throw RangeError('unused draws')
  return {state:s,calls,count:calls.length,branches}
 }
 if(action==='settle'){
  // 全成功加給只比較成功日與實際工作日。
  const {base,bonus,wage,allSuccess}=settleSubtotal(s.wage,s.wins,s.work);
  branches.push(allSuccess?'equal':s.wins?'partial':'none');
  Object.assign(s,{base,bonus,wage});
  if(allSuccess||s.wins>0)s.gold=creditWallet(s.gold,s.wage)
  return done()
 }
 if(!['decision','work'].includes(action))throw Error('unsupported attendance')
 if(!s.week){branches.push('Sunday');return done()}
 if(action==='work'){
  if(!Number.isInteger(s.hidden))throw Error('missing DS:8A69')
  // Original helper counter DS:8A69: draw 1 => +0, draw 2 => +1. Not paid job experience.
  s.hidden=i16(s.hidden+draw('33:05C8',1,2)-1)
 }else branches.push('05C8 unobserved')
 s.sense=i16(s.sense+1);s.charm=Math.max(0,i16(s.charm-1))
 s.stress=i16(s.stress+3);s.work=i16(s.work+1)
 // Workday puts +3 fatigue on the character before drawing the inclusive score penalty.
 s.score=i16(s.stamina-draw('33:0643',0,s.stress))
 if(s.a){branches.push('A');if(draw('33:10E0',1,100)<=20)s.score=0}
 if(s.b>=10){
  const high=s.b>=30
  branches.push(high?'B80':'B40')
  if(draw(high?'33:1127':'33:110B',1,100)<=(high?80:40))s.score=0
 }
 s.ok=+(s.score>=20)
 branches.push(s.ok?'success':'failed-present')
 if(s.ok){s.wins=i16(s.wins+1);s.wage=i16(s.wage+s.rate)}
 return done()
}
module.exports={step}
function rateFor(base,experience){
 if(!Number.isInteger(experience)||experience<0||experience>32767||base!==4)throw RangeError('nursery base 4 only')
 const tier=[10,30,60,90].filter(n=>experience>=n).length
 if(!tier)return base
 const delta=percentLow16(base,[0,20,44,73,108][tier])||1
 return Math.max(tier+1,i16(base+delta))
}
module.exports.rateFor=rateFor
