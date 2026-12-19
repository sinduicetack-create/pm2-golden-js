'use strict'
const assert=require('node:assert/strict')
const evidence=require('./REGRESSION-SCOPE.json')
const close=require('./month-close-oracle.json')
assert.equal(evidence.fixtures[0].covers.monthEndCleanup,false)
assert.equal(evidence.fixtures[1].covers.monthEndCleanup,false)
assert.equal(close.boundary.length,72)
for(const row of close.boundary){
 const a=row.after,b=row.before
 const f=b.fatigue+2, m=b.moral+3
 const v=Math.max(0,Math.min(100,f-Math.max(m,b.faith)))
 assert.equal(a['7D2D'],m)
 assert.equal(a['7DBF'],v)
 assert.equal(a['7DD7'],Number(v>=10))
 assert.equal(a['8B97'],Number(v>=90))
}
assert.deepEqual(close.clamps.slice(0,4).map(c=>c.afterBlood[0]),[0,0,0,1])
assert.deepEqual(close.clamps.slice(-3).map(c=>c.afterBlood),[[1000,1001,13],[999,38,1000],[1000,38,1001]])
assert.deepEqual(close.clamps.slice(-3).map(c=>c.afterGenericClamp),[[999,999,13],[999,38,999],[999,38,999]])
console.log('PASS 72 original state-threshold observations and 7 clamp cases')
