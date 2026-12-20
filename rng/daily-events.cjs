'use strict'
const {scandalOutcome}=require('./scandal-outcome.cjs')
const {healthStatus}=require('./health.cjs')
const {creditWallet}=require('./wallet.cjs')
const {add16,i16}=require('./win16-width.cjs')
const stats=['stamina','strength','intelligence','temperament','charm','moral','faith','sin','sense']
const values=s=>stats.map(k=>i16(s[k]??0))
const first=v=>v.indexOf(Math.max(...v))
const month=d=>d.year*12+d.month
// 67:1A62–1B32, 1BDD. Candidate #4 is absent. These are strict lower bounds.
const bounds=[166,158,136,185,150,165,131,150,203,178,145,103,224]
function dispatch(s,kind,ratings,draw){
 const d=s.daily, birthday=s.age>d.age, parent=s.date.year>d.parentYear
 d.age=s.age;d.parentYear=s.date.year
 if(birthday||parent&&s.familyRelation>=60)return {id:birthday?(parent&&s.familyRelation>=60?55:56):57}
 if(kind===3)return null
 const fight=Math.max(ratings[0],ratings[1])
 if(!healthStatus(s).sick&&fight>=200&&draw(1,fight<300?20:10)===2){
  const pool=bounds.flatMap((min,i)=>fight>min?[111+i]:[])
  if(pool.length){
   const target=pool[draw(1,pool.length)-1]
   return {id:21,target,opponent:target-109+Number(target>=113)}
  }
  return null
 }
 const v=values(s)
 if(s.age===14&&!d.rival&&kind===0&&Math.max(...ratings)>=150){
  d.rival=first(ratings)+1
  const stress=s.stress
  s.stress=0
  return {id:24,rival:d.rival,stat:first(v.filter((_,i)=>i!==5&&i!==7))+1,stress}
 }
 if(s.charm<Math.max(...v))return null
 if(!d.amount&&kind===1&&s.age>=15&&s.charm>=3&&draw(1,10)===1){
  const offer=Math.trunc(s.charm/3),roll=draw(1,100)
  d.amount=roll>=i16(Math.trunc(100*s.moral/offer))?offer:0
  return {id:20,roll,offer,accepted:!!d.amount}
 }
 if(s.age>=14&&!d.since&&draw(1,10)===1){
  const r=scandalOutcome(s,draw)
  if(r.setsFlag)d.since={...s.date}
  return {id:23,...r}
 }
 return null
}
// 6:13E0. This precedes the monthly relationship refresh.
function follow(s,discourage,draw){
 const d=s.daily
 if(!d.amount)throw Error('沒有待處理的提議')
 if(discourage){
  s.familyRelation=Math.min(100,(s.familyRelation??0)+5)
  if(draw(1,100)<s.familyRelation){d.amount=0;return}
 }
 s.temperament=Math.max(0,add16(s.temperament,-draw(1,10)))
 s.moral=Math.max(0,add16(s.moral,-draw(5,20)))
 s.gold=creditWallet(s.gold,d.amount)
}
function refresh(s,extra=false){
 const d=s.daily
 if(!d.since||(!extra&&d.refresh===month(s.date)))return
 if(!extra)d.refresh=month(s.date)
 if(month(s.date)-month(d.since)>=3&&(first(values(s))===4||s.familyRelation>=60)){
  delete d.since
  return
 }
 for(const k of ['officerRelation','familyRelation','butler'])s[k]=Math.max(0,(s[k]??0)-2)
}
// The native ratings are totals. Apply only the difference to the web projection.
function reduceRatings(s,ratings,missing){
 const loss=ratings.map(x=>missing?Math.trunc(x/10):x-Math.trunc(x/10))
 s.warrior-=loss[0]
 s.magic-=loss[1]
 s.socialRatingPenalty=(s.socialRatingPenalty??0)+loss[2]
 s.householdFestivalBonus=(s.householdFestivalBonus??0)-loss[3]
 if(!missing){s.sin=0;s.stress=0}
 return loss
}
module.exports={dispatch,follow,refresh,reduceRatings}
