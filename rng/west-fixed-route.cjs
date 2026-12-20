'use strict'
const J=require('./journey.cjs')
const trained=require('./guardian-trained-route.cjs')
function nextMonth(s,job='free'){
 if(s.phase==='announcement')s=['continue','skip'].reduce(J.act,s)
 if(s.phase==='visiting-merchant')s=J.act(s,'merchant-leave')
 if(s.phase!=='plan')throw Error('Unexpected visit '+s.phase)
 return J.act(s,'month:'+s.queue.map(()=>job).join(','))
}
function crystalRoute(){
 let {state:s}=trained(false)
 const a=key=>{s=J.act(s,key)}
 for(const k of ['west-fixed-events-enable','trail-carry-enable','expedition-east'])a(k)
 // Four genuine victory rolls from the replayable normal battle, not a
 // fabricated bag. The opening inputs sample the known East event 11.
 for(let i=0;i<4;i++){
  a('east-special-open:'+s.date.day+':11');a('east-special-choice:0')
  for(let n=0;n<20&&s.phase==='expedition-combat';n++)a('forest-hit')
  a('forest-battle-continue')
 }
 if(s.forestCrystalCount!==1||!s.bag.includes(27))throw Error('Crystal route diverged')
 a('expedition-return:'+s.date.day)
 return s
}
function ringRoute(){
 let s=['west-fixed-events-enable','daily-visitors-enable'].reduce(J.act,J.create('Test'))
 for(let i=0;i<11;i++){
  s=nextMonth(s,'farm')
  if(s.phase==='visiting-merchant')s=J.act(J.act(s,'merchant-offer:22'),'merchant-confirm')
 }
 if(!s.bag?.includes(22))throw Error('Original ring shop route diverged')
 return s
}
function elderRoute(){
 let s=['west-fixed-events-enable','work-enable'].reduce(J.act,J.create('Test'))
 for(let i=0;i<61;i++){
  if(s.phase==='announcement')s=['continue','skip'].reduce(J.act,s)
  s=J.act(s,'month:farm,free,free')
 }
 for(let tries=0;s.charm<120&&tries<20;tries++){
  if(s.phase==='announcement')s=['continue','skip'].reduce(J.act,s)
  s=J.act(s,s.charm>=70?'month:job44,free,free':'month:dance,free,free')
 }
 for(let i=0;i<5&&s.gold<1500;i++)s=nextMonth(s,'farm')
 if(s.age<15||s.charm<100||s.gold<1000)throw Error('Natural elder route diverged')
 return s
}
module.exports={crystalRoute,ringRoute,elderRoute,nextMonth}
