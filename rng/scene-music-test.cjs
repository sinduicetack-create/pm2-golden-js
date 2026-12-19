'use strict'
const assert=require('node:assert/strict'),{homeTrack}=require('./scene-music.cjs')
for(const [month,day,id] of [[1,2,'G07'],[2,29,'G07'],[3,1,'G04'],[5,31,'G04'],[6,1,'G05'],[8,31,'G05'],[9,1,'G06'],[11,30,'G06'],[12,1,'G07']])
 assert.equal(homeTrack({year:1212,month,day}),id)
console.log('Home selects the original seasonal music number, including leap-year edges')
