'use strict'
const {courses}=require('./course-oracle.json')
const {i16,sub16}=require('./win16-width.cjs')
const {debitWalletFloor}=require('./wallet.cjs')
const ids=['science','poetry','theology','strategy','sword','combat','magic','etiquette','painting','dance']
const courseNames=Object.fromEntries(ids.map((id,i)=>[id,courses[i].name]))
const fields={'7D27':'intelligence','7D2F':'faith','7CDB':'magicDefenseHidden','7D33':'sense','7CDF':'artHidden','7D29':'temperament','7CD1':'fightHidden','7CD3':'swordHidden','7CD5':'defenseHidden','7CD7':'magicHidden','7CD9':'magicPowerHidden','7CDD':'mannerHidden','7D2B':'charm','7D23':'stamina'}
function course(id,log){
 const c=courses[ids.indexOf(id)]
 if(!c)return null
 const count=log.filter(p=>p.job===id).length
 const level=c.tierThresholdInputs.filter(n=>count>=n).length
 return {...c.tiers[level-1],level}
}
// 52–61 share a one-in-five failure override from 7DD9, not the job
// delinquency roll. 7DBD and 7DBF select the failure animation only.
function coursePass(passed,scandal,draw){
 return scandal?draw(1,100)>20&&passed:passed
}
function courseClip(passed,illness,trouble){
 return passed?0:illness<30&&trouble>=30?2:1
}
// Ordinary effects plus the separately verified 7DD9 branch.
function lesson(s,t,draw,conditions){
 if(s.gold<t.fee)throw Error('學費不足，未套用這次安排')
 const half=Math.trunc(s.stamina/2)
 const bad=draw(0,s.stress),good=draw(0,half)
 const pass=coursePass(half+good>=bad,conditions?.scandal,draw)
 if(pass)for(const x of t.statChangeInputs){
  const key=fields[x.field]
  if(!key)throw Error('未辨識的課程欄位')
  const v=x.min+draw(1,x.max-x.min+1)-1
  const old=s[key]??0
  s[key]=x.operation==='add'?i16(old+v):Math.max(0,i16(old-v))
 }
 s.work++;s.wins+=Number(pass);s.stress=i16(s.stress+1)
 s.gold=debitWalletFloor(s.gold,t.fee)
 return pass
}
function church(s,draw){
 s.faith=i16(s.faith+2);s.moral=i16(s.moral+1)
 s.sin=Math.max(0,i16((s.sin??0)-2))
 s.stress=i16(s.stress+1);s.work++
 s.score=i16(s.stamina-draw(0,s.stress));s.ok=+(s.score>=10)
 if(s.ok){s.wins++;s.wage=i16(s.wage+s.rate)}
}
// Original 118:0630-0652. This does not model the subsequent event dispatcher.
// Expose the separately verified word to tests without assuming its gameplay meaning.
function freeActionDay(stress, word8a65){
 return {stress:Math.max(0,sub16(stress,5)),word8a65:Math.max(0,sub16(word8a65,1))}
}
module.exports={courseIds:Object.freeze(ids),courseFieldMap:Object.freeze(fields),coursesOracle:Object.freeze(courses),courseNames,course,lesson,church,freeActionDay,coursePass,courseClip}
