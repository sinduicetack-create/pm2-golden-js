const {act,create,save,load}=require('./journey.cjs')
const assert=require('node:assert/strict')
let s=create('晴')
assert.throws(()=>act(act(s,'town'),'mystery'))
assert.throws(()=>act(s,'grant1'))
for(const choice of ['back','grant1',...Array(10).fill('grant10')]){
 const before=s
 const shop=act(act(s,'town-z'),'mystery')
 s=act(load(save(shop)),choice)
 assert.equal(s.gold,Math.min(99999,before.gold+({back:0,grant1:1000,grant10:10000})[choice]))
 assert.deepEqual(load(save(s)),s)
 assert.equal(s.phase,'plan')
 assert.throws(()=>act(s,choice))
}
