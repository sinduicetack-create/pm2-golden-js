'use strict'
const a=require('node:assert/strict'),J=require('./journey.cjs'),H=require('./home-items.cjs')
let s=J.create('Items')
for(const k of ['daily-visitors-enable','town-z','mystery','grant10','month:free,free,free','month:free,free,free',
 'merchant-offer:105','merchant-confirm','home-items','home-item-offer:0'])s=J.act(s,k)
const original=s
a.deepEqual(J.load(J.save(s)),s)
s=J.act(s,'back');a.deepEqual(s.bag,[105]);s=J.act(s,'home-item-offer:0')
s=J.act(s,'home-item-use')
a.deepEqual([s.phase,s.date,s.gold,s.bag,J.appearance(s).bust-J.appearance(original).bust],
 ['home-item-result',original.date,original.gold,[],200])
a.deepEqual(J.load(J.save(s)),s)
for(const [id,delta] of [[39,1000],[104,-100]])a.equal(H.useHomeItem({bag:[id,id]},1).itemWeightDelta,delta)
a.throws(()=>H.useHomeItem({bag:[18]},0))
