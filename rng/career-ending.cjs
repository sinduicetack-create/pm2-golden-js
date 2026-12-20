'use strict'
const {i16,add16,sub16}=require('./win16-width.cjs')
const {projectCareerRatings}=require('./career-ratings.cjs')
const {marriageCandidates}=require('./butler-ending.cjs')
const {appearance}=require('./physique.cjs')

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

// 86:0174 → 0801, 0917, 09CD. A positive tie goes to the first value;
// if all words are nonpositive martial stays the default, as in the executable.
function careerGroup({ratings,skills,sin,moral,art,marriagePrimary}){
 if(ratings.length!==4||skills.length!==12)throw RangeError('invalid career input')
 const r=ratings.map(i16),peak=Math.max(0,...r),spread=sub16(peak,Math.min(peak,...r))
 const tier=1+[421,381,311,211].filter(x=>peak<x).length,dominant=firstMax(r)
 sin=i16(sin);moral=i16(moral)
 const group=(moral===0&&sin>=100)||(moral<30&&sin>=250)?2:
  firstMax(skills.map(i16))===7&&i16(art)>=80?1:
  spread<50?3:dominant===0?4:dominant===1?5:dominant===2&&!marriagePrimary?6:7
 return {group,tier,dominant,peak,spread}
}
// 86:4C5, 5BD, 664, 6F1. Only the single-evaluation groups are
// translated here; the arts, villain and high balanced branches stay separate.
function dominantCareerCode({group,tier},state){
 const moral=i16(state.moral),temperament=i16(state.temperament),charm=i16(state.charm)
 const intellect=i16(state.intelligence),sense=i16(state.sense),faith=i16(state.faith)
 const senseWins=sense>intellect&&sense>faith
 if(group===4){
  if(tier===1)return moral<30?45:senseWins?39:40
  if(tier===2)return moral<30?45:temperament>=100?41:42
  if(tier===3)return moral<30?45:temperament>=150?43:42
  return moral>=(tier===4?30:50)?44:46
 }
 if(group===5){
  if(tier===1)return moral<50?50:senseWins?47:48
  if(tier===2)return moral<50?50:49
  if(tier===3)return 51
  if(tier===4)return 52
  return temperament>=100?53:54
 }
 if(group===6){
  if(tier===1)return charm>=500?55:56
  if(tier===2)return 55
  if(tier===3)return temperament>=charm?57:58
  if(tier===4)return intellect>=sense?59:60
  return charm>=150?61:62
 }
 return group===7?63:null
}
const dominantScores=Object.freeze([420,300,200,150,160,80,-100,0,420,280,160,180,120,40,20,10,170,260,130,100,80,80,-40,30,50])
const dominantVariants=Object.freeze([
 ['moral',600,100],['intelligence',600,100],null,['conversationHidden',70,20],['moral',300,100],
 ['fightHidden',75,30],['fightHidden',85,60],['fightHidden',70,50],['moral',600,100],
 ['intelligence',500,100],['intelligence',300,100],['stamina',200,50],['magicHidden',80,50],
 ['conversationHidden',80,50],['conversationHidden',80,50],['conversationHidden',80,50],
 ['temperament',400,150],['temperament',400,150],['serviceHidden',80,50],['temperament',250,100],
 [null,220,140],['stamina',200,80],['conversationHidden',80,50],['temperament',200,50]
])
function dominantCareerDetail(code,s){
 if(!Number.isInteger(code)||code<39||code>63)throw RangeError('invalid dominant occupation')
 let variant
 if(code===41)variant=i16(s.moral)>=150?1:i16(s.charm)<250?2:3
 else if(code===63)variant=i16(s.charm)<100?3:s.careerBodyWord??(appearance(s).form==='heavy'?2:1)
 else{
  const [key,high,mid]=dominantVariants[code-39]
  const value=key?i16(s[key]):add16(add16(s.serviceHidden,s.cookingHidden),s.cleaningHidden)
  variant=value>=high?1:value>=mid?2:3
 }
 return {code,variant:[1,2].includes(variant)?variant:3,occupationScore:dominantScores[code-39]}
}
// Preserve the original signed sum/clamp for the visible modeled projection;
// unported monthly side effects are not inserted into old action tapes.
function careerInput(s){
 const base=[s.fightHidden,s.swordHidden,s.defenseHidden??0,s.magicHidden,s.magicPowerHidden,s.magicDefenseHidden,
  s.mannerHidden,s.artHidden??s.art,s.conversationHidden,s.cookingHidden,s.cleaningHidden,s.serviceHidden]
 const ratings=projectCareerRatings(base,[s.warrior,s.magic,(s.socialFestivalBonus??0)-(s.socialRatingPenalty??0),s.householdFestivalBonus??0])
 return {ratings,skills:base,sin:s.sin??0,moral:s.moral,art:base[7],marriagePrimary:marriageCandidates(s).primary}
}
module.exports={career63,careerInput,careerGroup,dominantCareerCode,dominantCareerDetail}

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
 const code=dominantCareerCode(careerGroup(input),s)
 return code===null?{code:null}:dominantCareerDetail(code,s)
}
Object.assign(module.exports,{occupation,workPeak})
