'use strict'
const assert=require('node:assert/strict')
const {harvestAnitaPanel}=require('./harvest-anita-panel.cjs')
const native=require('./harvest-anita-panel-oracle.json')
assert.equal(native.rows.length,100)
for(const [i,row] of native.rows.entries()){
 const expected={labels:native.labels,transport:row.transport,painted:row.painted,decimal:row.decimal}
 assert.deepEqual(harvestAnitaPanel(row.raw),expected,'fixture '+i)
}
console.log('PASS: 100 original Anita panel fixtures match JS, including 16-bit wrap and digit cap.')
