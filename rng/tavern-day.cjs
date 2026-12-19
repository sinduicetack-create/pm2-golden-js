'use strict'
const {i16,add16}=require('./win16-width.cjs')
const wages=require('./job-wages-static.json').entries.find(x=>x.segment===43).normalRateByExperience
function tavernAvailable(s){return s.age>=14&&!s.flag10&&(s.preparedBodyBurden??0)<90}
function tavernRate(exp){return wages[[10,30,60,90].filter(n=>exp>=n).length]}
function tavernDay(s,draw){
 // Ordinary workday, without the separately dispatched status overlays.
 s.cookingHidden=add16(s.cookingHidden,draw(1,2)-1)
 s.conversationHidden=add16(s.conversationHidden,draw(1,2)-1)
 s.intelligence=Math.max(0,i16(s.intelligence-2))
 s.stress=add16(s.stress,5);s.work=add16(s.work,1)
 const stamina=i16(s.stamina-draw(0,s.stress)),charm=i16(s.charm-draw(0,s.stress))
 s.ok=Number(stamina>=60&&charm>=50)
 if(s.ok){s.wins=add16(s.wins,1);s.wage=add16(s.wage,s.rate)}
}
module.exports={tavernDay,tavernRate,tavernAvailable}
