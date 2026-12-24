'use strict'
const {i16,add16,sub16}=require('./win16-width.cjs')
const {projectCareerRatings}=require('./career-ratings.cjs')
const {marriageCandidates}=require('./butler-ending.cjs')
const {appearance}=require('./physique.cjs')
const TIER_THRESHOLDS=Object.freeze([421,381,311,211])
const GROUP_THRESHOLDS=Object.freeze({darkSinZeroMoral:100,darkSinLowMoral:250,darkMoralCap:30,artMin:80,balancedSpreadMax:50,workMinScore:10})
const RATING_SKILL_KEYS=Object.freeze({
 warriorRating:Object.freeze(['fightHidden','swordHidden','defenseHidden']),
 magicRating:Object.freeze(['magicHidden','magicPowerHidden','magicDefenseHidden']),
 socialRating:Object.freeze(['mannerHidden','artHidden','conversationHidden']),
 houseworkRating:Object.freeze(['cookingHidden','cleaningHidden','serviceHidden'])
})
const WORK_EXP_KEYS=Object.freeze(['experience','innExp','farmExp','churchExp','restaurantExp','lumberExp','hairdresserExp','constructionExp','huntingExp','graveyardExp','tutorExp','tavernExp','cabaretExp','nightclubExp'])
const BRANCH_THRESHOLDS=Object.freeze({
 queenTemperament:800,
 warriorMoralMin:30,guardTemperamentMin:100,knightTemperamentMin:150,soldierTier5MoralMin:50,
 magicMoralMin:50,magicianTemperamentMin:100,
 socialQueenCharmMin:500,mistressCharmMin:150,
 artJesterConvMin:80,artWriterIntelMin:300,
 demonSinMin:500,demonWarriorMin:300,demonMagicMin:200,
 darkWarriorMin:210,darkTempMin:200,darkCharmMin:200,darkConvMin:70,darkServiceMin:70
})
function workWeightScore(i,n){return i16(i<9?n:i===9?n+Math.trunc(n/2):i<12?n*2:i===12?2*n+Math.trunc(n/2):n*4)}
function workRequiredCount(i){let n=1;while(workWeightScore(i,n)<GROUP_THRESHOLDS.workMinScore)n++;return n}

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
 const tier=1+TIER_THRESHOLDS.filter(x=>peak<x).length,dominant=firstMax(r)
 sin=i16(sin);moral=i16(moral)
 const group=(moral===0&&sin>=GROUP_THRESHOLDS.darkSinZeroMoral)||(moral<GROUP_THRESHOLDS.darkMoralCap&&sin>=GROUP_THRESHOLDS.darkSinLowMoral)?2:
  firstMax(skills.map(i16))===7&&i16(art)>=GROUP_THRESHOLDS.artMin?1:
  spread<GROUP_THRESHOLDS.balancedSpreadMax?3:dominant===0?4:dominant===1?5:dominant===2&&!marriagePrimary?6:7
 return {group,tier,dominant,peak,spread}
}
// 86:4C5, 5BD, 664, 6F1. The single-evaluation groups.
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
 const keys=WORK_EXP_KEYS
 const xp=keys.map((key,i)=>{
  const n=i16(s[key]??0)
  return workWeightScore(i,n)
 })
 return xp
}
function workPeak(s){
 return Math.max(0,...workScores(s))
}
// 60:0794 / 61:094F increment once per completed painting/dance period.
function artCoursePeriods(s,kind){
 return i16((s.log??[]).filter(p=>p.job===kind).length)
}

// 86:0279, 06FF, 0752. Use signed words, not display scores.
function careerCode(result,s,input=careerInput(s)){
 const {group,tier}=result
 const [warrior,magic]=input.ratings.map(i16)
 const temperament=i16(s.temperament),charm=i16(s.charm),intellect=i16(s.intelligence)
 const conversation=i16(s.conversationHidden),service=i16(s.serviceHidden)
 if(group===1){
  if(conversation>=80&&s.bag?.includes(38))return 64
  if(intellect>=300)return 65
  return artCoursePeriods(s,'painting')>=artCoursePeriods(s,'dance')?66:67
 }
 if(group===2){
  if(i16(input.sin)>=500&&warrior>=300&&magic>=200)return 74
  if(warrior>=210)return temperament<200?70:charm>=200?68:69
  if(temperament>=200&&conversation>=70&&charm>=200&&service>=70)return 71
  return charm<200&&conversation>=70?72:73
 }
 if(group===3){
  if(tier===1)return temperament>=800?1:2
  if(tier===2||tier===3){
   // 86:0A23 starts with intelligence itself (even if negative).
   const dimensions=[intellect,i16(s.moral),i16(s.faith)]
   const peak=dimensions.indexOf(Math.max(...dimensions))
   return (tier===2?5:8)-peak
  }
  const work=workScores(s)
  if(Math.max(...work)<10)return tier===4?23:38
  return firstMax(work)+(tier===4?9:24)
 }
 return dominantCareerCode(result,s)
}
const balancedVariants=Object.freeze([
 ['moral',500,100],['moral',500,200],['moral',500,100],
 ['intelligence',500,100],['sense',500,100],['faith',400,100],
 ['intelligence',400,100],['sense',300,100],['hidden',90,50],
 ['cleaningHidden',80,50],['stamina',400,100],['devotion',600,150],
 ['cookingHidden',80,50],['fitness',700,200],['artHidden',80,50],
 ['artHidden',80,50],['fightHidden',80,50],['intelligence',400,100],
 ['intelligence',400,100],['charm',400,100],['charm',500,100],
 ['charm',500,100],['moral',400,100],['stamina',300,100],
 ['stamina',300,100],['stamina',400,150],['devotion',500,150],
 ['cookingHidden',80,50],['fitness',400,150],['artHidden',80,50],
 ['stamina',400,150],['stamina',400,200],['stamina',200,80],
 ['conversationHidden',80,50],['charm',400,100],['charm',500,100],
 ['charm',500,100],['familyRelation',80,30]
])
const lateVariants=Object.freeze([
 ['sense',250,100],['sense',300,150],['sense',400,200],null,null,
 ['warriorRating',320,250],['intelligence',200,100],['bust',8500,8000],
 ['intelligence',250,150],['charm',250,100],null
])
const balancedScores=Object.freeze([500,400,350,320,300,150,200,120])
const lateScores=Object.freeze([100,100,100,100,-150,-500,-350,-350,-350,-350,-1000])
function careerDetail(code,s,input=careerInput(s)){
 if(!Number.isInteger(code)||code<1||code>74)throw RangeError('invalid occupation')
 if(code>=39&&code<=63)return dominantCareerDetail(code,s)
 let variant=3
 if(code===67)variant=i16(s.stamina)<150?3:i16(s.sense)>=200?1:2
 else if(code===68){
  const conversation=i16(s.conversationHidden)>=80,art=i16(input.art)>=80
  variant=conversation&&art?1:conversation||art?2:3
 }else if(code!==74){
  const [field,high,mid]=(code<39?balancedVariants[code-1]:lateVariants[code-64])
  const value=i16(field==='devotion'?add16(s.moral,s.faith):
   field==='fitness'?add16(s.stamina,s.strength):
   field==='artHidden'?input.art:field==='hidden'?(s.familyWord8a69??s.hidden):
   field==='warriorRating'?input.ratings[0]:field==='bust'?(s.careerBustWord??appearance(s).bust):s[field])
  variant=value>=high?1:value>=mid?2:3
 }
 // v1 used the unscored public shape for code 38. Keep old action tapes byte-compatible.
 if(code===38)return {code,variant}
 return {code,variant,occupationScore:code<=8?balancedScores[code-1]:code<24?100:code<39?50:lateScores[code-64]}
}
function occupation(s){
 const input=careerInput(s)
 return careerDetail(careerCode(careerGroup(input),s,input),s,input)
}
// Original 86:00E9 can select F7 even when the selected career itself isn't 74.
function careerPresentationCode(s){
 const {ratings,sin}=careerInput(s)
 return s.ending.code===74||(i16(sin)>=500&&ratings[0]>=300&&ratings[1]>=200)?74:s.ending.code
}
Object.assign(module.exports,{occupation,workPeak,workScores,workRequiredCount,careerCode,careerDetail,careerPresentationCode,TIER_THRESHOLDS,GROUP_THRESHOLDS,RATING_SKILL_KEYS,WORK_EXP_KEYS,BRANCH_THRESHOLDS})
