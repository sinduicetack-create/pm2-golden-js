'use strict'
const {add16,sub16}=require('./win16-width.cjs')
const {debitWalletFloor}=require('./wallet.cjs')
const travelKinds=Object.freeze({'vacation-mountain':'渡假：山上','vacation-coast':'渡假：海邊'})
// 8:3F77; 119:0208–02B8 charges the whole block once and spends the
// scheduled days even if the family cannot afford the fare.
const vacationFee=age=>100+10*Math.max(0,Math.min(7,age-10))
function vacationStart(s,job,season,weight){
 const fee=vacationFee(s.age),paid=s.gold>=fee
 if(paid)s.gold=debitWalletFloor(s.gold,fee)
 return {job,season,fee,paid,days:0,weightChange:0,weight}
}
function vacationDay(s,v){
 v.days++
 if(!v.paid)return
 const coast=v.job==='vacation-coast',fall=v.season===3
 const relief=coast?([1,3].includes(v.season)?3:v.season===2?6:2):fall?6:3
 s.stress=Math.max(0,sub16(s.stress,relief))
 if(!coast)s.sense=add16(s.sense,fall?2:1)
 if(coast?v.season===2:fall){
  const old=v.weight
  v.weight=coast?Math.max(1000,sub16(old,10)):add16(old,10)
  v.weightChange+=v.weight-old
 }
}
function vacationClose(s,v){
 delete v.weight
 if(!v.paid)return
 s.familyRelation=Math.min(100,add16(s.familyRelation??0,3))
 if(v.weightChange)s.vacationWeightDelta=(s.vacationWeightDelta??0)+v.weightChange
 s.vacations=add16(s.vacations??0,1)
}
module.exports={travelKinds,vacationFee,vacationStart,vacationDay,vacationClose}
