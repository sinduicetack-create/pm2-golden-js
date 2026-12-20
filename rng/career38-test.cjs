'use strict'
const a=require('node:assert/strict'),j=require('./journey.cjs'),{occupation,careerInput,workPeak}=require('./career-ending.cjs')
let s=j.create('QA')
for(let i=0;i<97;i++){
 if(s.phase==='announcement')s=j.act(j.act(s,'continue'),'skip')
 s=j.act(s,i?'month:free,free,free':'month:combat,free,free')
}
a.deepEqual(careerInput(s).ratings,[25,28,41,69])
a.deepEqual(s.date,{year:1218,month:1,day:31})
const done=j.act(s,'adulthood')
a.deepEqual(done.ending,{code:38,variant:3})
a.deepEqual(j.load(j.save(done)),done)
a.deepEqual(j.load(j.save({...done,ending:{code:null}})),done)
for(const [familyRelation,variant] of [[29,3],[30,2],[79,2],[80,1]])a.deepEqual(occupation({...s,familyRelation}),{code:38,variant})
for(const [field,xp] of [['experience',10],['graveyardExp',7],['tutorExp',5],['tavernExp',5],['cabaretExp',4],['nightclubExp',3]]){
 a.ok(workPeak({[field]:xp})>=10)
 a.equal(occupation({...s,[field]:xp}).code,field==='experience'?24:field==='graveyardExp'?33:field==='tutorExp'?34:field==='tavernExp'?35:field==='cabaretExp'?36:field==='nightclubExp'?37:null)
 a.equal(occupation({...s,[field]:xp-1}).code,38)
}
a.equal(occupation({...s,sin:250,moral:10}).code,73)

// These routes earn the two lumber variants through ordinary scheduling.
for(const [target,experience,fitness,variant] of [[10,10,303,2],[17,18,441,1]]){
 let t=j.act(j.create('QA'),'work-enable')
 for(let month=0;month<97;month++){
  if(t.phase==='announcement')t=j.act(j.act(t,'continue'),'skip')
  const plan=month===0?'combat,free,free':t.farmExp<2?'farm,free,free'
   :t.age>=11&&(t.lumberExp??0)<target?'job38,job38,free':'free,free,free'
  t=j.act(t,'month:'+plan)
 }
 a.deepEqual([t.farmExp,t.lumberExp,t.stamina+t.strength],[2,experience,fitness])
 const final=j.act(t,'adulthood')
 a.deepEqual(final.ending,{code:29,variant,occupationScore:50})
 a.deepEqual(j.load(j.save(final)),final)
 a.deepEqual(j.load(j.save({...final,ending:{code:null}})),final)
}

// Balance the rating categories through ordinary lessons and earn the
// salon/construction experience through paid periods, never preset stats.
for(const salon of [true,false]){
 let x=j.act(j.create('QA'),'work-enable')
 for(let month=0;month<97;month++){
  if(x.phase==='announcement')x=j.act(j.act(x,'continue'),'skip')
  const xp=salon?x.hairdresserExp:x.constructionExp
  const k=month===0?'combat':x.farmExp<(salon?18:14)?'farm'
   :(x.artHidden??x.art)<(salon?40:35)&&x.gold>=280?'painting'
   :x.age>=(salon?11:12)&&(xp??0)<20?(salon?'hairdresser':'job39'):'free'
  x=j.act(x,'month:'+k+','+(['farm','hairdresser','job39'].includes(k)?k:'free')+',free')
 }
 const result=j.act(x,'adulthood')
 a.deepEqual(result.ending,{code:salon?30:31,variant:salon?3:1,occupationScore:50})
 a.deepEqual(j.load(j.save(result)),result)
 a.deepEqual(j.load(j.save({...result,ending:{code:null}})),result)
}

// Use only paid work, lessons and rest; do not preload the ending stats.
for(const [job,farmGoal,base,code,variant,xp,stat] of [
 ['job34',10,95,25,2,74,129],['job34',32,105,25,1,52,316],['job37',16,105,28,1,69,22]
]){
 let x=j.act(j.create('QA'),'work-enable'),studying=false
 const xpKey=job==='job34'?'innExp':'restaurantExp', statKey=job==='job34'?'stamina':'cleaningHidden'
 for(let month=0;month<97;month++){
  if(x.phase==='announcement')x=j.act(j.act(x,'continue'),'skip')
  if(x.gold>=10000||month>=70)studying=true
  const r=careerInput(x).ratings, index=[0,1,2].sort((a,b)=>r[a]-r[b])[0]
  const k=x.farmExp<farmGoal?'farm':!studying||(x[xpKey]||0)<=x.farmExp?job:
   r[index]<base&&x.gold>1000?['sword','magic','etiquette'][index]:x.gold<850&&r[index]<base?job:'free'
  x=j.act(x,'month:'+k+','+(k===job||k==='farm'?k:'free')+',free')
 }
 a.deepEqual([x.farmExp,x[xpKey],x[statKey]],[farmGoal+1,xp,stat])
 const final=j.act(x,'adulthood')
 a.deepEqual(final.ending,{code,variant,occupationScore:50})
 if(code===28)a.deepEqual(j.load(j.save({...final,ending:{...final.ending,variant:3}})),final)
 a.deepEqual(j.load(j.save(final)),final)
 a.deepEqual(j.load(j.save({...final,ending:{code:null}})),final)
}
for(const [key,code,stat,mid,high] of [
 ['innExp',25,'stamina',100,300],['restaurantExp',28,'cookingHidden',50,80]
]){
 for(const x of [mid-1,mid,high-1,high]){
  const mature={...s,[key]:10}
  // Match the balanced original selector before changing the specific variant word.
  if(key==='restaurantExp')Object.assign(mature,{mannerHidden:36,magicHidden:49,fightHidden:48,cookingHidden:0,serviceHidden:0})
  if(key==='restaurantExp')mature.cleaningHidden=80-x
  a.deepEqual(occupation({...mature,[stat]:x}),{code,variant:x>=high?1:x>=mid?2:3,occupationScore:50})
 }
}
