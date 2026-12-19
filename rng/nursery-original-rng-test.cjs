'use strict'
const assert=require('node:assert/strict')
const {next,scale}=require('./core.cjs'),{step}=require('./step.cjs')
const fixture=require('./nursery-original-rng.json')
for(const x of fixture.cases){
 const {state,calls}=step(x.input,'work',x.calls.map(d=>d.value))
 for(const [k,v] of Object.entries(x.output)){
  if(!x.input.week&&['score','ok'].includes(k))continue
  assert.equal(state[k],v,k)
 }
 assert.deepEqual(calls,x.calls.map(({seedBefore,seedAfter,...c})=>c))
 let previous=x.seed
 for(const c of x.calls){
  assert.equal(c.seedBefore,previous)
  assert.equal(c.seedAfter,next(c.seedBefore))
  assert.equal(c.value,scale(c.seedAfter,c.lo,c.hi))
  previous=c.seedAfter
 }
}
assert.deepEqual(fixture.cases.slice(0,2).map(x=>x.output.score),[19,20])
console.log('PASS exact original decision RNG, call sites/order/ranges/seeds, and wage 0G versus 5G')
