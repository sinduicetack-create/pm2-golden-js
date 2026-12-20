'use strict'
const a=require('node:assert/strict')
const J=require('./journey.cjs'),{ordinaryWorkDay}=require('./ordinary-work-day.cjs')
for(const [trouble,scandal,rolls,expected] of [
 [9,false,[],81],[10,false,[40],0],[29,false,[41],81],[30,false,[80],0],[100,false,[81],81],
 [9,true,[20],0],[9,true,[21],81],[30,true,[20,81],0],[30,true,[21,80],0]
]){
 const s={stamina:79,art:33,charm:10,stress:0,work:0,wins:0,wage:0,rate:9}
 let count=0
 const scores=ordinaryWorkDay(s,'job39',(lo,hi)=>{
  if(count++<2){a.deepEqual([lo,hi],[0,3]);return 0}
  a.deepEqual([lo,hi],[1,100]);return rolls[count-3]
 },{trouble,scandal})
 a.deepEqual(scores,[expected,33])
 a.equal(count,2+rolls.length)
 a.equal(s.wage,expected?9:0)
}
let s=J.create('Work')
for(const action of ['health-enable','work-enable'])s=J.act(s,action)
const legacy=s
s=J.act(s,'work-conditions-enable')
const month='month:farm,farm,farm'
s=J.act(s,month)
a.equal(s.seed,J.act(legacy,month).seed)
a.equal(J.healthStatus(s).trouble,33)
s=J.act(s,month)
a.deepEqual(s.log.slice(-3).map(x=>[x.workTrouble,x.wins,x.delta]),[[33,0,0],[33,1,10],[33,1,10]])
a.deepEqual(J.load(J.save(s)),s)

const {scandalOutcome}=require('./scandal-outcome.cjs')
for(const [moral,faith,charm,roll,threshold,setsFlag] of [
 [20,10,60,50,50,false],[20,10,60,51,50,true],
 [0,0,100,1,0,true],[0,0,0,100,100,false],
 [32767,1,200,1,-16384,true],
]){
 let count=0
 const outcome=scandalOutcome({moral,faith,charm},(lo,hi)=>{a.deepEqual([lo,hi],[1,100]);count++;return roll})
 a.deepEqual(outcome,{threshold,roll,setsFlag})
 a.equal(count,1)
}
