'use strict'
const a=require('node:assert/strict'),A=require('./art-festival.cjs'),J=require('./journey.cjs')
a.equal(A.readyPainting(3,100),undefined)
a.deepEqual(A.readyPainting(8,90,{grade:3,score:80}),{grade:3,score:80})
a.deepEqual(A.readyPainting(8,93,{grade:3,score:80}),{grade:4,score:93})
const r=A.artContest({artwork:{score:100}},(lo)=>lo)
a.deepEqual([r.place,r.prize,r.evaluation,r.item],[1,4000,30,35])
let s=J.create('Art')
for(const k of ['festival-art-enable','town-z','mystery','grant10'])s=J.act(s,k)
for(let m=0;m<9;m++)s=J.act(s,m<4?'month:free,painting,free':'month:free,free,free')
a.ok(s.artwork)
for(const k of ['continue','festival-art','festival-show-art'])s=J.act(s,k)
a.equal(s.festivalResult.kind,'art')
s=J.act(s,'festival-return-plan')
a.deepEqual([s.date.month,s.date.day,s.queue[0].month],[10,31,11])
a.deepEqual(J.load(J.save(s)),s)

for(const [enabled,n,artHidden] of [[true,0,105],[true,49,105],[true,50,55],[false,0,55]]){
 const state={gold:500,socialFestivalBonus:4,artHidden:55,festivalPrizeRules:enabled,bag:Array(n).fill(16)}
 const settled=A.settleArt(state,r)
 a.deepEqual([settled.artHidden,settled.gold,settled.socialFestivalBonus,settled.bag.length],
  [artHidden,4500,34,Math.min(50,n+1)])
}
