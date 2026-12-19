'use strict'
const assert=require('node:assert/strict')
const {compare}=require('./trace-compare.cjs')
const {nextDate,daysOfPeriod,monthlyPeriods,dateInfo}=require('./calendar.cjs')
const {closeMonth,advanceDate}=require('./web-nursery.cjs')
const source=require('./month-close-native.json').split
const observed=source.endOfPeriods.map(raw=>({...raw,phase:'class-settled'}))
observed.push({...source.afterSharedClose,phase:'month-closed'})
const start={year:1210,month:1,day:17},birth={year:1200,month:1,day:2}
let state={gold:1200-30,stress:0,moral:38,faith:20,stamina:80,sense:13,birth,blood:'A',age:10,date:start}
const actual=[]
const periods=monthlyPeriods(nextDate(start))
assert.deepEqual(periods.map(({lo,hi})=>hi-lo+1),[10,4])
for(const period of periods){
 let attended=0
 for(const date of daysOfPeriod(period)){
  state=advanceDate(state,date)
  if(!dateInfo(date,birth).holiday){attended++;state.stress++;state.gold-=30}
 }
 actual.push({...state,...state.date,phase:'class-settled',work:attended,charged:attended*30})
}
state=closeMonth(state)
actual.push({...state,...state.date,phase:'month-closed',work:actual.at(-1).work,charged:actual.at(-1).charged})
const checked=compare(observed,actual,['age','stress','moral','gold','work','charged'])
assert.deepEqual(checked,{status:'match',compared:3})
console.log('PASS separate native January 10+4 evidence: fatigue, tuition, wallet, and one monthly close (not course gains or RNG)')
