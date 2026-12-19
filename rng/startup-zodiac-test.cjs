'use strict'
const assert=require('node:assert/strict')
const {starterProfile}=require('./startup-zodiac.cjs')
const {start}=require('./web-nursery.cjs')
const original=require('./startup-zodiac.json')
for(const sample of [...original.nativeConfirmed,...Object.values(original.cases)]){
 assert.deepEqual(starterProfile(...sample.birth),{...sample.traits,sign:sample.sign,planet:sample.planet})
}
assert.equal(starterProfile(5,20).sign,1)
assert.equal(starterProfile(5,21).sign,2)
assert.equal(starterProfile(6,21).sign,2)
assert.equal(starterProfile(6,22).sign,3)
assert.throws(()=>starterProfile(6,31))
const config={parent:'A',daughter:'YB',parentAge:24,parentMonth:12,parentDay:16,birthMonth:5,birthDay:21,blood:'O'}
const base=start(config)
for(const v of [{parentAge:30},{blood:'AB'},{daughter:'ET'},{parentMonth:9,parentDay:23}]){
 const other=start({...config,...v})
 for(const k of Object.keys(original.cases.base.traits))assert.equal(base[k],other[k],k)
}
console.log('PASS original Zodiac table, May/June boundaries, independent identity inputs')
