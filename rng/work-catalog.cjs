'use strict'
const data=require('./job-wages-static.json')
const {i16,add16}=require('./win16-width.cjs')
const {settleSubtotal}=require('./settlement.cjs')
// Original work drawer 8:2A20–2C64. ID 0x40 is unpaid home management.
const keys=['nursery','job34','farm','church','job37','job38','hairdresser','job39','job40','job41','job42','job43','job44','nightclub']
const ages=[10,10,10,10,10,11,11,12,12,13,14,14,15,16]
const xpKeys=['experience','innExp','farmExp','churchExp','restaurantExp','lumberExp','hairdresserExp','constructionExp','huntingExp','graveyardExp','tutorExp','tavernExp','cabaretExp','nightclubExp']
const workCatalog=Object.freeze([
 Object.freeze({key:'housework',name:'家庭管理',age:10,menu:0x40,paid:false,experienceKey:'houseworkExp',rates:Object.freeze([0,0,0,0,0])}),
 ...data.entries.map((it,i)=>Object.freeze({key:keys[i],name:i===6?'美容院':it.name,age:ages[i],
   menu:i===3?0x38:0x41+(i>3?i-1:i),segment:it.segment,paid:true,
   experienceKey:xpKeys[i],rates:Object.freeze(it.normalRateByExperience.slice())}))
])
const byKey=Object.freeze(Object.fromEntries(workCatalog.map(row=>[row.key,row])))
function jobMenu(age){return workCatalog.filter(row=>row.age<=i16(age))}
function jobRate(job,xp){
 const row=byKey[job]
 if(!row)throw RangeError('unknown job')
 const grade=data.experienceStarts.slice(1).filter(n=>i16(xp)>=n).length
 return row.rates[grade]
}
function closePaidPeriod(job,{experience,work,wins,subtotal}){
 if(!byKey[job]?.paid)throw RangeError('paid job required')
 return {...settleSubtotal(subtotal,wins,work),experience:add16(experience,Number(i16(wins)>0))}
}
module.exports={workCatalog,byKey,jobRate,jobMenu,closePaidPeriod}
