'use strict'
const assert=require('node:assert/strict')
const {startPhysique,growPhysique,frameBody,appearance}=require('./physique.cjs')
const j=require('./journey.cjs')
let rolls=[5,1,2]
const base=startPhysique((lo,hi)=>{const v=rolls.shift();assert(v>=lo&&v<=hi);return v})
assert.deepEqual(base,{height:14000,weight:3300,bust:7000,hip:7280,waist:5000,bustTrack:1,hipTrack:2})
assert.equal(frameBody({height:14000,weight:3599},10),'medium')
assert.equal(frameBody({height:14000,weight:3600},10),'heavy')
for(const [age,height,weight] of [[15,14014,3319],[16,14003,3305]]){
 const out=growPhysique(base,age,()=>1)
 assert.equal(out.height,height);assert.equal(out.weight,weight)
}
assert.equal(appearance({months:24,age:12,flag90:true}).pose,'delinquent')
assert.equal(appearance({months:24,age:12,flag90:true,preparedBodyBurdenWord:90}).pose,'sick')
let s=j.create('Joy'),first=j.appearance(s)
for(let i=0;i<26;i++){
 if(s.phase==='announcement')s=['continue','skip'].reduce(j.act,s)
 const loaded=j.load(j.save(s))
 assert.deepEqual(j.appearance(s),j.appearance(loaded))
 s=j.act(loaded,'month:farm,free,free')
}
assert(j.appearance(s).height>first.height)
assert(j.appearance(s).weight>first.weight)
assert.notEqual(j.appearance(s).form,first.form)
