'use strict'
const a=require('node:assert/strict')
const {forestDispatch,forestSignal,forestPickup,forestGold,forestTerrain,forestPool}=require('./forest-events.cjs')
const input={light:0,encounter:-1,steps:80,sense:400,x:4,y:62,areaFlag:0,phase:1}
function run(overrides,...rolls){
 const r=forestDispatch({...input,...overrides},max=>{
  const v=rolls.shift()
  a(v>=1&&v<=max)
  return v
 })
 a.equal(rolls.length,0)
 return r
}
a.deepEqual(run({light:-1}),{branch:'light',code:2,steps:80})
for(const [i,name] of ['terrain','light','menu'].entries())a.equal(run({},i+1).branch,name)
a.deepEqual(run({},4,40,50),{branch:'pickup',timer:true,delay:64,code:4,steps:80,item:0,gold:50})
a.equal(run({},99,1,9).branch,'enemy:9')
a.equal(run({phase:4},1080).branch,'light')
a.equal(run({x:62,y:46},5,2,5).branch,'event:12')
a.equal(run({blocked:true,secondaryBlocked:true},5).branch,'light')
a.deepEqual(forestPool(162,85,0),[9,8,13,12])
a.deepEqual(forestPool(162,85,-1),[9,13])
a.equal(run({encounter:0,steps:79}).steps,79)
a.equal(run({encounter:0},20,39).item,16)
a.equal(run({encounter:0},21).steps,0)
for(const [sense,t] of [[49,0],[50,4],[150,6],[250,10],[400,20]]){
 for(let i=1;i<=100;i++)a.equal(forestSignal(0,0,80,sense,()=>i).code,i<=t?4:0)
}
a.deepEqual([1,4,5,9,10,19,20,39,40,100].map(forestPickup),[26,26,42,42,17,17,16,16,0,0])
a.equal(forestGold(99980,50),99999)
a.equal(forestGold(65535,1),65536)
a.equal(forestTerrain(1,62),'020B')
a.equal(forestTerrain(2,62),'1639')
const {forestPassage,forestChest}=require('./forest-events.cjs')
a.deepEqual(forestPassage(112,34),[110,3,13,8])
a.deepEqual(forestPassage(53,49),[64,9,12,15])
a.equal(forestPassage(111,34),null)
a.equal(forestChest(110,55,0,0,-1,[]),1)
a.equal(forestChest(110,55,0,0,-1,[1]),0)
a.equal(forestChest(71,21,2,-1,0,[]),0)
a.equal(forestChest(71,21,0,0,-1,[]),3)

const {forestRoute}=require('./forest-events.cjs')
a.deepEqual(forestRoute('enemy',1),[0x88,50,0x13e,1])
a.deepEqual(forestRoute('event',7),[0xaa,80,0x618,null])
a.deepEqual(forestRoute('event',8),[0x98,51,0x207,8])
a.deepEqual(forestRoute('story',31),[0x1c,72,0xb34,null])
a.throws(()=>forestRoute('enemy',10))

const {encounterChoice}=require('./forest-events.cjs')
for(let id=1;id<=9;id++){
 for(const phase of [1,2,3,4]){
  for(let roll=1;roll<=3;roll++){
   const talk=encounterChoice(id,phase,0,roll)
   a.equal(talk.intro,[1,4].includes(phase)?0:1)
   a.equal(talk.reply,roll+1)
   a.equal(talk.exit,0x56)
   a.equal(encounterChoice(id,phase,1,roll).reply,id===2?5:roll+4)
   a.equal(encounterChoice(id,phase,2,roll).exit,null)
  }
 }
}
a.throws(()=>encounterChoice(10,1,0,1))
a.throws(()=>encounterChoice(1,1,0,0))

for(const balance of [-2650,-50,-49,-1,0,1,99949,99998,99999])
 for(const amount of [1,25,50])a.equal(forestGold(balance,amount),Math.min(99999,balance+amount))
for(const amount of [0,-1,1.5,51])a.throws(()=>forestGold(-20,amount))
for(const balance of [-2147483649,100000,NaN])a.throws(()=>forestGold(balance,10))
