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
