'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {fighterForNpc,simulateNpcBout}=require('./martial-npc-battle.cjs')
const {openBracket,stagePairs,recordStage}=require('./martial-full-bracket.cjs')
const file=process.argv[2]??path.join(__dirname,'fixtures','martial-npc-tournament.json')
const data=JSON.parse(fs.readFileSync(file,'utf8'))
const keys=Array.from({length:18},(_,i)=>(0x8ae5+i*2).toString(16).toUpperCase())
let fights=0,draws=0,resultCounts=[0,0,0,0]
for(const [i,row] of data.rows.entries()){
 const [before,route,loss,lc,pc,rwords,wantSlots,wantOpen,stages,champion,runnerUp,endSeed]=row
 const raw=Object.fromEntries(keys.map((k,j)=>[k,rwords[j]]))
 const open=openBracket(before,route)
 assert.deepEqual(open.slots,wantSlots)
 assert.equal(open.state,wantOpen)
 let [entrants,seed,crit]=[open.slots,open.state,lc],placement
 for(const [j,pairs] of stages.entries()){
  assert.deepEqual(stagePairs(entrants),pairs.map(x=>x.slice(0,2)),JSON.stringify({i,j,seed}))
  const winners=pairs.map(record=>{
   const [left,right,win,result,start,end,count,...final]=record
   if(left===1||right===1){crit=pc;return record[win-1]}
   assert.equal(seed,start)
   const a=fighterForNpc(left,raw),b=fighterForNpc(right,raw)
   const actual=simulateNpcBout({left:a,right:b,seed,leftCritScratch:crit})
   const expected=[result,win,end,count,final]
   assert.deepEqual([actual.result,actual.winnerSide,actual.seed,actual.drawCount,actual.final.flat()],expected,JSON.stringify({i,j,a,b,record,crit}))
   fights++;draws+=actual.drawCount;resultCounts[actual.result-1]++
   seed=actual.seed
   return actual.winnerId
  })
  const advanced=recordStage(entrants,winners)
  entrants=advanced.nextEntrants
  placement=advanced.placement
 }
 assert.equal(seed,endSeed)
 assert.deepEqual(placement,{champion,runnerUp})
}
assert.equal(fights,data.npcFights);assert.equal(draws,data.npcRngCalls)
console.log(JSON.stringify({tournaments:data.rows.length,fights,npcRandomDraws:draws,
 winnerReasons:{leftHP:resultCounts[0],rightHP:resultCounts[1],rightWill:resultCounts[2],leftWill:resultCounts[3]}},null,2))
