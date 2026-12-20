'use strict'
const a=require('node:assert/strict'),m=require('./ending-opening-media.cjs')
const base={illness:10,studyIndex:11,studyTier:2,workIndex:15,workTier:2,careerGroup:7}
a.deepEqual(m.assessRaw({...base,sin:5}),[286,289,297,306])
a.deepEqual(m.assessRaw({...base,sin:6}),[310,313,321,306])
a.deepEqual(m.assessRaw({...base,sin:150}),[310,313,321,306])
a.deepEqual(m.assessRaw({...base,sin:151}),[327,330,338,347])
a.deepEqual(m.assessRaw({...base,sin:-1}),[])
a.deepEqual(m.openingFinaleStage(179,20),{index:1,brushIndex:null,showCredit:false,creditTick:440,endTick:620})
a.deepEqual(m.openingFinaleStage(379,20),{index:21,brushIndex:19,showCredit:false,creditTick:440,endTick:620})
a.equal(m.openingFinaleStage(440,20).showCredit,true)
a.equal(m.openingFinaleStage(0,0).endTick,420)
