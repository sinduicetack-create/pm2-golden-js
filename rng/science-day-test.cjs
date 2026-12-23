'use strict'
const assert=require('node:assert/strict')
const {scienceDay,scienceDayWithClock}=require('./science-day.cjs')
const native=require('./native-science-replay.json')
const tier=require('./course-oracle.json').courses[0].tiers[0]
assert.deepEqual(native.summary.result,{status:'match',compared:10})
for(const d of native.days){
 const recorded=d.rngCalls.map(c=>c.value),week=recorded.length?1:0
 const r=scienceDay(d.before,recorded,tier,week)
 assert.deepEqual(r.calls.map(c=>c.site),d.rngCalls.map(c=>c.site))
 assert.equal(r.state.intelligence,d.afterOriginal.intelligence)
}
const fixture={stamina:25,stress:26,gold:100,intelligence:17,faith:20,magicDefenseHidden:0,a:0}
const a=scienceDay(fixture,[13,0,1,1,1,1,1],tier,1)
assert.equal(a.passed,false);assert.equal(a.calls.length,7);assert.equal(a.state.intelligence,17)
const b=scienceDay(fixture,[12,0,1,1,1,1,1,3,1,1],tier,1)
assert.equal(b.passed,true);assert.equal(b.calls.length,10);assert.equal(b.state.intelligence,20)
assert.throws(()=>scienceDay(fixture,[12,0,1,1,1,1,3,1,1],tier,1),/science draw/)
console.log('PASS native science order and failure: five animation rolls are consumed whether or not a stat changes')

for(const [raw,scandal,expected] of [
 [[12,0,20,1,1,1,1,1],true,false],
 [[12,0,21,1,1,1,1,1,3,1,1],true,true],
 [[13,0,21,1,1,1,1,1],true,false],
 [[12,0,1,1,1,1,1,3,1,1],false,true],
]){
 const ledger=[]
 const live=scienceDayWithClock({...fixture,a:Number(scandal)},(lo,hi)=>{
  const v=raw[ledger.length];ledger.push([lo,hi,v]);return v
 },tier,1,{scandal})
 assert.equal(live.passed,expected)
 assert.equal(live.calls.filter(c=>c.site==='52:12C9').length,Number(scandal))
 assert.equal(live.calls.filter(c=>c.type==='presentation').length,5)
 assert.equal(ledger.length,raw.length)
 assert.deepEqual(live,scienceDay({...fixture,a:Number(scandal)},raw,tier,1))
}
