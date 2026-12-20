'use strict'
const a=require('node:assert/strict')
const {performance}=require('node:perf_hooks')
const J=require('./journey.cjs'),D=require('./standard-start.cjs')
const start=J.create('Test',false,'O')
a.deepEqual(start.history,[]);a.equal(start.daily,undefined)
const legacyRaw=J.save(J.act(start,'month:farm,free,church'))
const legacy=J.load(legacyRaw)
a.equal(J.save(legacy),legacyRaw);a.equal(legacy.daily,undefined);a.equal(legacy.workRules,undefined)
a.throws(()=>J.act(legacy,D.standardMarker))
a.throws(()=>J.act(J.create('Test',true),D.standardMarker))
const standard=J.fresh('Test','O')
a.deepEqual(standard.history,[D.standardMarker])
const explicit=D.standardActions.reduce((s,key)=>J.act(s,key),start)
a.deepEqual(standard,{...explicit,history:[D.standardMarker]})
a.equal(standard.seed,start.seed);a.equal(standard.gold,start.gold)
a.equal(standard.lab,false);a.deepEqual(standard.log,[])
// 27 former feature switches: 25 booleans and the two daily-rule stages.
const flags=['workRules','healthRules','careRules','workConditionsRules','seasonalWardrobe','closureRules',
 'dailyVisitors','allowanceOutingRules','allowanceMarketRules','restOutingRules','artFestivalRules',
 'festivalPrizeRules','dancePrizeRules','recipeRules','eggRules','marriageRoutes','regionalExpeditionRules',
 'trailCarryRules','coastalCharmRules','westFixedRules','westSpringRules','westHouseRules','castleFidelity',
 'dragonBounties','vacationRules']
a.equal(flags.length+2,27)
for(const key of flags)a.equal(standard[key],true,key)
a.equal(standard.daily.age,standard.age)
a.equal(standard.daily.monthly,true)
for(const [action,track] of [['free','G20'],['vacation-mountain','G19'],['vacation-coast','G18']]){
 const clips=[];clips.sceneReceipts=true
 const shown=J.act(standard,action,clips)
 a.equal(J.save(shown),J.save(J.act(standard,action)))
 a.equal(clips.length,1)
 a.equal(clips[0].soundOnly,true)
 a.equal(J.sceneTrack(shown,{activity:clips[0]}),track)
}
a.equal(J.load(J.save(standard)).history[0],D.standardMarker)
a.throws(()=>J.act(standard,D.standardMarker))
a.throws(()=>J.load(' '.repeat(D.maxSaveBytes+1)))
a.throws(()=>J.load(legacyRaw+' '.repeat(D.originalSaveLimit)))
a.throws(()=>J.load(J.save({...legacy,history:Array(D.originalHistoryLimit+1).fill('free')})))
a.throws(()=>J.load(J.save({...standard,history:[D.standardMarker,...Array(D.standardHistoryLimit).fill('free')]})))
a.throws(()=>J.load(J.save({...standard,history:[]})))
const now=performance.now()
const {state:s}=require('../webtest/standard-adult-route.cjs')()
const createMs=performance.now()-now,raw=J.save(s),parseStart=performance.now()
a.deepEqual(J.load(raw),s)
const loadMs=performance.now()-parseStart
a.deepEqual([s.age,s.phase,s.date],[18,'ending',{year:1218,month:1,day:31}])
a.ok(s.history.length>512&&s.history.length<1000)
a.equal(s.log.length,291)
a.equal(s.history.some(k=>/grant|lab/.test(k)),false)
console.log('Legacy v1 byte replay and '+s.history.length+'-action natural standard adult replay: '+new TextEncoder().encode(raw).byteLength+' bytes; generate '+Math.round(createMs)+'ms, validate/replay '+Math.round(loadMs)+'ms.')
