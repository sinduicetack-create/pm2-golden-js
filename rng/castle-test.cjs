'use strict'
const assert=require('node:assert/strict'),J=require('./journey.cjs'),{castleGuard}=require('./castle.cjs')
for(const [m,t,r,result,gain] of [[9,15,0,'refused',0],[10,15,0,'talked',3],[20,4,0,'talked',0],[20,76,0,'talked',15],[20,999,29,'talked',1],[20,999,30,'full',0]])
 assert.deepEqual(castleGuard(m,t,r),{result,gain})
let s=J.create('Test')
for(let i=0;i<11;i++){
 s=J.act(J.act(s,'castle'),'castle-guard')
 assert.equal(J.sceneTrack(s),'G09')
 assert.equal(s.guardRelationship,Math.min((i+1)*3,30))
 assert.equal(s.castleVisit.result,i===10?'full':'talked')
 assert.equal(J.save(J.load(J.save(s))),J.save(s))
 s=J.act(s,'back')
}
assert.equal(s.date.day,2)
assert.equal(J.sceneTrack(s),'G07')
console.log('Guard gain, cap, free return and replay checked')

const {castleVisitors,castleAudience}=require('./castle.cjs')
const roles=Object.keys(castleVisitors)
assert.equal(roles.length,7)
for(const key of roles){
 const ref=castleVisitors[key]
 assert.deepEqual(castleAudience(key,ref.manners-1,999,0),{result:'refused',gain:0})
 assert.deepEqual(castleAudience(key,ref.manners,999,ref.cap-1),{result:'talked',gain:1})
 assert.deepEqual(castleAudience(key,ref.manners,999,ref.cap),{result:'full',gain:0})
 const state=J.act(J.act(J.create('Test'),'castle'),'castle-'+key)
 assert.equal(J.save(J.load(J.save(state))),J.save(state))
}

const {knightAudience,castleDateRoster}=require('./castle.cjs')
assert.deepEqual(knightAudience(39,15),{result:'refused',sense:0,socialCost:0})
assert.deepEqual(knightAudience(40,5),{result:'talked',sense:15,socialCost:5})
assert.deepEqual(knightAudience(40,99),{result:'talked',sense:15,socialCost:15})
assert.deepEqual(castleDateRoster({month:1,day:31},2),{jester:true,officer:true})
assert.deepEqual(castleDateRoster({month:1,day:31},3),{jester:false,officer:true})
assert.deepEqual(castleDateRoster({month:2,day:1},3),{jester:false,officer:false})

let y=J.create('Test')
assert.throws(()=>J.act(J.act(y,'castle'),'castle-officer'))
y=J.act(y,'month:free,free,free')
y=['castle','castle-officer','officer-accept','back','castle','castle-officer','officer-decline'].reduce((state,action)=>J.act(state,action),y)
assert.equal(y.officerVisits,2)
assert.equal(y.officerRelation,12)
assert.equal(y.jesterHomeVisits,undefined)
assert.equal(J.save(J.load(J.save(y))),J.save(y))

const {jesterHomeGate}=require('./castle.cjs')
for(const [knights,visits,expected] of [[6,0,false],[7,0,true],[13,1,false],[14,1,true],[20,2,false],[21,2,true],[40,3,false]])
 assert.equal(jesterHomeGate(knights,visits),expected)
let k=J.act(J.create('Test'),'month:free,free,free')
for(const n of [1,2,3]){
 k.knightAudiences=n*7
 k=J.act(k,'month:free,free,free')
 assert.equal(k.phase,'jester-home')
 assert.equal(k.jesterHomeVisits,n)
 k=J.act(k,'jester-continue')
 assert.equal(k.phase,'plan')
 assert(J.castleDateRoster(k.date,k.jesterHomeVisits).jester===(n<3))
}
assert.deepEqual(k.bag,[38])
