'use strict'
const {tagDraw,compareDay}=require('./rng-call-categories.cjs')
const assert=require('node:assert/strict')
const a={site:'52:10e7',lo:1,hi:3,value:1}
assert.equal(tagDraw(a).category,'presentation')
assert.equal(tagDraw({site:'33:05C8'}).category,'other')
assert.deepEqual(compareDay([{site:'9:18AE'},a],[a]),{status:'match',compared:1,excludedIdle:1})
assert.equal(compareDay([{site:'12:0000'},a],[a]).status,'unknown')
assert.equal(compareDay([a],[]).status,'different')
assert.equal(compareDay([a],[{...a,value:2}]).field,'value')
assert.equal(compareDay([a],[{...a,hi:4}]).field,'hi')
assert.equal(compareDay([{site:a.site}],[a]).field,'lo')
console.log('PASS typed decision tape; exclude only classified idle, reject unknown calls')
