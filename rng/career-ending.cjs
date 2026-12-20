'use strict'
const {i16}=require('./win16-width.cjs')

// 86:0174 calls the skill/evaluation selectors before selecting a group.
// Keep the original group 7 selector separate from the balanced route.
function firstMax(values){
 let idx=0,best=0
 values.forEach((v,i)=>{if(v>best){best=v;idx=i}})
 return idx
}
function career63({ratings,skills,sin,moral,art,marriagePrimary}){
 if(ratings.length!==4||skills.length!==12)throw RangeError('invalid career input')
 const r=ratings.map(i16),k=skills.map(i16)
 sin=i16(sin);moral=i16(moral);art=i16(art)
 const max=Math.max(0,...r),min=Math.min(max,...r),spread=i16(max-min)
 if(sin<0||!Number.isInteger(marriagePrimary))return {code:null}
 if((moral===0&&sin>=100)||(moral<30&&sin>=250))return {code:null}
 if(firstMax(k)===7&&art>=80)return {code:null}
 if(spread<50||firstMax(r)<2||(firstMax(r)===2&&marriagePrimary===0))return {code:null}
 return {code:63}
}

// Approximate projection of the web game's modeled values into the selector.
// The browser campaign has not reproduced all original cached evaluations or marriage flags.
// Limit the projection to dominance by household, where marriage code cannot affect group 7.
function careerInput(s){
 const base=[s.fightHidden,s.swordHidden,s.defenseHidden??0,s.magicHidden,s.magicPowerHidden,s.magicDefenseHidden,
  s.mannerHidden,s.artHidden??s.art,s.conversationHidden,s.cookingHidden,s.cleaningHidden,s.serviceHidden]
 const ratings=[base[0]+base[1]+base[2]+s.warrior,base[3]+base[4]+base[5]+s.magic,
  base[6]+base[7]+base[8]+(s.socialFestivalBonus??0)-(s.socialRatingPenalty??0),base[9]+base[10]+base[11]+(s.householdFestivalBonus??0)].map(v=>Math.min(999,Math.max(0,i16(v))))
 return {ratings,skills:base,sin:s.sin??0,moral:s.moral,art:base[7],
  marriagePrimary:firstMax(ratings)===3?0:null}
}
module.exports={career63,careerInput}

// 86:0B9D. Paid job counters 8951..896B. Only the maximum is needed here.
function workScores(s){
 const keys=['experience','innExp','farmExp','churchExp','restaurantExp','lumberExp','hairdresserExp','constructionExp','huntingExp','graveyardExp','tutorExp','tavernExp','cabaretExp','nightclubExp']
 const xp=keys.map((key,i)=>{
  const n=i16(s[key]??0)
  return i16(i<9?n:i===9?n+Math.trunc(n/2):i<12?n*2:i===12?2*n+Math.trunc(n/2):n*4)
 })
 return xp
}
function workPeak(s){
 return Math.max(0,...workScores(s))
}
function occupation(s){
 const input=careerInput(s),{ratings,skills,sin,moral,art}=input
 const peak=Math.max(...ratings)
 if(sin<0||(moral===0&&sin>=100)||(moral<30&&sin>=250)||(firstMax(skills)===7&&art>=80))return {code:null}
 if(peak<211&&peak-Math.min(...ratings)<50){
  const xp=workScores(s)
  if(Math.max(0,...xp)>=10){
   // 86:0B9D retains earlier jobs on ties. 86:0428 job 5 -> 27.
   const job=firstMax(xp)
   if(job===0){
    const stamina=i16(s.stamina)
    return {code:24,variant:stamina>=300?1:stamina>=100?2:3,occupationScore:50}
   }
   if(job===1){
    const stamina=i16(s.stamina)
    return {code:25,variant:stamina>=300?1:stamina>=100?2:3,occupationScore:50}
   }
   if(job===4){
    const cleaning=i16(s.cleaningHidden)
    return {code:28,variant:cleaning>=80?1:cleaning>=50?2:3,occupationScore:50}
   }
   if(job===3){
    const devotion=i16(i16(s.moral)+i16(s.faith))
    return {code:27,variant:devotion>=500?1:devotion>=150?2:3,occupationScore:50}
   }
   if(job===5){
    const fitness=i16(i16(s.stamina)+i16(s.strength))
    return {code:29,variant:fitness>=400?1:fitness>=150?2:3,occupationScore:50}
   }
   if(job===6)return {code:30,variant:art>=80?1:art>=50?2:3,occupationScore:50}
   if(job===7){
    const stamina=i16(s.stamina)
    return {code:31,variant:stamina>=400?1:stamina>=150?2:3,occupationScore:50}
   }
   if(job===8){
    const stamina=i16(s.stamina)
    return {code:32,variant:stamina>=400?1:stamina>=200?2:3,occupationScore:50}
   }
   if(job===9){
    const stamina=i16(s.stamina)
    return {code:33,variant:stamina>=200?1:stamina>=80?2:3,occupationScore:50}
   }
   if(job===10){
    const conversation=i16(s.conversationHidden)
    return {code:34,variant:conversation>=80?1:conversation>=50?2:3,occupationScore:50}
   }
   if(job===11){
    const charm=i16(s.charm)
    return {code:35,variant:charm>=400?1:charm>=100?2:3,occupationScore:50}
   }
   if(job===12||job===13){
    const charm=i16(s.charm)
    return {code:job===12?36:37,variant:charm>=500?1:charm>=100?2:3,occupationScore:50}
   }
   if(job!==2)return {code:null}
   const stamina=i16(s.stamina)
   return {code:26,variant:stamina>=400?1:stamina>=150?2:3,occupationScore:50}
  }
  const relation=i16(s.familyRelation??0)
  return {code:38,variant:relation>=80?1:relation>=30?2:3}
 }
 return career63(input)
}
Object.assign(module.exports,{occupation,workPeak})
