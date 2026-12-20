'use strict'
const assert=require('node:assert/strict')
const {create,act,load,save}=require('./journey.cjs')
const {regionalSecondaryPool,regionalEncounterPriority}=require('./regional-secondary-pools.cjs')
const {supportsSecondary,dropFor,secondaryDropEffect}=require('./secondary-registry.cjs')
const {event1Settlement}=require('./secondary-settlement.cjs')
// These are original feet coordinates; the helper does not move a real player.
const fixtures=[[8,50,10,2,null],[9,42,10,1,null],[10,120,48,3,[16,15]],[11,50,10,3,[27,15]],[12,65,43,4,null]]
for(const [id,x,y,slot,drop] of fixtures){
 const ctx={area:0,x,y,areaFlag:0,signal:75,phase:1}
 const pool=regionalSecondaryPool('east',ctx)
 const ranges=[]
 assert.equal(regionalEncounterPriority('east',ctx,max=>{ranges.push(max);return ranges.length===1?2:slot}).id,id)
 assert.deepEqual(ranges,[2,pool.length])
 assert(supportsSecondary('east',id))
 assert.deepEqual(dropFor(id),drop)
 const raw=create('East QA')
 const entered=act(raw,'expedition-east')
 const day=entered.date.day
 const prompt=act(entered,'east-special-open:'+day+':'+id)
 assert.equal(prompt.expedition.secondary.event,id)
 assert.deepEqual(load(save(prompt)),prompt)
 let after=act(prompt,'east-special-choice:0')
 assert.equal(after.expedition.battle.specialEvent,id)
 assert.deepEqual(load(save(after)),after)
 for(let i=0;i<20&&after.phase==='expedition-combat';i++)after=act(after,'forest-hit')
 assert.notEqual(after.phase,'expedition-combat')
 assert.ok([1,2,3,4].includes(after.expedition.lastBattle.status))
 assert.deepEqual(load(save(after)),after)
 // This is a simulated settlement, not a claim every natural fight was won.
 for(const bag of [49,50]){
  let rolls=0
  const result=event1Settlement({event:id,status:1,reward:55,gold:99990,sin:3,wins:2,butler:9,bag},n=>{assert.equal(n,100);rolls++;return 1})
  assert.deepEqual(result,{gold:99999,sin:6,wins:3,butler:9,item:drop&&bag===49?drop[0]:0,returnHome:false})
  assert.equal(rolls,Number(!!drop))
 }
 assert.equal(secondaryDropEffect(id),id===11?4000:0)
}
const ctx={signal:75,phase:1,area:0,x:65,y:43}
const forbidden=()=>{throw Error('unexpected RNG')}
for(const [signal,kind] of [[0,'none'],[1,'terrain'],[3,'menu'],[4,'pickup']]){
 assert.deepEqual(regionalEncounterPriority('east',{...ctx,signal},forbidden,{fixed:forbidden,ordinary:forbidden}),{kind,id:0})
}
assert.deepEqual(regionalEncounterPriority('east',{...ctx,signal:2,phase:4},forbidden,{fixed:()=>29}),{kind:'fixed',id:29})
assert.deepEqual(regionalEncounterPriority('east',{...ctx,blocked:true,secondaryBlocked:true},forbidden),{kind:'clock',id:0})
let bounds=[]
assert.deepEqual(regionalEncounterPriority('east',ctx,max=>{bounds.push(max);return 1},{ordinary:(arg,draw)=>draw(9)}),{kind:'enemy',id:1})
assert.deepEqual(bounds,[2,9])
bounds=[]
assert.deepEqual(regionalEncounterPriority('east',ctx,max=>{bounds.push(max);return 1},{ordinary:(arg,draw)=>{draw(9);return 0}}),{kind:'secondary',id:9})
assert.deepEqual(bounds,[2,9,4])
console.log('All five East candidate actions, save/replay, projected settlement, and main RNG precedence matched.')
