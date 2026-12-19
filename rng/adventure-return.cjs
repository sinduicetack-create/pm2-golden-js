'use strict'
const {dateInfo}=require('./calendar.cjs')
// The reserved journey slice is always within one month.
function expeditionReturnDates(date,period){
 dateInfo(date)
 if(!period||date.year!==period.year||date.month!==period.month||
    !Number.isInteger(period.lo)||!Number.isInteger(period.hi)||period.lo<1||
    period.lo>period.hi||date.day<period.lo||date.day>period.hi)
  throw Error('Return date does not belong to the reserved expedition period')
 dateInfo({...date,day:period.hi})
 return Array.from({length:period.hi-date.day},(_,i)=>({...date,day:date.day+1+i}))
}
module.exports={expeditionReturnDates}
