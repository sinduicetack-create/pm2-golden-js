'use strict'
const assert=require('node:assert/strict')
const {nextDate,dateInfo}=require('./calendar.cjs')
const {cases}=require('./calendar-boundaries-oracle.json')
for(const c of cases){
 const make=a=>({year:a[0],month:a[1],day:a[2]})
 const d=nextDate(make(c.before)),s=dateInfo(d,{year:1200,month:1,day:2})
 assert.deepEqual([d.year,d.month,d.day],c.after)
 for(const p of ['age','newYear','season','week','ageEvent'])assert.equal(s[p],c[p])
}
const out=require('./month-flag-events.json')
assert.deepEqual(out.events.map(x=>x.event),[5,0,2,4,1])
console.log('PASS 4 original calendar boundary cases and 5 isolated original event selectors')
