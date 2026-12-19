'use strict'
const assert=require('node:assert/strict')
const {initializeHarvestOpponent:initialize}=require('./harvest-initialize.cjs')
const oracle=require('./festival-opponent-routing-oracle.json')
const date={year:1211,month:10,day:1},ratingAsOf={year:1211,month:9,day:30}
for(const r of oracle.player)for(const v of r.variants){
 const dyn=r.id>=17
 const rivalWords=Object.fromEntries(v.reads.map(([,off],i)=>[off.toString(16).toUpperCase(),v.results[i+(i>=6)]]))
 const ans=initialize({date,opponentId:r.id,rivalWords,ratingAsOf})
 assert.deepEqual(Object.values(ans.combatWords),v.results)
 assert.equal(ans.source.kind,dyn?'current-rival-words':'fixed-entry')
 if(dyn)assert.deepEqual(ans.source.ratingAsOf,ratingAsOf)
}
assert.throws(()=>initialize({date,opponentId:17,rivalWords:{'8AEB':123,'8AED':156}}),/missing/)
assert.throws(()=>initialize({date:{...date,month:9},opponentId:17}),/October/)
console.log('PASS 34 original player-side fighter initializers; fixed and current-rival paths kept distinct.')
