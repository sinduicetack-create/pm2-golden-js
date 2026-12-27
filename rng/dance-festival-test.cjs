'use strict'
const a=require('node:assert/strict'),C=require('./dance-festival.cjs'),J=require('./journey.cjs')
a.equal(C.danceCostume(46,10,true).tooHeavy,false)
a.equal(C.danceCostume(47,10,false).tooYoung,true)
a.equal(C.danceCostume(47,13,true).tooHeavy,true)
a.deepEqual(C.danceAwards([{entry:2,total:150,artistry:99,grace:51},{entry:1,total:200,artistry:100,grace:100},{entry:3,total:130,artistry:38,grace:92}]),[2,3,1])
let s=J.create('Dance')
for(const k of ['town-z','mystery','grant10','town','clothes','buy46','buy47','back','back'])s=J.act(s,k)
for(let i=0;i<9;i++)s=J.act(s,'month:free,free,free')
for(const k of ['continue','festival-dance'])s=J.act(s,k)
a.throws(()=>J.act(s,'festival-dress:47'),/13/)
for(const k of ['festival-dress:46','festival-dance-back','festival-dress:46','festival-dance-perform'])s=J.act(s,k)
a.deepEqual([s.festivalResult.kind,s.festivalResult.scores.length,s.date.day,s.bag.slice(0,2)],['dance',8,1,[46,47]])
a.deepEqual(J.load(J.save(s)),s)
s=J.act(s,'festival-return-plan')
a.deepEqual(s.date,{year:1210,month:10,day:31})
a.equal(s.queue[0].month,11)
a.equal(s.queue[0].lo,1)
a.equal(s.annual,1)

// The cash and evaluation are unaffected when the prize cannot fit.
for(const [count,enabled,gained] of [[49,true,25],[50,true,0],[49,false,0]]){
 const s={gold:100,socialFestivalBonus:5,temperament:60,bag:Array(count).fill(1),dancePrizeRules:enabled}
 const r=C.settleDance(s,{prize:3000,evaluation:40,item:33})
 a.deepEqual([r.gold,r.socialFestivalBonus,r.temperament,r.bag.length],[3100,45,60+gained,count+(count<50?1:0)])
 a.equal(s.bag.length,count)
}
for(const [start,expected] of [[999,1024],[32742,32767],[32743,0]]){
 const r=C.settleDance({gold:0,temperament:start,dancePrizeRules:true},{prize:3000,evaluation:40,item:33})
 a.equal(r.temperament,expected)
}
