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
const {spoils,hitResult}=require('./forest-attack-study.cjs')
for(const route of ['win','retreat']){
 assert.deepEqual(spoils(5,route,99998,49,0,25),{amount:499,gold:99999,item:19,draws:1})
 assert.equal(spoils(5,route,0,50,1001,25).item,0)
 assert.equal(spoils(9,route,0,49,1,26).item,0)
 assert.equal(spoils(9,route,0,49,1,25).item,17)
 assert.deepEqual(spoils(1,route,0,49,51),{amount:100,gold:100,item:0,draws:0})
}
assert.throws(()=>spoils(5,'win',1,49,1))
assert.throws(()=>spoils(1,'lose',1,49,1))
const noDraw=()=>assert.fail('unexpected draw')
assert.deepEqual(hitResult('opponent',1,5,1,50,noDraw),{hp:0,resolve:5,status:1,draws:0})
assert.equal(hitResult('player',10,5,11,50,noDraw).status,2)
assert.equal(hitResult('player',10,5,5,50,n=>n===30?10:50).status,3)
assert.equal(hitResult('player',10,5,5,50,n=>n===30?10:51).status,0)
assert.equal(hitResult('opponent',10,5,5,50,()=>10).status,4)
assert.equal(hitResult('opponent',10,5,5,50,()=>11).status,0)

// Opponent 3's preselected gold cannot shift later draws or reroll at retreat.
const {opponent,startTrial}=require('./forest-attack-study.cjs')
const calls=[]
assert.equal(opponent(3,n=>{calls.push(n);return 1}).amount,19)
assert.deepEqual(calls,[82,32])
calls.length=0
const retreat=startTrial(3,{},{moral:20,faith:15,gold:100},n=>{calls.push(n);return n===100?41:n})
assert.deepEqual(calls,[82,32,100])
assert.equal(retreat.reward.gold,150)

const {runTrialRound}=require('./forest-attack-study.cjs')
const t={id:1,turn:19,status:0,hero:{hp:30,mp:10,resolve:40,skill:0,magic:0,power:20,critical:0},
 foe:{hp:20,resolve:40,skill:0,magic:0,attack:0,critical:0,escape:100}}
const trace=[]
const result=runTrialRound(t,'spell',n=>{trace.push(n);return 1})
assert.deepEqual(trace,[1,1,100,100,1,1,100])
assert.deepEqual([result.turn,result.status,result.hero.hp,result.hero.mp,result.foe.hp],[20,4,30,0,20])
assert.equal(t.hero.mp,10)
const win={...t,hero:{...t.hero,skill:10,attack:30},foe:{...t.foe,defence:0}}
const decisive=runTrialRound(win,'attack',()=>1)
assert.deepEqual([decisive.turn,decisive.status,decisive.foe.hp,decisive.log.length],[19,1,0,1])

const {aftermath}=require('./forest-attack-study.cjs')
assert.deepEqual(aftermath(0,5,1,97,49,400,100,()=>25),{eventCode:0x56,butler:97,gold:500,item:19})
assert.deepEqual(aftermath(1,9,4,99,50,100,100,()=>25),{eventCode:0x57,butler:99,gold:200,item:0})
assert.deepEqual(aftermath(0,5,2,99,49,400,100,noDraw),{eventCode:0xad,butler:100,gold:100,item:0})
assert.deepEqual(aftermath(3,9,3,97,49,400,100,noDraw),{eventCode:0x59,butler:97,gold:100,item:0})
