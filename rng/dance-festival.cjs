'use strict'
const {i16,add16,sub16}=require('./win16-width.cjs')
const {creditWallet}=require('./wallet.cjs')
const {cookingVariation}=require('./cooking-festival.cjs')
const {healthStatus}=require('./health.cjs')
const {appearance}=require('./physique.cjs')
const ages={47:13,48:14,49:13,50:15,52:14,53:15}
const costumeIds=[46,47,48,49,50,51,52,53]
function danceCostume(id,age,heavy){
 const allowed=costumeIds.includes(id)
 return {allowed,minAge:ages[id]??0,tooYoung:allowed&&age<(ages[id]??0),tooHeavy:allowed&&!!heavy&&[47,48,49,52,53].includes(id)}
}
function danceOutfits(s){
 const heavy=appearance(s).form==='heavy'
 return [...new Set(s.bag??[])].filter(id=>danceCostume(id,s.age,heavy).allowed)
}
function canDance(s){
 const heavy=appearance(s).form==='heavy'
 return danceOutfits(s).some(id=>{const f=danceCostume(id,s.age,heavy);return !f.tooYoung&&!f.tooHeavy})
}
// 26:232B makes no costume-index assignment for item 51. Derive the
// last accepted look from the action tape rather than changing old saves.
function danceVisualDress(dress,history){
 if(dress!==51)return dress
 let performed=false
 for(let i=history.length-2;i>=0;i--){
  const action=history[i]
  if(action==='festival-dance-perform'||action==='festival-dance-original'){performed=true;continue}
  if(!performed||!action.startsWith('festival-dress:'))continue
  const id=Number(action.slice(15))
  if(id!==51&&costumeIds.includes(id))return id
  performed=false
 }
 return 46
}
function danceOrder(draw,noGuest=false){
 const shuffle=(ids,n)=>{
  for(let i=0;i<20;i++){
   const a=draw(1,n)-1,b=draw(1,n)-1
   ;[ids[a],ids[b]]=[ids[b],ids[a]]
  }
  return ids
 }
 const sideline=shuffle([6,7,8,9,11,10],noGuest?5:6)
 const lineup=shuffle([...sideline.slice(0,3),2,3,4,5],7)
 return [...lineup,1]
}
const contestants={2:[82,140],3:[75,120],4:[70,175],6:[50,108],7:[35,185],8:[28,152],9:[25,62],10:[68,42],11:[86,125]}
function danceScores(s,order,draw){
 const h=healthStatus(s)
 return order.map(entry=>{
  const [art,charm]=entry===1?[sub16(s.artHidden??s.art,h.illness),sub16(s.charm,h.trouble)]:
   entry===5?[i16(s.rivals['8B13']),i16(s.rivals['8B11'])]:contestants[entry]
  const artistry=cookingVariation(art,draw),grace=cookingVariation(charm,draw)
  const ministerBonus=s.dancePartnerBonus??Math.min(100,Math.max(0,i16(s.castleOriginalRelations?.minister??0)))
  return {entry,artistry,grace,total:add16(add16(artistry,grace),entry===1?ministerBonus:0)}
 })
}
function danceAwards(scores){
 const pick=(field,exclude)=>{
  let idx=0,value=0
  for(let i=0;i<scores.length;i++){
   if(!exclude.includes(i)&&scores[i][field]>value){idx=i;value=scores[i][field]}
  }
  return idx
 }
 const grand=pick('total',[]),artistic=pick('grace',[grand]),technical=pick('artistry',[grand,artistic])
 return [technical,artistic,grand].map(i=>scores[i].entry)
}
function danceContest(s,draw){
 const scores=danceScores(s,danceOrder(draw,!!s.danceGuestAbsent),draw)
 const winners=danceAwards(scores)
 const own=winners.map(x=>x===1)
 return {scores,winners,prize:own.reduce((sum,v,i)=>sum+(v?[500,1000,3000][i]:0),0),
  evaluation:own.reduce((sum,v,i)=>sum+(v?[20,20,40][i]:0),0),
  item:own[2]&&(s.bag?.length??0)<50?33:null}
}
function settleDance(s,r){
 const awarded=r.item===33&&(s.bag?.length??0)<50
 const settled={...s,gold:creditWallet(s.gold,r.prize),socialFestivalBonus:add16(s.socialFestivalBonus??0,r.evaluation),
  bag:awarded?[...s.bag??[],33]:s.bag}
 // 26:0F1B → 82:1423 → 12:0D20 → 13:048A, on successful insertion.
 if(awarded&&s.dancePrizeRules)settled.temperament=Math.max(0,add16(s.temperament,25))
 return settled
}
module.exports={danceCostume,danceVisualDress,danceOutfits,canDance,danceOrder,danceScores,danceAwards,danceContest,settleDance}
