'use strict'
const assert=require('node:assert/strict')
const {weatherLottery,weatherEligibility,applyWeatherEvent}=require('./month-weather.cjs')
const {closeMonth}=require('./web-nursery.cjs')
const {vectors}=require('./weather-gate.json')
for(const r of vectors){
 const flags={usedHeat:!!r.usedHeat,usedCold:!!r.usedCold}
 const d=weatherLottery(r.month,flags,r.calls.length?[r.roll]:[])
 assert.deepEqual([+d.flags.usedHeat,+d.flags.usedCold],r.reset)
 assert.equal(d.event,r.event)
 assert.deepEqual(d.calls.map(x=>x.site),r.calls)
}
for(const sample of require('./weather-stamina.json').cases){
 const r=applyWeatherEvent({stamina:sample.before},{kind:sample.case==='summer'?'heat':'cold',outfit:'ordinary',ownsMatching:false})
 assert.equal(r.stamina,sample.after)
}
const before={stamina:25,moral:38,faith:20,stress:72,sense:37,blood:'A'}
const after=closeMonth(before,{kind:'cold',outfit:'ordinary',ownsMatching:false})
assert.deepEqual([after.stamina,after.stress,after.moral,after.flag10,after.flag90],[17,74,41,true,false])
assert.equal(closeMonth({...before,blood:'O',stamina:19},{kind:'heat',outfit:'summer'}).stamina,19)
assert.equal(closeMonth({...before,blood:'O',stamina:19},{kind:'heat',outfit:'ordinary',ownsMatching:false}).stamina,13)
assert.throws(()=>applyWeatherEvent(before,{kind:'cold',outfit:'ordinary',ownsMatching:true}),/prompt/)
assert.throws(()=>weatherLottery(7,{},[]),/arity/)
console.log('PASS 192 original gates, weather potency and both protected/unprotected clothing cases')
