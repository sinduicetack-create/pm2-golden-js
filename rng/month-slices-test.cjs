'use strict'
const assert=require('node:assert/strict')
const {monthLength,weekday,monthlyPeriods,daysOfPeriod}=require('./calendar.cjs')
const {step}=require('./step.cjs')
const fixture=require('./month-slices-oracle.json')
const runs={
 work:['nursery','nursery','nursery'],
 class:['poetry','poetry','poetry'],
 mixed:['nursery','poetry','nursery'],
}
const ends={}
for(const [name,plan] of Object.entries(runs)){
 let state={...fixture.initial,rate:4,a:0,b:0,work:0,wins:0,wage:0}
 const days=monthlyPeriods({year:1210,month:2,day:1}).flatMap((block,index)=>[...daysOfPeriod(block)].map(date=>({...date,activity:plan[index]})))
 assert.equal(days.length,monthLength(1210,2))
 const got=[]
 for(const date of days){
  const {day,activity}=date, week=weekday(date), draws=[(day*7+3)%27,(11*day+3)%19]
  let success=null
  if(week&&activity==='nursery'){
   ;({state}=step({...state,week},'work',[1+draws[0]%2,Math.min(state.stress+3,draws[1])]))
   success=!!state.ok
  }else if(week){
   const half=Math.trunc(state.stamina/2)
   success=half+Math.min(half,draws[1])>=Math.min(state.stress,draws[0])
   state.stress++
  }
  got.push({day,activity,weekday:week,success,stress:state.stress,draws})
 }
 assert.deepEqual(got,fixture.runs[name],name)
 ends[name]=state.stress
}
assert.deepEqual(ends,{work:72,class:24,mixed:54})
console.log('PASS 84 scoped day comparisons including three schedules; final fatigue',ends)

const job=require('./job-prefix-oracle.json')
assert.equal(job.prefixes.length,14)
assert.deepEqual(job.prefixes.map(j=>j.baselineDraw0['7D35']),[3,2,3,1,2,4,3,3,3,5,7,5,12,8])
assert.deepEqual(job.prefixes.map(j=>j.drawCalls0.length),[1,2,0,0,2,0,0,0,2,1,1,2,1,1])
assert(job.prefixes.every(j=>!j.prefixHigherExperienceChangedDelta&&!j.prefixHighFatigueChangedDelta))
assert.deepEqual(job.cabaretSuccessVsFailureUntilJoin.map(r=>[r.after['9AD5'],r.after['9AD9'],r.after['7D35'],r.after['9AE1']]),[[70,1,15,93],[69,0,15,0]])
console.log('PASS 14 job prefixes and isolated cabaret success/failure boundary')
