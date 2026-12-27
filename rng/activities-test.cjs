'use strict'
const assert=require('node:assert/strict')
const {course,courseNames,lesson,church}=require('./activities.cjs')
const {create,act,save,load}=require('./journey.cjs')
const {courses}=require('./course-oracle.json')
const start=create('晴')
for(const [i,id] of Object.keys(courseNames).entries()){
 const c=courses[i]
 for(const [level,num] of [0,6,11,16].entries()){
  const tier=course(id,Array.from({length:num},()=>({job:id})))
  assert.equal(tier.fee,c.tiers[level].fee)
  for(const r of c.decision.normalBranches){
   const s={...start,stress:r.fatigue,work:0,wins:0}
   const rolls=r.rolls.slice()
   lesson(s,tier,(lo,hi)=>rolls.shift()??lo)
   assert.equal(!!s.wins,r.passed)
   assert.equal(s.gold,500-tier.fee);assert.equal(s.stress,r.fatigue+1)
  }
 }
 const s=act(start,'month:free,free,'+id)
 assert.equal(s.log[2].work,7)
 assert.equal(s.gold,470-7*c.tiers[0].fee)
 assert.equal(s.stress,9)
 assert.deepEqual(load(save(s)),s)
}
for(const [roll,ok] of [[15,1],[16,0]]){
 const s={...start,stress:20,work:0,wins:0,wage:0,rate:1}
 church(s,()=>roll);assert.equal(s.ok,ok);assert.equal(s.wage,ok)
}
const a=act(start,'month:church,farm,poetry')
const b=['church','farm','poetry'].reduce(act,start)
assert.deepEqual({...a,history:[]},{...b,history:[]})
assert.deepEqual(a.log.map(p=>p.delta),[12,10,-280])
assert.deepEqual(a,load(save(a)))
const before=save(start)
for(const arg of ['month:free,free','month:free,free,invalid'])assert.throws(()=>act(start,arg))
const unpaidMagic=act(start,'month:magic,magic,magic')
assert.ok(unpaidMagic.gold>=0,'tuition shortage never goes negative')
assert.ok(unpaidMagic.log.some(p=>p.insufficientTuition),'tuition shortage recorded on log')
assert.equal(save(start),before)
console.log('10 courses, 40 tiers, 160 ordinary comparisons, mixed month and rollback')
