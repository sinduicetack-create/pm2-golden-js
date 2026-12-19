'use strict'
const assert=require('node:assert/strict')
const {attackGate}=require('./forest-attack-study.cjs')
for(const [id,bound] of [[1,100],[2,100],[3,40],[4,99],[5,50],[6,55],[7,100],[8,100],[9,100]]){
 for(let roll=1;roll<=100;roll++){
  const result=attackGate(id,roll,14,11,9,3,0)
  assert.deepEqual(result,{branch:roll<=bound?'fight':'flee',morality:0,faith:1,sin:29,count:4})
 }
}
assert.equal(attackGate(4,100,0,0,0,0,1).branch,'fight')
assert.throws(()=>attackGate(4,100,0,0,0,0,52))
assert.throws(()=>attackGate(1,0,0,0,0,0,0))
