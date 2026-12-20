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
