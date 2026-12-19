'use strict'
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{join}=require('node:path')
const {updateMonthlyRivalRatings,copyConfirmedRivalContestWords}=require('./monthly-rival-ratings.cjs')
const rows=require('./fixtures/rival-ratings-projection.json')
assert.equal(rows.length,12)
for(const x of rows){
 const js=updateMonthlyRivalRatings(x.players,x.rolls)
 assert.deepEqual(js,x.rated)
 assert.deepEqual(copyConfirmedRivalContestWords(js),x.handoff)
}
console.log('PASS: 120 original-arithmetic rated words and 24 proven contest handoffs; not contest outcome.')
