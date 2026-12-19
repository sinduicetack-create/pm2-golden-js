'use strict'
const assert=require('node:assert/strict')
const blood=require('./blood-fatigue-oracle.json')
const jobs=require('./job-prefix-oracle.json').prefixes
const courses=require('./course-oracle.json').courses
const native=require('./fatigue-native.json')
const direct=require('./fatigue-moral-xrefs.json').directWriteCandidates
const ids=['A','B','O','AB']
function expectedEnd(t,f){
 if(t==='A')return [f+2,3,0]
 if(t==='B')return [Math.max(0,f-2),0,0]
 if(t==='AB')return [f,0,2]
 return [f,0,0]
}
for(const row of blood.cases){
 assert.deepEqual(expectedEnd(row.blood,row.fatigueBefore),[row.fatigueAfter,row.moralityAfter-38,row.sensitivityAfter-13])
}
assert.equal(blood.cases.length,12)
assert.deepEqual(blood.moralityBounds.map(x=>x.afterBlood),[999,1000,1001,1002])
assert(blood.moralityBounds.every(x=>x.afterGenericClamp===999))
assert.equal(direct.fatigue.some(x=>x.site==='12:06D1'),true)
assert.equal(direct.morality.some(x=>x.site==='12:06CC'),true)
const evidenceNative=[[53,'A'],[54,'A'],[56,'A'],[54,'B']]
const matrix=courses.flatMap(c=>ids.map(bloodType=>({
 course:c.name,segment:c.segment,initial:{bloodType,fatigue:0,monthlySchedule:"paidClass",partition:"onePeriod"},
 attendanceSamples:[1,3,7].map(n=>({n,endOfClass:n,expectedCleanup:expectedEnd(bloodType,n)})),
 evidence:evidenceNative.some(([course,t])=>course===c.segment&&bloodType===t)?'native-ui for the specific observed count only':'composed isolated stages; no full original UI run'
})))
assert.equal(matrix.length,40)
assert(jobs.every(j=>j.sameDailyPrefixAcrossBloodTypes&&j.bloodTypeInputs.length===4))
assert.equal(jobs.length*4,56)
assert.equal(native.walletMatches.length,4)
if(process.argv.includes('--write'))require('fs').writeFileSync(require('path').join(__dirname,'blood-course-matrix.json'),JSON.stringify(matrix,null,2)+'\n')
else assert.deepEqual(require('./blood-course-matrix.json'),matrix)
console.log('PASS 12 isolated blood branch cases; 40 composed course/blood scenarios; 56 job prefixes; native guest xrefs')
