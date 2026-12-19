'use strict'
const assert=require('node:assert/strict')
const {nextDate,monthLength}=require('./calendar.cjs')
const {advanceDate,closeMonth}=require('./web-nursery.cjs')
const {minimize}=require('./rand-minimize.cjs')
const f=require('./random-calendar-rest.json')
const {freeActionDay}=require('./activities.cjs')
const unpack=([year,month,day])=>({year,month,day})
let count=0, closings=0, birthdays=0
for(const c of f.cases){
 function findDiff(list,copy=false){
  let s={...c.initial,date:unpack(c.initial.date),birth:unpack(c.birth),blood:['A','B','O','AB'][c.blood]}
  for(const d of list){
   const prior=s.age
   const date=nextDate(s.date)
   s={...advanceDate(s,date),monthClosed:false,stress:freeActionDay(s.stress,0).stress}
   const closed=date.day===monthLength(date.year,date.month)
   if(closed)s=closeMonth(s)
   const got={stamina:s.stamina,moral:s.moral,faith:s.faith,sense:s.sense,stress:s.stress,flag10:+s.flag10,flag90:+s.flag90,date:[date.year,date.month,date.day],age:s.age,closed}
   if(JSON.stringify(got)!==JSON.stringify(d))return {original:d,js:got}
   if(copy){count++;if(closed)closings++;if(s.age!==prior)birthdays++}
  }
  return null
 }
 const failure=findDiff(c.days,true)
 if(failure){
  const shortest=c.days.findIndex((_,i)=>findDiff(c.days.slice(0,i+1)))+1
  throw Error(JSON.stringify({case:c.id,shortestPrefix:shortest,failure}))
 }
}
assert.equal(f.cases.length,48)
console.log(JSON.stringify({matchedDays:count,monthClosings:closings,birthdays}))
