'use strict'
const a=require('node:assert/strict'),{openingProfile:f,openingMonthLength:length}=require('./opening-profile.cjs')
a.equal(length(2),29)
a.throws(()=>f(2,30))
a.throws(()=>f(13,1))
const seen=new Set()
for(let m=1;m<=12;m++)for(let d=1;d<=length(m);d++){
 const r=f(m,d)
 a.equal(r.face,187+r.planet);a.equal(r.name,0x25a2+24*r.planet)
 a.equal(r.lines.length,8);seen.add(r.planet)
}
a.equal(seen.size,10)
a.deepEqual([f(1,2).style,f(6,22).style,f(11,23).style],[1,2,3])

const J=require('./journey.cjs')
const {nextDate,monthlyPeriods}=require('./calendar.cjs')
a.equal(J.campaignMonthLength(2),28)
a.throws(()=>J.create('QA',false,'O',2,29))
a.throws(()=>J.create('QA',false,'O',13,1))
a.deepEqual(J.create('QA',false,'A',1,2),J.create('QA'))
for(let m=1;m<=12;m++)for(let d=1;d<=J.campaignMonthLength(m);d++){
 const s=J.create('QA',false,'O',m,d)
 a.deepEqual([s.date,s.birth,s.age,s.planet,s.gold],[{year:1210,month:m,day:d},{year:1200,month:m,day:d},10,f(m,d).planet,500])
 a.deepEqual(s.queue,monthlyPeriods(nextDate(s.date)))
 a.deepEqual(J.load(J.save(s)),s)
}
const start=J.create('QA',false,'O',5,21),after=J.act(start,'free')
a.deepEqual(J.load(J.save(after)),after)
a.throws(()=>J.load(J.save({...after,birth:{...after.birth,day:20}})))
