'use strict'
const assert=require('node:assert/strict')
const {compareDay}=require('./rng-call-categories.cjs')
const {scienceDay}=require('./science-day.cjs')
const {courses}=require('./course-oracle.json')
const {newRows}=require('./native-rand-categories.json')
const day=newRows.filter(x=>x.date==='1211/1/18')
const rolls=day.filter(x=>x.category!=='idle')
const tier=courses.find(x=>x.segment===52).tiers[0]
const draw=rolls.map(x=>x.category==='growth'?x.value-x.lo+1:x.value)
const originalStart={stamina:25,stress:0,gold:1470,intelligence:17,faith:20,magicDefenseHidden:0,a:0}
const result=scienceDay(originalStart,draw,tier,6)
let growth=0
const normalized=result.calls.map(x=>{
 if(x.type!=='growth')return x
 const {min:lo,max:hi}=tier.statChangeInputs[growth++]
 return {...x,lo,hi,value:x.applied}
})
assert.deepEqual(compareDay(day,normalized),{status:'match',compared:10,excludedIdle:106})
console.log('Original 1211/1/18 science: 2 decisions, 5 presentation, 3 growth matched by site/range/value; 106 confirmed idle excluded.')
