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
// 119:0946–0974 and 119:0E54–0E59; 119:0E9A removes all copies of item 29.
// 82:1451 is an inventory lookup, not a confirmation prompt.
function coastalCharmEvent(s,v){
 if(!s.coastalCharmRules||!v.paid||v.job!=='vacation-coast'||!s.coastalCharmCount||!s.bag?.includes(29))return null
 let removed=0
 s.bag=s.bag.filter(item=>{if(item!==29)return true;removed++;return false})
 s.coastalCharmCount=0
 s.coastSpriteVisits=add16(s.coastSpriteVisits??0,1)
 s.charm=add16(s.charm??0,50)
 s.sense=add16(s.sense,20)
 return {removed,charm:50,sense:20}
}
function vacationClose(s,v){
 delete v.weight
 if(!v.paid)return
 s.familyRelation=Math.min(100,add16(s.familyRelation??0,3))
 if(v.weightChange)s.vacationWeightDelta=(s.vacationWeightDelta??0)+v.weightChange
 const event=coastalCharmEvent(s,v)
 if(event)v.coastalCharm=event
 s.vacations=add16(s.vacations??0,1)
}
// MDATA/VACANCE V001-V032: 640x285 illustrations, 4 age bands x 4 seasons x (mountain, coast).
// season codes follow calendar dateInfo: 1 spring, 2 summer, 3 autumn, 4 winter.
function vacationArtIndex(job,season,age){
 // Original age bands from pm2win.exe 119:080A: 10-11, 12-13, 14-15, 16-18.
 const band=age<=11?0:age<=13?1:age<=15?2:3
 const seasonIndex=({1:0,2:1,3:2,4:3})[season]
 if(seasonIndex===undefined||!Object.hasOwn(travelKinds,job))return null
 return band*8+seasonIndex*2+(job==='vacation-coast'?1:0)+1
}
module.exports={travelKinds,vacationFee,vacationStart,vacationDay,vacationClose,coastalCharmEvent,vacationArtIndex}
