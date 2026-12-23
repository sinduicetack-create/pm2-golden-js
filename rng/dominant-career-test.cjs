'use strict'
const a=require('node:assert/strict'),J=require('./journey.cjs'),C=require('./career-ending.cjs')
const route=require('../webtest/dominant-career-route.cjs')
const targets={martial:[40,3,300],martialLow:[44,1,80],magic:[50,1,180],magicLow:[52,3,40],
 social:[59,3,80],socialLow:[62,3,30],household:[63,3,50]}
for(const [kind,want] of Object.entries(targets)){
 const {state,before,input}=route(kind)
 const {code,variant,occupationScore}=state.ending
 a.deepEqual([code,variant,occupationScore],want)
 a.deepEqual([state.date,state.gold,state.seed],[{year:1218,month:1,day:31},before.gold,before.seed])
 a.deepEqual(J.load(J.save(state)),state)
 a.deepEqual(J.load(J.save({...state,ending:kind==='household'?{code:63}:{code:null}})),state)
 a.ok(C.careerGroup(input).group>=4)
}
const fixture=require('./dominant-career-scenes.json')
a.deepEqual(Object.keys(fixture).map(Number),Array.from({length:25},(_,i)=>39+i))
for(const [segment,title,variants] of Object.values(fixture)){
 a.ok([92,93,94,95].includes(segment)&&Number.isInteger(title)&&variants.length===3)
 for(const [face,lines] of variants)a.ok(face>0&&lines.length>=3)
}
