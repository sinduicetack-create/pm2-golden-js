'use strict'
const assert=require('node:assert/strict')
const {compare}=require('./trace-compare.cjs')
assert.equal(compare([],[],['gold']).status,'incomplete')
const base={year:1210,month:5,day:17,phase:'castle',gold:500}
const step={...base,day:18,phase:'end-of-day',gold:470}
assert.deepEqual(compare([base,step],[base,step],['gold']),{status:'match',compared:2})
const delta=compare([base,step],[base,{...step,gold:460}],['gold'])
assert.deepEqual(delta,{status:'different',compared:1,index:1,at:{year:1210,month:5,day:18,phase:'end-of-day'},field:'gold',original:470,js:460,previous:{original:base,js:base}})
assert.equal(compare([base,step],[base],['gold']).missing,'JS')
assert.equal(compare([base],[{...base,phase:'before-cost'}],['gold']).field,'phase')
assert.equal(compare([base],[base],['draws']).status,'incomplete')
console.log('PASS stable checkpoints, earliest mismatch, missing RNG rejection')
