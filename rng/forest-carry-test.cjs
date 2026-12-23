'use strict'
const a=require('node:assert/strict'),J=require('./journey.cjs'),{forestCarry,carryValues}=require('./forest-carry.cjs')
for(const [key,values] of Object.entries(carryValues)){
 const id=Number(key),s={trailCarryRules:true,stamina:60,stress:4,bag:[2]}
 const before={...s}
 a.equal(forestCarry(s,id,4000),true)
 for(const [name,delta] of values)a.equal(s[name],Math.max(0,(before[name]??0)+delta))
 a.deepEqual(s.bag,[2,id])
}
const full={trailCarryRules:true,bag:Array(50).fill(16),charm:20}
a.equal(forestCarry(full,42,4000),false);a.equal(full.charm,20)
for(const id of [26,42]){
 let s=J.act(J.act(J.create('Loot'),'trail-carry-enable'),'expedition-south')
 const before=s
 s=J.act(s,'south-find:'+s.date.day+':i'+id)
 a.deepEqual(s.bag,[id])
 a.equal(id===26?s.defenseHidden:s.charm,id===26?(before.defenseHidden??0)+3:before.charm+10)
 a.deepEqual(J.load(J.save(s)),s)
}
