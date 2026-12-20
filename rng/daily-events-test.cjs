'use strict'
const a=require('node:assert/strict'),J=require('./journey.cjs'),D=require('./daily-events.cjs')
const {route,tail,challenge}=require('./daily-routes.cjs')
const {s:base}=route()
const replay=s=>a.deepEqual(J.load(J.save(s)),s)
// SHA-256 of the v1 JSON generated on the old checkout, 964e55f.
const legacy='father-talk father-allowance back back surveillance free vacation-mountain vacation-coast free vacation-mountain vacation-coast free vacation-mountain'.split(' ').reduce(J.act,base)
a.equal(require('node:crypto').createHash('sha256').update(J.save(legacy)).digest('hex'),'eb5048f864f0575050c2d2b2b995617baa6a721f3c82b7f3b87d4fc456421c33')
replay(legacy)
const states=tail.reduce((v,k)=>[...v,J.act(v.at(-1)??base,k)],[])
for(const i of [5,6,7,8,15,16,17,18,22,30])replay(states[i])
a.deepEqual(states[6].log.at(-1).dailyEvent,{id:20,roll:8,offer:79,accepted:true})
a.equal(states[8].gold-states[7].gold,79)
a.throws(()=>J.act(states[8],'daily-allow'))
replay(J.act(states[7],'daily-discourage'))
a.deepEqual(states[15].log.at(-1).dailyEvent,{id:23,threshold:0,roll:31,setsFlag:true})
a.deepEqual([states[15].butler,states[17].butler,states[18].log.at(-1).wins,states[20].log.at(-1).wins],[5,3,4,3])
a.deepEqual([states[26].butler,states[30].butler,states[30].daily.since,states[30].gold],[20,20,undefined,10322])
const c=challenge()
replay(c)
a.deepEqual(c.log.flatMap(x=>x.dailyEvent?[x.dailyEvent.id]:[]),[24,56,21])
a.equal(c.log.at(-1).dailyEvent.opponent,12)
a.throws(()=>J.act(c,'daily-continue'))
const queued=J.act(states[0],'month:dance,science')
a.equal(queued.phase,'daily-event');replay(queued)
const next=J.act(queued,'daily-continue')
a.equal(next.phase,'itinerary');replay(J.act(next,'itinerary-next'))
// Directed boundary fixtures, separate from the normal runs above.
const rolls=(...values)=>(lo,hi)=>{const n=values.shift();a.ok(n>=lo&&n<=hi);return n}
for(const [rating,count] of [[200,11],[203,11],[204,12],[224,12],[225,13],[300,13]]){
 const draw=rolls(2,count)
 const e=D.dispatch(structuredClone(states[0]),1,[rating,0,0,0],draw)
 a.equal(e.target,count===13?123:122)
}
for(const [rel,roll,cancel] of [[54,58,true],[54,59,false],[99,100,false]]){
 const s={daily:{amount:79},familyRelation:rel,gold:99990,temperament:1,moral:2}
 D.follow(s,true,rolls(roll,10,20))
 a.equal(s.daily.amount,cancel?0:79)
 a.equal(s.gold,cancel?99990:99999)
 a.equal(s.temperament,cancel?1:0)
}
for(const [early,late,expected] of [[100,99,true],[99,100,false]]){
 const s={daily:{since:{year:1215,month:11}},date:{year:1216,month:2},stamina:early,charm:100,sense:late,butler:6}
 D.refresh(s);D.refresh(s)
 a.equal(!!s.daily.since,expected)
 a.equal(s.butler,expected?4:6)
}

const pending='allowance-outing-enable father-talk father-allowance back back'.split(' ').reduce(J.act,states[0])
const higher=J.act(pending,'dance'),lower=J.act(pending,'job34')
a.equal(higher.log.at(-1).dailyEvent.id,23)
a.equal(higher.parentalAllowanceRebel,true)
a.equal(lower.log.at(-1).dailyEvent.id,52)
a.equal(lower.parentalAllowanceRebel,undefined)
a.equal(lower.gold,pending.gold-500)
replay(higher);replay(lower)
for(const k of ['vacation-coast','vacation-mountain','surveillance'])a.throws(()=>J.act(states[13],k))
