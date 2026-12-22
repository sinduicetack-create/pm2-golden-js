'use strict'
const {i16}=require('./win16-width.cjs')
const {castleGuard,castleVisitors,knightAudience,castleDateRoster}=require('./castle.cjs')
const data=require('./castle-dialogue-cues.json')
const shift=Object.freeze({knight:['general','近衛騎士'],general:['minister','將軍'],minister:['bishop','大臣'],bishop:['favorite','主教'],favorite:['queen','寵妃'],queen:['king','王妃'],king:['jester','國王']})
const castleOriginalVisitors=Object.freeze(Object.fromEntries(Object.entries(shift).map(([key,[old,name]])=>[key,Object.freeze({...castleVisitors[old],name})])))
const castleOriginalRoster=Object.freeze(['guard',...Object.keys(castleOriginalVisitors),'jester','officer'])
function castleOriginalAudience(person,manners,stat,relation){
 if(person==='guard')return castleGuard(manners,stat,relation)
 if(person==='jester')return {...knightAudience(stat,relation),socialBefore:i16(relation)}
 if(!Object.hasOwn(castleOriginalVisitors,person))throw Error('unsupported original castle audience')
 const ref=castleOriginalVisitors[person]
 if(i16(manners)<ref.manners)return {result:'refused',gain:0}
 const room=i16(ref.cap-i16(relation))
 if(room<=0)return {result:'full',gain:0}
 return {result:'talked',gain:Math.min(room,ref.perVisit,Math.trunc(i16(stat)/ref.divisor))}
}
function castleOriginalMenu(date,visits=0){
 const roster=castleDateRoster(date,visits)
 return castleOriginalRoster.filter(person=>person!=='jester'&&person!=='officer'||roster[person])
}
function castleOriginalCues(s){
 let segment,rows,number
 if(s.phase==='castle'){
  segment=16; rows=data.entrance[(s.castleCount??1)===1?'first':'repeat']
 }else if(s.phase==='castle-guard'&&s.castleVisit){
  const v=s.castleVisit,person=v.person??'guard'
  segment=16
  if(person==='jester'){
   const branch=v.result==='refused'?'refused':v.socialCost<=0?'zero':v.socialBefore>15?'socialHigh':'socialLow'
   rows=data.audience.jester[branch]
   number=v.socialCost
  }else{
   const branch=v.result!=='talked'?v.result:v.gain>0?'gain':'zero'
   rows=data.audience[person]?.[branch]
   number=v.gain
  }
 }else if(s.phase==='castle-officer'||s.phase==='castle-officer-result'){
  segment=77
  const scene=data.officer[s.officerVisits===1?'first':'repeat']
  rows=scene[s.phase==='castle-officer'?'ask':s.officerReply?'yes':'no']
 }else if(s.phase==='jester-home'){
  segment=63; rows=data.jesterHome[s.jesterHomeVisits-1]
 }
 return (rows??[]).map(([text,arg])=>({segment,text,args:arg?[arg==='number'?String(number):s[arg]]:[]}))
}
function connections(s){
 if(!s)return 10
 let sum=10+i16(s.guardRelationship??0)
 const rels=s.castleOriginalRelations||{}
 for(const v of Object.values(rels))sum+=i16(v??0)
 return Math.max(0,Math.min(1000,sum))
}
function effectiveDiscountWord(s){
 if(!s)return 0
 if(s.discountWord!==undefined)return i16(s.discountWord)
 const c=connections(s)
 return c>=100?c:0
}
module.exports={castleOriginalVisitors,castleOriginalRoster,castleOriginalAudience,castleOriginalMenu,castleOriginalCues,castleOriginalSegments:data.segments,connections,effectiveDiscountWord}
