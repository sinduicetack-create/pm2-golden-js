'use strict'
const assert=require('node:assert/strict')
const j=require('./journey.cjs')
const original=j.create('Joy')
const cues=[]
const result=j.act(original,'science',cues)
assert.deepEqual(result,j.act(original,'science'))
assert.equal(cues.length,1)
assert.equal(cues[0].kind,'science')
assert.equal(cues[0].rolls.length,5)
assert.deepEqual(j.load(j.save(result)),result)
const zero=[]
j.act(original,'free',zero)
assert.deepEqual(zero,[])
