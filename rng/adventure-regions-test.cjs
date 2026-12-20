'use strict'
const assert=require('node:assert/strict')
const {create,act,load,save}=require('./journey.cjs')
for(const region of ['south','north']){
 const a='expedition-'+region
 assert.equal(act(create('QA'),a).expedition.region,region)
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

const {northLink,regionalExit,expeditionTerrainStep}=require('./adventure-motion.cjs')
for(const args of [[4,127,2],[4,132,2],[5,131,95],[6,16,102],[5,16,3],[3,14,2]])assert.equal(northLink(...args),null)
assert.equal(regionalExit(5,101,78),null)
assert.equal(regionalExit(3,64,2),null)
assert.equal(regionalExit(4,101,78).dy,-1)
assert.equal(regionalExit(4,64,76).dy,-2)
const landing=northLink(5,130,95)
assert.equal(landing.region,'RPGN1')
const blocked=expeditionTerrainStep(landing,'north',new Uint8Array(160*80).fill(1))
assert.equal(blocked.dy,0)
assert.equal(blocked.state.row,0)
assert.equal(northLink(5,16,2).region,'RPGN3')
assert.equal(northLink(6,16,103).region,'RPGN2')

const {northApproach,northRetreat}=require('./adventure-motion.cjs')
for(const x of [16,17]){
 assert.equal(northApproach(6,x,69),'guardian')
 assert.equal(northApproach(6,x,94),'path')
 assert.equal(northApproach(5,x,69),null)
}
assert.equal(northApproach(6,18,69),null)
assert.equal(northApproach(6,17,23),null)
assert.deepEqual(northRetreat(),northLink(6,16,103))


// South-specific rewards respect regional provenance and survive a full return.
{
 const j=require('./journey.cjs')
 let s=j.act(j.create('QA',true),'expedition-south')
 assert.throws(()=>j.act(s,'west-chest:1'))
 assert.throws(()=>j.act(s,'east-chest:1'))
 assert.throws(()=>j.act({...s,bag:Array(50).fill(1)},'south-chest:2'))
 for(const id of [1,2,3]){
  s=j.act(s,'south-chest:'+id)
  assert.throws(()=>j.act(s,'south-chest:'+id))
 }
 assert.deepEqual([s.gold,s.bag],[770,[26,42]])
 s=j.act(s,'expedition-return:3')
 s=j.load(j.save(s))
 assert.equal(s.log.at(-1).delta,300)
 assert.deepEqual(s.southChests,[1,2,3])
 assert.throws(()=>j.act(j.act(s,'expedition-south'),'south-chest:2'))
}
