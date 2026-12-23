'use strict'
const {i16}=require('./win16-width.cjs')
const {careerGroup,careerInput,careerPresentationCode}=require('./career-ending.cjs')
const reviewTracks=Object.freeze([
 Array.from({length:24},(_,i)=>285+i),
 [...Array.from({length:17},(_,i)=>309+i),...Array.from({length:7},(_,i)=>302+i)],
 Array.from({length:24},(_,i)=>326+i)
])
const schoolGroup=[0,0,0,0,1,1,1,2,2,2,1]
const workGroup=[0,0,1,0,0,1,0,1,1,1,0,0,2,2]
const careerLine=[23,24,18,19,20,21,22]
const studies=['science','poetry','theology','strategy','sword','combat','magic','etiquette','painting','dance','expedition']
const occupations=['experience','innExp','farmExp','churchExp','restaurantExp','lumberExp','hairdresserExp','constructionExp','huntingExp','graveyardExp','tutorExp','tavernExp','cabaretExp','nightclubExp']
function assessRaw({sin,illness,studyIndex,studyTier,workIndex,workTier,careerGroup:group}){
 sin=i16(sin);illness=i16(illness)
 if(sin<0)return []
 const voice=reviewTracks[sin<=5?0:sin<=150?1:2], indices=[]
 if(illness>=0)indices.push(illness<10?1:illness<50?2:3)
 if(studyTier===4)indices.push(10)
 if((studyTier===2||studyTier===3)&&schoolGroup[studyIndex-1]!==undefined)
  indices.push((studyTier===2?4:7)+schoolGroup[studyIndex-1])
 if(workTier===4)indices.push(17)
 if((workTier===2||workTier===3)&&workGroup[workIndex-2]!==undefined)
  indices.push((workTier===2?11:14)+workGroup[workIndex-2])
 if(careerLine[group-1]!==undefined)indices.push(careerLine[group-1])
 return indices.map(i=>voice[i-1])
}
function firstPeak(list,base,indexBase){
 let value=base,index=indexBase
 list.forEach((e,i)=>{const word=i16(e);if(word>value){value=word;index=indexBase+i}})
 return {index,tier:value>=25?2:value>=10?3:4}
}
function endingAssessment(s){
 if(s?.phase!=='ending'||!s.ending||careerPresentationCode(s)===74)return []
 const counters=Object.fromEntries(studies.map(name=>[name,0]))
 for(const {job} of s.log??[])if(Object.hasOwn(counters,job))counters[job]++
 const school=firstPeak(studies.map(k=>counters[k]),0,1)
 const work=firstPeak(occupations.map((k,i)=>{
  const n=i16(s[k]??0)
  return i16(i<9?n:i===9?n+Math.trunc(n/2):i<12?n*2:i===12?2*n+Math.trunc(n/2):n*4)
 }),0,2)
 return assessRaw({sin:s.sin??0,illness:s.preparedBodyBurdenWord??s.preparedBodyBurden??0,
  studyIndex:school.index,studyTier:school.tier,workIndex:work.index,workTier:work.tier,careerGroup:careerGroup(careerInput(s)).group})
}
// 11:193B and 10:04FC style 1. The 8-row brush resource bits are already
// normalized by the local ISO loader; these are elapsed *original* ticks.
function openingFinaleStage(ticks,count){
 const brushStart=180,brushEnd=brushStart+10*count,creditTick=brushEnd+60
 const index=ticks<60?0:ticks<brushStart?1:ticks<brushEnd?2+Math.floor((ticks-brushStart)/10):ticks<creditTick?2+count:3+count
 return {index,brushIndex:index>=2&&index<2+count?index-2:null,showCredit:index===3+count,creditTick,endTick:creditTick+180}
}
module.exports={assessRaw,endingAssessment,openingFinaleStage}
