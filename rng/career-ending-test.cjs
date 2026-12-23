'use strict'
const assert=require('node:assert/strict')
const {career63,careerInput}=require('./career-ending.cjs')
const j=require('./journey.cjs')
// An isolated original-window capture (controlled age and date) emitted
// ratings 19/28/41/69, branch 7 and occupation code 63.
const reference={ratings:[19,28,41,69],skills:[15,4,0,15,8,5,20,10,11,19,22,28],sin:0,moral:41,art:10,marriagePrimary:0}
assert.deepEqual(career63(reference),{code:63})
assert.deepEqual(career63({...reference,ratings:[20,28,41,69]}),{code:null})
assert.deepEqual(career63({...reference,moral:0,sin:100}),{code:null})
assert.deepEqual(career63({...reference,art:80,skills:[15,4,0,15,8,5,20,80,11,19,22,28]}),{code:null})
let s=j.create('晴')
assert.throws(()=>j.act(s,'adulthood'),/十八歲/)
for(let i=0;i<97;i++){
 if(s.phase==='announcement')s=j.act(j.act(s,'continue'),'skip')
 s=j.act(s,'month:farm,free,free')
 if(i===95)assert.throws(()=>j.act(s,'adulthood'),/十八歲/)
}
assert.deepEqual(s.date,{year:1218,month:1,day:31})
assert.deepEqual(careerInput(s).ratings,[17,28,41,69])
const result=j.act(s,'adulthood')
assert.deepEqual(result.ending,{code:63,variant:3,occupationScore:50})
assert.deepEqual(j.load(j.save({...result,ending:{code:63}})),result)
assert.equal(result.gold,s.gold)
assert.equal(result.seed,s.seed)
assert.deepEqual(j.load(j.save(result)),result)
assert.throws(()=>j.act(result,'free'),/成年結算/)

const {occupation}=require('./career-ending.cjs')
let f=j.create('晴')
for(let i=0;i<97;i++){
 if(f.phase==='announcement')f=['continue','skip'].reduce(j.act,f)
 f=j.act(f,i===0?'month:combat,farm,free':f.farmExp<10?'month:farm,farm,free':'month:free,free,free')
}
assert.deepEqual([f.farmExp,f.stamina,careerInput(f).ratings],[10,121,[25,28,41,69]])
for(const stamina of [121,149,150,399,400,401])for(const farmExp of [9,10,11]){
 const r=occupation({...f,stamina,farmExp})
 assert.deepEqual(r,farmExp===9?{code:38,variant:3}:{code:26,variant:stamina>=400?1:stamina>=150?2:3,occupationScore:50})
}
assert.equal(occupation({...f,experience:10}).code,24)
const end=j.act(f,'adulthood')
assert.deepEqual(j.load(j.save(end)),end)
assert.deepEqual(j.load(j.save({...end,ending:{code:null}})),end)

for(const [sum,variant] of [[149,3],[150,2],[499,2],[500,1],[32767,1],[32768,3]]){
 const r=occupation({...f,farmExp:9,churchExp:10,moral:100,faith:sum-100,sin:0})
 assert.deepEqual(r,{code:27,variant,occupationScore:50})
}
assert.equal(occupation({...f,churchExp:10}).code,26,'farm wins an exact weighting tie')
let church=j.create('晴')
for(let i=0;i<97;i++){
 if(church.phase==='announcement')church=['continue','skip'].reduce(j.act,church)
 church=j.act(church,i===0?'month:combat,church,free':church.churchExp<10?'month:church,church,free':'month:free,free,free')
}
church=j.act(church,'adulthood')
assert.deepEqual([church.churchExp,church.moral,church.faith,church.ending],[11,425,212,{code:27,variant:1,occupationScore:50}])
assert.deepEqual(j.load(j.save({...church,ending:{code:null}})),church)

for(const [code,field,gate,low,high] of [[32,'huntingExp',10,200,400],[33,'graveyardExp',7,80,200]]){
 for(const stamina of [0,low-1,low,high-1,high,32767,32768])
  for(const xp of [gate-1,gate,gate+1]){
   const r=occupation({...f,farmExp:0,[field]:xp,stamina})
   const fitness=stamina===32768?-32768:stamina
   assert.deepEqual(r,xp<gate?{code:38,variant:3}:{code,variant:fitness>=high?1:fitness>=low?2:3,occupationScore:50})
  }
}
assert.equal(occupation({...f,huntingExp:10,graveyardExp:7}).code,26,'earlier farm ties hunter and weighted gravekeeper')
assert.equal(occupation({...f,farmExp:0,huntingExp:10,graveyardExp:7}).code,32,'hunter retains an exact tie')

for(const [conversationHidden,variant] of [[49,3],[50,2],[79,2],[80,1],[32768,3]]){
 const result=occupation({...f,farmExp:0,tutorExp:5,conversationHidden,mannerHidden:f.mannerHidden+11-conversationHidden})
 assert.deepEqual(result,{code:34,variant,occupationScore:50})
}

for(const [code,field,gate] of [[36,'cabaretExp',4],[37,'nightclubExp',3]]){
 for(const [charm,variant] of [[99,3],[100,2],[499,2],[500,1],[32768,3]])
  for(const xp of [gate-1,gate,gate+1]){
   const r=occupation({...f,farmExp:0,[field]:xp,charm})
   assert.deepEqual(r,xp<gate?{code:38,variant:3}:{code,variant,occupationScore:50})
  }
}

for(const [charm,variant] of [[99,3],[100,2],[399,2],[400,1],[32768,3]])
 assert.deepEqual(occupation({...f,farmExp:0,tavernExp:5,charm}),{code:35,variant,occupationScore:50})
assert.deepEqual(occupation({...f,farmExp:0,tavernExp:4}),{code:38,variant:3})
