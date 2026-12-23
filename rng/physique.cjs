'use strict'
const {next,scale}=require('./core.cjs')
const {healthStatus}=require('./health.cjs')

// Golden startup 12:1771–1825. Height and weight stored in hundredths.
function startPhysique(draw){
 const height=13600+(draw(1,17)-1)*100
 const weight=Math.trunc(height*95/100)-10000
 const max=height<14000?2:3
 return {height,weight,bust:Math.trunc(height/2),hip:Math.trunc(height*52/100),
  waist:Math.trunc((Math.trunc(height*30/100)+weight+2500)/2),
  bustTrack:draw(1,max),hipTrack:draw(1,max)}
}
const weightRules=[
 [[4,18],[4,4]],[[8,27],[6,14]],[[6,9],[5,0]],[[61,-1],[51,49]]
]
const bustRules=[null,[17,3],[11,9],[29,11]],hipRules=[null,[7,5],[9,8],[9,19]]
// Original arithmetic only; caller is responsible for event ordering and diet.
function growPhysique(s,age,draw,diet=0){
 const older=Number(age>=16)
 const height=s.height+(older?2+draw(1,5):13+draw(1,3))
 const [range,base]=weightRules[diet][older]
 const weight=Math.min(8000,Math.max(2500,s.weight+(diet===3?-1:1)*(base+draw(1,range))))
 const bump=(rules,track)=>track?draw(1,rules[track][0])+rules[track][1]:0
 const bust=s.bust+bump(bustRules,s.bustTrack),hip=s.hip+bump(hipRules,s.hipTrack)
 return {...s,height,weight,bust,hip,waist:Math.trunc((3*height+10*(weight+2500))/20)}
}
function frameBody({height,weight},age){
 const line=Math.trunc(height*95/100)+(18-age)*100-10500
 return weight>=line?'heavy':'medium'
}
const appearanceMonths=new Map()
function appearance(s){
 // Isolated deterministic render track, does not change career/event RNG or legacy saves.
 // Current Journey only has the normal diet. Month count is part of its verified replay.
 const months=Math.min(108,Math.max(0,s.months??0))
 let base
 if(Array.isArray(s.dietHistory)&&s.dietHistory.length){
  let seed=1
  const draw=(lo,hi)=>scale(seed=next(seed),lo,hi)
  let body=startPhysique(draw)
  for(let i=0;i<months;i++)body=growPhysique(body,10+Math.trunc(i/12),draw,s.dietHistory[i]??0)
  base=body
 }else{
  if(!appearanceMonths.has(months)){
   let seed=1
   const draw=(lo,hi)=>scale(seed=next(seed),lo,hi)
   let body=startPhysique(draw)
   for(let i=0;i<months;i++)body=growPhysique(body,10+Math.trunc(i/12),draw)
   appearanceMonths.set(months,Object.freeze(body))
  }
  base=appearanceMonths.get(months)
 }
 const travelWeight=s.vacationWeightDelta?Math.min(8000,Math.max(2500,base.weight+s.vacationWeightDelta)):base.weight
 const body={...base,height:base.height+(s.westHouseHeightDelta??0),weight:travelWeight+(s.itemWeightDelta??0)+(s.mealWeightDelta??0)+(s.westHouseWeightDelta??0),bust:base.bust+(s.itemBustDelta??0)}
 const h=s.healthRules?healthStatus(s):null
 const pose=(h?h.severeSick:(s.preparedBodyBurdenWord??0)>=90)?'sick':(h?h.severeBad:s.flag90)?'delinquent':'standing'
 return {...body,form:frameBody(body,s.age),pose}
}
module.exports={startPhysique,growPhysique,frameBody,appearance}
