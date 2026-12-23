'use strict'
const a=require('node:assert/strict'),J=require('./journey.cjs')
const {finishAllowanceOuting:f}=require('./allowance-outing.cjs')
let s={gold:200,stress:21,stamina:40,date:{year:1210,month:2,day:28}}
let rolls=[2,2]
const show=(lo,hi)=>{const v=rolls.shift();a.ok(lo<=v&&v<=hi);return v}
a.deepEqual(f(s,show),{kind:'general',id:19,base:500,cost:500,paid:200,date:s.date})
a.deepEqual([s.gold,s.bag,rolls],[0,[19],[]])
s={gold:250,stress:21,stamina:40,bag:Array(50).fill(18)}
rolls=[3]
a.equal(f(s,show).id,41)
a.deepEqual([s.gold,s.stress,s.stamina,s.mealWeightDelta,s.bag.length,rolls],[50,21,55,120,50,[]])
s=J.create('Test')
for(const k of ['health-enable','allowance-outing-enable','month:farm,farm,farm','month:farm,farm,farm','father-talk','father-allowance','back','back'])s=J.act(s,k)
for(const [kind,id,paid,gold,stress,bag] of [['clothes',44,70,540,231,[44]],['meal',39,80,560,181,[]],['general',20,120,490,231,[20]]]){
 const r=J.act(s,'month:farm,farm,farm'),x=r.lastAllowanceOuting
 a.deepEqual([x.kind,x.id,x.paid,r.gold,r.stress,r.bag??[]],[kind,id,paid,gold,stress,bag])
 a.equal(r.allowanceOutings,1)
 const post=J.act(r,'month:free,free,free')
 a.equal(post.allowanceOutings,1);a.deepEqual(J.load(J.save(post)),post)
 for(const k of ['town','restaurant','back','back'])s=J.act(s,k)
}

const {restAllowanceGate}=require('./allowance-outing.cjs')
for(const [profile,gold,pending,roll,result,calls] of [
 [{illness:90,trouble:100},200,true,1,false,0],
 [{illness:89,trouble:100},199,true,1,false,0],
 [{illness:89,trouble:0},200,true,99,true,0],
 [{illness:0,trouble:0},200,false,1,false,0],
 [{illness:0,trouble:15},200,false,15,true,1],
 [{illness:0,trouble:15},200,false,16,false,1]
]){
 const s={gold,parentalAllowanceRebel:pending};let used=0
 a.equal(restAllowanceGate(s,profile,(lo,hi)=>{used++;a.deepEqual([lo,hi],[1,100]);return roll}),result)
 a.deepEqual(s,{gold});a.equal(used,calls)
}

for(const stress of [0,18,39,40,41,95]){
 for(const original of [false,true]){
  const s={gold:200,stress,sense:30,...(original?{allowanceMarketRules:true}:{})}
  rolls=[1,require('./town.cjs').marketStock.findIndex(row=>row[0]===18)+1]
  const r=f(s,show)
  a.deepEqual([r.id,r.paid,s.gold,s.sense,s.stress,s.bag,rolls],
   [18,120,80,35,original?Math.max(0,stress-40):stress,[18],[]])
 }
}
