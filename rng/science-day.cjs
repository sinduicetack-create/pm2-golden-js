'use strict'
const {debitWalletFloor}=require('./wallet.cjs')
const {i16,add16}=require('./win16-width.cjs')
// Science, confirmed ordinary course path. Inputs are the raw returns written
// by original wrapper 12, not values inferred from success or final attributes.
function scienceDay(st,draws,tier,week){
 if(!Array.isArray(draws))throw Error('science input')
 const result=runScience(st,(_site,_lo,_hi,index)=>draws[index],tier,week,!!st.a)
 if(result.calls.length!==draws.length)throw RangeError(week?'unused science draws':'Sunday: no science draws')
 return result
}
function scienceDayWithClock(st,draw,tier,week,conditions){
 return runScience(st,(_site,lo,hi)=>draw(lo,hi),tier,week,!!conditions?.scandal)
}
function runScience(st,read,tier,week,scandal){
 if(!tier||!Number.isInteger(week))throw Error('science input')
 const s={...st},calls=[]
 const draw=(site,lo,hi,type)=>{
  const v=read(site,lo,hi,calls.length)
  if(!Number.isInteger(v)||v<lo||v>hi)throw RangeError('science draw '+site)
  calls.push({ordinal:calls.length+1,site,lo,hi,value:v,type})
  return v
 }
 if(!week)return {state:s,calls,passed:null,tuition:0}
 if(s.gold<tier.fee)return {state:s,calls,passed:null,tuition:0,insufficientGold:true}
 const bad=draw('52:0EB3',0,s.stress,'decision')
 const half=Math.trunc(s.stamina/2)
 const good=draw('52:0ECE',0,half,'decision')
 let passed=half+good>=bad
 if(scandal){if(draw('52:12C9',1,100,'decision')<=20)passed=false}
 // Five original classroom animation loops use the shared generator.
 // A 1 skips the optional counter increment; even then the draw is spent.
 for(let i=0;i<5;i++)draw('52:10E7',1,3,'presentation')
 if(passed){
  const cols=['intelligence','faith','magicDefenseHidden']
  for(let i=0;i<cols.length;i++){
   const spec=tier.statChangeInputs[i],site=['52:0930','52:0947','52:096B'][i]
   const n=spec.max-spec.min+1
   const value=spec.min+draw(site,1,n,'growth')-1
   calls.at(-1).applied=value
   s[cols[i]]=spec.operation==='add'?i16(s[cols[i]]+value):Math.max(0,i16(s[cols[i]]-value))
  }
 }
 s.gold=debitWalletFloor(s.gold,tier.fee);s.stress=add16(s.stress,1)
 return {state:s,calls,passed,tuition:tier.fee}
}
module.exports={scienceDay,scienceDayWithClock}
