'use strict'
const {act,create,save,load}=require('./journey.cjs'),assert=require('node:assert/strict')
for(const mode of ['normal','lab','skip']){
 let s=create('試',mode==='lab')
 for(let i=0;i<27;i++)s=act(s,['nursery','farm','science'][i]||'free')
 assert.equal(s.phase,'announcement')
 assert.equal(s.date.day,30)
 assert.equal(s.months,9)
 s=act(load(save(s)),'continue')
 if(mode==='skip'){
  s=act(s,'skip')
  for(let i=0;i<3;i++)s=act(s,'free')
  assert.equal(s.awards.length,0)
 }else{
  s=act(s,'enter')
  assert.equal(s.date.day,1)
  while(s.phase==='battle'){
   assert.deepEqual(load(save(s)),s)
   s=act(s,'hit')
  }
  assert.equal(s.awards[0].wins,mode==='lab'?4:0)
  assert.deepEqual(s.awards[0].stages.map(x=>x.length),[8,4,2,1])
  const older=JSON.parse(save(s))
  for(const key of ['champion','runnerUp','bouts'])delete older.state.awards[0][key]
  assert.deepEqual(load(JSON.stringify(older)),s)
  const corrupted=JSON.parse(save(s))
  corrupted.state.awards[0].bouts[0].bonus++
  assert.throws(()=>load(JSON.stringify(corrupted)))
  const incomplete=JSON.parse(save(s))
  delete incomplete.state.awards[0].bouts
  assert.throws(()=>load(JSON.stringify(incomplete)))
  const gold=s.gold
  s=act(load(save(s)),'return')
  assert.equal(s.gold,gold)
  assert.throws(()=>act(s,'return'))
 }
 assert.equal(s.annual,1);assert.equal(s.months,10)
 assert.equal(s.date.day,31);assert.equal(s.date.month,10)
 assert.deepEqual(load(save(s)),s)
 for(const f of [x=>x.state.gold++,x=>x.version++,x=>x.state.seed++,x=>x.state.history.push('return')]){
  const doc=JSON.parse(save(s));f(doc);assert.throws(()=>load(JSON.stringify(doc)))
 }
 assert.equal(act(s,'free').date.month,11)
 console.log(mode,s.gold,s.seed,s.annual)
}
