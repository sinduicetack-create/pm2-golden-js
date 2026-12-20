'use strict'
const a=require('node:assert/strict'),J=require('./journey.cjs')
for(const region of ['east','south','west','north']){
 let s=J.create('Field')
 for(const k of ['town','market','market-offer:16','market-confirm','back','back','expedition-'+region])s=J.act(s,k)
 a.throws(()=>J.act(s,'forest-use:'+s.date.day+':17'))
 const old=s
 s=J.act(s,'forest-use:'+s.date.day+':16')
 a.deepEqual(s.expedition.lastItem,{item:16,gained:0})
 a.equal(s.expedition.vitals.hp,s.stamina-s.preparedBodyBurden)
 a.equal(s.expedition.region,region)
 a.notEqual(s.expedition.battleSeed,old.seed)
 a.deepEqual(J.load(J.save(s)),s)
 a.deepEqual(s.bag,[])
 s=J.act(s,region+'-find:'+s.date.day+':g50')
 a.equal(s.gold,old.gold+50)
 s=J.act(s,'expedition-return:'+s.date.day)
 a.deepEqual(J.load(J.save(s)),s)
}
