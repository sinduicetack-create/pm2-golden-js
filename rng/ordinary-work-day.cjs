'use strict'
const {i16,add16,sub16}=require('./win16-width.cjs')
// The ordinary instruction path, up to attendance/outcome. Presentation,
// special events, and injuries after this boundary are tested separately.
const plans={
 nursery:[3,[['hidden','+?'],['sense',1],['charm',-1]],[['stamina',20]]],
 farm:[3,[['stamina',1],['strength',1],['temperament',-1]],[['stamina',30]]],
 church:[1,[['faith',2],['moral',1],['sin',-2]],[['stamina',10]]],
 job43:[5,[['cookingHidden','+?'],['conversationHidden','+?'],['intelligence',-2]],[['stamina',60],['charm',50]]],
 housework:[1,[['serviceHidden','+?'],['familyRelation','+r'],['cleaningHidden','+?'],['cookingHidden','+?'],['sense',-2]],[['stamina',5]]],
 job34:[2,[['cleaningHidden','+?'],['fightHidden','-?']],[['stamina',30]]],
 job37:[2,[['cookingHidden','+?'],['fightHidden','-?']],[['cookingHidden',50]]],
 job38:[4,[['strength',2],['temperament',-2]],[['strength',80]]],
 hairdresser:[3,[['sense',1],['strength',-1]],[['art',40]]],
 job39:[3,[['stamina',2],['charm',-1]],[['stamina',80],['art',30]]],
 job40:[3,[['stamina',1],['fightHidden','+?'],['temperament',-1],['hidden',-1],['sin','+?']],[['stamina',80],['intelligence',40]]],
 job41:[5,[['magicDefenseHidden','+?'],['sense',1],['charm',-1]],[['faith',10],['stamina',10]]],
 job42:[7,[['moral',1],['hidden','+?'],['charm',-1]],[['intelligence',120]]],
 job44:[12,[['charm',2],['sin',2],['moral',-3],['faith',-3],['serviceHidden','-?'],['familyRelation',-1]],[['charm',70]]],
 nightclub:[8,[['charm',3],['sin',1],['temperament',-2],['intelligence',-1],['serviceHidden','-?']],[['charm',70],['art',30]]]
}
const normalized=new Set(['fightHidden','magicDefenseHidden','serviceHidden','cleaningHidden','cookingHidden','conversationHidden','familyRelation'])
function ordinaryWorkDay(s,id,draw,conditions){
 const spec=plans[id];if(!spec)throw RangeError('unknown ordinary job')
 const [fatigue,fields,tests]=spec
 for(const [key,op] of fields){
  let d=op
  if(typeof op==='string')d=(op==='-?'?-1:1)*(draw(1,2)-1)
  const v=add16(s[key]??0,d)
  s[key]=normalized.has(key)?Math.min(100,Math.max(0,v)):d<0?Math.max(0,v):v
 }
 s.stress=add16(s.stress,fatigue)
 s.work=add16(s.work,1)
 const scores=tests.map(([key])=>sub16(key==='art'?(s.artHidden??s.art):s[key],draw(0,s.stress)))
 // Only the first score is annulled; the second test and its roll still run.
 if(conditions?.scandal&&draw(1,100)<=20)scores[0]=0
 const trouble=conditions?.trouble??0
 if(trouble>=10&&draw(1,100)<=(trouble>=30?80:40))scores[0]=0
 s.ok=Number(scores.every((v,i)=>v>=tests[i][1]))
 if(s.ok){s.wins=add16(s.wins,1);if(id!=='housework')s.wage=add16(s.wage,s.rate)}
 return scores
}
module.exports={ordinaryWorkDay,ordinaryWorkIds:Object.freeze(Object.keys(plans)),workPlans:Object.freeze(plans)}
