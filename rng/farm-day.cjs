'use strict'
const {i16,add16}=require('./win16-width.cjs')
function farmDay(state,draws){
 const s={...state},calls=[]
 function draw(site,lo,hi){
  const v=draws[calls.length]
  if(!Number.isInteger(v)||v<lo||v>hi)throw RangeError('farm draw '+site)
  calls.push({ordinal:calls.length+1,site,lo,hi,value:v});return v
 }
 if(s.week){
  s.stamina=i16(s.stamina+1)
  if(Number.isInteger(s.strength))s.strength=i16(s.strength+1)
  s.temperament=Math.max(0,i16(s.temperament-1))
  s.stress=i16(s.stress+3);s.work=add16(s.work,1)
  s.score=i16(s.stamina-draw('35:0628',0,s.stress))
  if(s.a&&draw('35:114C',1,100)<=20)s.score=0
  if(s.b>=10){
   const h=s.b>=30
   if(draw(h?'35:1193':'35:1177',1,100)<=(h?80:40))s.score=0
  }
  s.ok=+(s.score>=30)
  if(s.ok){s.wins=add16(s.wins,1);s.wage=add16(s.wage,s.rate)}
 }
 if(calls.length!==draws.length)throw RangeError('farm surplus draws')
 return {state:s,calls}
}
module.exports={farmDay}
