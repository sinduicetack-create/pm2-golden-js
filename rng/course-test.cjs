'use strict'
const assert=require('node:assert/strict')
const courses=require('./course-oracle.json').courses
const jobs=require('./job-prefix-oracle.json').prefixes
assert.equal(courses.length,10)
assert.deepEqual(courses.map(c=>c.tiers.map(t=>t.fee)),[
 [30,40,50,60],[40,60,80,100],[40,60,80,90],[50,70,90,110],[40,70,130,190],
 [30,40,50,60],[60,70,80,90],[40,50,60,70],[40,50,60,80],[50,70,90,110],
])
const fatigueSources={field:'DS:7D35',entries:[
 ...jobs.map(j=>({source:j.name,type:'job',someDailyStatInputsRandom:j.drawCalls0.length>0,
  condition:'normal attended workday before outcome',delta:j.baselineDraw0['7D35'],
  clamp:null,evidence:'isolated-original-instructions',note:'null means not verified at whole-day boundary'})),
 ...courses.map(c=>({source:c.name,type:'class',condition:'paid course attendance; not Sunday/early abort',
  delta:c.normalPaidAttendanceFatigue,clamp:null,evidence:'isolated-original-instructions'})),
]}
assert.deepEqual(fatigueSources.entries.slice(-10).map(x=>x.delta),Array(10).fill(1))
assert.equal(fatigueSources.entries.length,24)
assert(courses.every(c=>c.tiers.every(t=>t.statChangeInputs.every(s=>s.min<=s.max))))
if(process.argv.includes('--write-fixture'))require('node:fs').writeFileSync(require('node:path').join(__dirname,'fatigue-sources.json'),JSON.stringify(fatigueSources,null,2)+'\n')
else assert.deepEqual(require('./fatigue-sources.json'),fatigueSources)
console.log('PASS ten courses / forty tuition branches / 24 fatigue source rows')
