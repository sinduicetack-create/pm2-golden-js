'use strict'
const assert=require('node:assert/strict')
const {expeditionReturnDates:days}=require('./adventure-return.cjs')
const period={year:1210,month:5,lo:1,hi:10},date={year:1210,month:5,day:4}
assert.deepEqual(days(date,period).map(x=>x.day),[5,6,7,8,9,10])
assert.deepEqual(days({...date,day:10},period),[])
assert.throws(()=>days({...date,day:11},period))
assert.throws(()=>days(date,{...period,hi:32}))
assert.throws(()=>days(date,{...period,month:6}))
assert.deepEqual(days({year:1216,month:2,day:27},{year:1216,month:2,lo:21,hi:29}).map(x=>x.day),[28,29])
