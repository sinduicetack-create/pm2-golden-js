'use strict'
const assert=require('node:assert/strict')
const {create,act,load,save}=require('./journey.cjs')
for(const region of ['south','north']){
 const a='expedition-'+region
 assert.throws(()=>act(create('QA'),a))
 const s=act(create('QA',true),a)
 assert.deepEqual(load(save(s)),s)
 for(const bad of ['east-item:2','east-chest:1','west-chest:2','west-pay','west-item:1','expedition-east','expedition-return:13'])
  assert.throws(()=>act(s,bad))
 for(const day of [3,5,12]){
  const back=load(save(act(s,'expedition-return:'+day)))
  assert.equal(back.log.at(-1).region,region)
  assert.equal(back.log.at(-1).homeDays,12-day)
  assert.equal(back.queue[0].lo,13)
  assert.equal(back.gold,470)
 }
}
