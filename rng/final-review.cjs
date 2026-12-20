'use strict'
const {careerInput}=require('./career-ending.cjs')
const {marriageCandidates,marriageScore}=require('./butler-ending.cjs')
const {i16,add16,sub16}=require('./win16-width.cjs')
const scoreCaption=0x8fc
function scoreRank(total){
 const n=i16(total)
 return n>=1000?0x104b:n>=700?0x1074:n>=400?0x1097:n>=50?0x10bc:0x10db
}
// 86:1301, 138F..1892. The no-spouse path alone calls 1301. The
// occupation score slot starts at zero, notably for occupation 38.
function originalReviewScore({stats,sin,careerScore,variant,partner,moral,charm}){
 if(!Array.isArray(stats)||stats.length!==8)throw new RangeError('Expected original eight review attributes')
 const base=sub16(Math.trunc(stats.reduce(add16,0)/8),sin)
 const resultVariant=({1:300,2:100,3:-10})[variant]??0
 const single=!partner&&i16(moral)>=30?(i16(charm)>=200?40:20):0
 const marriage=marriageScore(partner)
 const total=[base,careerScore,resultVariant,single,marriage].reduce(add16,0)
 return {total,base,occupation:i16(careerScore),resultVariant,single,marriage,rank:scoreRank(total)}
}
function recapAssessment(s){
 if(s?.phase!=='ending'||!s.ending||!Number.isInteger(s.ending.code)||s.ending.code<1||s.ending.code>74)
  throw new RangeError('Recognized final campaign required')
 const {primary}=marriageCandidates(s)
 return originalReviewScore({stats:[s.stamina,s.strength,s.intelligence,s.temperament,s.charm,s.moral,s.faith,s.sense],
  sin:s.sin,careerScore:s.ending.occupationScore??0,variant:s.ending.variant,partner:primary,moral:s.moral,charm:s.charm})
}
const source=Object.freeze({segment:88,offset:821760,length:7463,sha256:'319710525adaa58d0ced5f3a7fc8c3080499038618a390ba9afb372eae77587c'})
const gaps=[4,3,2,1,1,0,0,0,0,0,0,1,1,1,1,1,0,3,2,1,0,1,1,1,0,0,0,0,0,1,0,0,0,1,1,0,1,1,1,1,1,0,1,9,1,0]
// 88:1903..1d26 formats the ordered CP950 credit rows; 88:040B
// renders each at current y+13, then increases y by 18*(gap+1).
const creditRows=[]
let y=0x144
for(const [i,gap] of gaps.entries()){
 creditRows.push(Object.freeze({text:i===45?0x18ce:0x11c5+i*40,gap,y:y+13}))
 y+=18*(gap+1)
}
Object.freeze(creditRows)
const creditPan=Object.freeze({x:32,y:204,width:320,height:284,sourceX:160,sourceY:98,step:2,ticksPerStep:6,lastY:y-160})
function recapValues(s){
 if(s?.phase!=='ending'||!s.ending)throw new RangeError('Final campaign required')
 const ratings=careerInput(s).ratings
 const w=x=>Number.isFinite(x)?x:0
 const values=[
  [0x4d0,s.stamina],[0x4e8,s.strength],[0x500,s.intelligence],[0x518,s.temperament],
  [0x530,s.charm],[0x548,s.moral],[0x560,s.faith],[0x578,s.sin],[0x590,s.sense],
  ...[0x5a8,0x5f2,0x63c,0x686].map((id,i)=>[id,ratings[i]]),
  [0x8b4,s.familyRelation],[0x8cc,s.butler],[0x8e4,s.officerRelation]
 ]
 return values.map(([text,value])=>({text,value:w(value)}))
}
module.exports={source,creditRows,creditPan,recapValues,scoreCaption,scoreRank,originalReviewScore,recapAssessment}
