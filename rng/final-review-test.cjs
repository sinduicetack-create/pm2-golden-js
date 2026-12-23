'use strict'
const a=require('node:assert/strict'),R=require('./final-review.cjs'),J=require('./journey.cjs')
a.equal(R.creditRows.length,46)
a.deepEqual([R.creditRows[0],R.creditRows.at(-1)],[{text:0x11c5,gap:4,y:337},{text:0x18ce,gap:0,y:1939}])
a.deepEqual(R.creditPan,{x:32,y:204,width:320,height:284,sourceX:160,sourceY:98,step:2,ticksPerStep:6,lastY:1784})
a.equal(R.creditRows.every((x,i)=>i===0||x.y===R.creditRows[i-1].y+18*(1+R.creditRows[i-1].gap)),true)
let s=J.create('Test')
a.throws(()=>R.recapValues(s))
for(let i=0;i<350&&!(s.age===18&&s.monthClosed);i++){
 if(s.phase==='announcement'){s=J.act(s,'continue');s=J.act(s,'skip')}
 s=J.act(s,'farm')
}
s=J.act(s,'adulthood')
const before=J.save(s),v=R.recapValues(s)
a.equal(v.length,16)
a.deepEqual(v[0],{text:0x4d0,value:s.stamina})
a.equal(J.save(s),before)

const result=R.recapAssessment(s)
a.equal(result.total,result.base+result.occupation+result.resultVariant+result.single+result.marriage)
const base={stats:[80,80,80,80,200,30,80,80],sin:0,careerScore:100,variant:2,partner:0,moral:30,charm:200}
a.deepEqual(R.originalReviewScore(base),{total:328,base:88,occupation:100,resultVariant:100,single:40,marriage:0,rank:0x10bc})
a.equal(R.originalReviewScore({...base,partner:1}).total,488)
a.deepEqual([49,50,399,400,699,700,999,1000].map(R.scoreRank),[0x10db,0x10bc,0x10bc,0x1097,0x1097,0x1074,0x1074,0x104b])
