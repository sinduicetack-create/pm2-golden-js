'use strict'
const a=require('node:assert/strict'),C=require('./activities.cjs'),J=require('./journey.cjs')
for(const [pass,illness,trouble,variant] of [[true,100,100,0],[false,29,29,1],[false,29,30,2],[false,30,100,1]])
 a.equal(C.courseClip(pass,illness,trouble),variant)
const variants=require('./activity-variants-oracle.json')
for(const id of Object.keys(C.courseNames).filter(id=>id!=='science')){
 a.equal(variants[id].length,3)
 a.equal(new Set(variants[id].map(r=>JSON.stringify(r.frames))).size,3)
}
let s=J.act(J.act(J.act(J.create('Course'),'health-enable'),'work-enable'),'month:farm,farm,farm')
const clip=[];clip.allDays=true
const before=s
s=J.act(s,'month:theology,free,free',clip)
a.equal(clip.length,9)
a.equal(clip.filter(x=>x.variant===0).length,7)
a.equal(clip.filter(x=>x.variant===2).length,2)
a.deepEqual(s,J.act(before,'month:theology,free,free'))
a.deepEqual(J.load(J.save(s)),s)
