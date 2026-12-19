'use strict'
const assert=require('node:assert/strict')
const {create,act,save,load}=require('./journey.cjs')
const {westExit,beginExpedition}=require('./adventure-motion.cjs')
assert.throws(()=>act(create('QA'),'expedition-west'))
const s=act(create('QA',true),'expedition-west')
assert.equal(s.expedition.region,'west')
assert.deepEqual(load(save(s)),s)
for(const action of ['east-chest:1','east-item:2','east-chest:3','expedition-east','expedition-return:13'])assert.throws(()=>act(s,action))
for(const day of [3,4,12]){
 const back=load(save(act(s,'expedition-return:'+day)))
 assert.equal(back.log.at(-1).region,'west')
 assert.equal(back.log.at(-1).homeDays,12-day)
 assert.equal(back.queue[0].lo,13)
 assert.equal(back.gold,470)
}
const w=beginExpedition('RPGW')
assert.deepEqual([w.cameraX+w.column,w.cameraY+w.row,w.facing],[193,34,2])
for(const [x,y,id] of [[193,63,1],[197,35,2]]){
 for(let n=-1;n<=4;n++){
  assert.equal(westExit(x,y+n),n>=0&&n<=3?id:0)
  assert.equal(westExit(x-1,y+n),0)
 }
}
let trip=s
for(const id of [4,2,3]){
 const key='west-chest:'+id
 trip=act(trip,key)
 assert.throws(()=>act(trip,key))
 assert.throws(()=>act(act(create('QA',true),'expedition-east'),key))
}
const settled=load(save(act(trip,'expedition-return:4')))
assert.equal(settled.gold,2220)
assert.equal(settled.log.at(-1).delta,1750)
assert.throws(()=>act(act(settled,'expedition-west'),'west-chest:2'))
const capped=act({...s,gold:99995},'west-chest:2')
assert.equal(capped.gold,99999)
assert.equal(capped.expedition.loot,4)
