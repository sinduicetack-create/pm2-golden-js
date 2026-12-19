'use strict'
const assert=require('node:assert/strict')
const {initBattlePanel}=require('./battle-panel.cjs')
const {harvestAnitaPanel}=require('./harvest-anita-panel.cjs')
const matrix=require('./player-battle-panel-oracle.json')
for(const x of matrix.cases){
 const c=x.career;const aw=x.effectiveAfter,b=x.effectiveBefore
 const stat=(v,from,to)=>Math.min(999,Math.max(0,v+to.reduce((a,b)=>a+b,0)-from.reduce((a,b)=>a+b,0)))
 const words={...c,'7D37':stat(c['7D37'],b.slice(0,3),aw.slice(0,3)),'7D39':stat(c['7D39'],b.slice(3),aw.slice(3))}
 assert.deepEqual(initBattlePanel({side:'player',words}).transport,x.panel)
}
const date={year:1211,month:10,day:1}
const rivalWords={'8AE5':100,'8AE7':0,'8AE9':100,'8AEB':14,'8AED':6,'8AEF':31,'8AF1':28,'8AF3':0,'8AF5':5}
for(const k of Object.keys(rivalWords))
 for(const value of [0,1,14,50,123,156,999,1000,32767,32768,65535]){
  const w={...rivalWords,[k]:value}
  assert.deepEqual(initBattlePanel({side:'opponent',date,rivalWords:w,opponentId:17}),harvestAnitaPanel(w))
 }
assert.deepEqual(initBattlePanel({side:'opponent',date,rivalWords,opponentId:17}).painted,[100,0,51,33,100])
// Original native #994 opening: cached combat ratings, zero adjusted body penalty.
assert.deepEqual(initBattlePanel({side:'player',words:{'7D23':71,'7DBD':0,'7D27':17,'7D37':21,'7D39':28}}).painted,[71,17,21,28,28])
console.log('PASS opening panel: 112 original player/gear cases, 99 equivalent Anita probes.')
