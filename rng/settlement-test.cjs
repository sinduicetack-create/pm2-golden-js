'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {settleOutcomes}=require('./settlement.cjs')
const {rateFor}=require('./step.cjs')
const control=id=>JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'fixtures',id+'-periods.json'),'utf8')).periods
let days=0, periods=0
function check(p){
 const working=p.days.filter(r=>r.after.week)
 const rate=working[0].after.rate
 assert(working.every(r=>r.after.rate===rate))
 const s=settleOutcomes(working.map(r=>!!r.after.ok),rate)
 assert.deepEqual([s.work,s.wins,s.base,s.bonus,s.wage],[p.work,p.wins,p.subtotal,p.bonus,p.paid])
 days+=p.days.length;periods++
}
for(const x of ['early','late1',...process.argv.slice(2)])control(x).forEach(check)
const prior=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'fixtures','fixed29.json'),'utf8'))
for(const [lo,hi,pay] of [[3,12,12],[13,22,4],[23,31,0]]){
 const block=prior.filter(r=>r.day>=lo&&r.day<=hi)
 const work=block.filter(r=>r.before.week)
 assert.equal(settleOutcomes(work.map(r=>!!r.after.ok),4).wage,pay)
 days+=block.length;periods++
}
const maxRate=Math.max(...[0,9,10,29,30,59,60,89,90,32767].map(e=>rateFor(4,e)))
assert.equal(maxRate,8)
assert.equal(settleOutcomes(Array(9).fill(true),maxRate).wage,108)
assert.equal(settleOutcomes([true],32767).wage,-16386)
assert.equal(settleOutcomes([true,true],32767).base,-2)
assert.equal(settleOutcomes(Array(7).fill(true),5,50).wage,52)
assert.throws(()=>settleOutcomes(['absent'],4))
console.log('PASS actual days/periods:',days,periods,'; 10-calendar-day upper bound: 108G')


const {splitMonthlySchedule}=require('./calendar-periods.cjs')
assert.deepEqual(splitMonthlySchedule(3,31),[[3,12],[13,22],[23,31]])
assert.deepEqual(splitMonthlySchedule(1,28),[[1,10],[11,20],[21,28]])
assert.deepEqual(splitMonthlySchedule(19,31),[[19,31]])
assert.deepEqual(splitMonthlySchedule(18,31),[[18,27],[28,31]])
let maxWork=0
for(let end=28;end<=31;end++)for(let start=1;start<=end;start++)for(let week=0;week<7;week++){
 for(const [lo,hi] of splitMonthlySchedule(start,end)){
  let work=0;for(let day=lo;day<=hi;day++)if((week+day-1)%7)work++
  maxWork=Math.max(maxWork,work)
 }
}
assert.equal(maxWork,12)
assert.equal(settleOutcomes(Array(maxWork).fill(true),maxRate).wage,144)
console.log('PASS static calendar partition; normal nursery maximum 144G')
