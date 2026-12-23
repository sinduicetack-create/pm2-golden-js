'use strict'
const {i16,add16,percentLong16}=require('./win16-width.cjs')
const {creditWallet}=require('./wallet.cjs')
// 25:0DD0–0EF3; variation 13:0E0C uses a signed low-word product.
function cookingVariation(base,draw){
 const n=Math.trunc(i16(60*i16(base))/100)
 const rolled=draw(0,n)
 return Math.max(0,i16(rolled-Math.trunc(n/2)+base))
}
// 25:1503 swaps two 1-based slots exactly twenty times, before 25:0DD0.
function cookingServingOrder(draw){
 const ids=[1,2,3,4,5,6]
 for(let i=0;i<20;i++){
  const a=draw(1,6)-1,b=draw(1,6)-1
  ;[ids[a],ids[b]]=[ids[b],ids[a]]
 }
 return ids.slice(0,3)
}
function cookingContest(s,draw){
 const rows=[[s.sense,s.cookingHidden??0],[s.rivals['8B27'],s.rivals['8B25']],[150,85],[130,75],[125,75],[135,75]]
 const scores=rows.map(([sense,cooking])=>cookingVariation(percentLong16(sense,cooking),draw))
 const pool=scores.slice()
 const top=()=>{
  let idx=0,score=0
  for(let i=0;i<pool.length;i++)if(pool[i]>score){idx=i;score=pool[i]}
  return {entry:idx+1,score}
 }
 const first=top()
 if(s.secretRecipe){first.entry=1;first.score=add16(first.score,draw(1,90)+10)}
 pool[first.entry-1]=0
 const second=top();pool[second.entry-1]=0
 const third=top()
 const rankings=[first,second,third]
 const awards=rankings.flatMap(({entry},i)=>entry===1?[i+1]:[]).reverse()
 const prize=awards.reduce((sum,i)=>sum+[0,3000,1000,500][i],0)
 const evaluation=awards.reduce((sum,i)=>sum+[0,40,25,15][i],0)
 return {scores,rankings,prize,evaluation,item:awards.includes(1)&&(s.bag?.length??0)<50?34:null}
}
function settleCooking(s,r){
 return {...s,gold:creditWallet(s.gold,r.prize),householdFestivalBonus:add16(s.householdFestivalBonus??0,r.evaluation),
  bag:r.item?[...s.bag??[],r.item]:s.bag}
}
// 7:051C is before both egg checks. Only evaluate it while an egg event is pending.
function priorEggGate(s,health,draw){
 if(s.age>=18||(s.age===17&&(s.birth.month-s.date.month+12)%12<=3&&s.date.month!==s.birth.month)||health.illness>=90)return false
 if(health.trouble>=60&&draw(1,20)===4)return true
 if(!s.sense||s.sense<Math.max(s.stamina,s.strength,s.intelligence,s.temperament,s.charm,s.faith,s.sin??0))return false
 return draw(1,s.moral<20?4:Math.trunc(s.moral/4))===1
}
function consumeEgg(s,field){
 const index=s.bag?.indexOf(34)??-1
 if(index<0||!['stamina','sense'].includes(field))throw Error('缺少天堂鳥的蛋')
 s.bag.splice(index,1)
 s[field]=add16(s[field],field==='stamina'?50:100)
}
// 7:076D and 65:01EF: the household branch of the specializations visit.
function recipeGate(s,household){
 const stage=s.recipeStage??0, xp=add16(add16(s.houseworkExp??0,s.restaurantExp??0),s.tavernExp??0)
 return Number.isInteger(stage)&&stage>=0&&stage<4&&xp>=[15,30,60,120][stage]&&i16(household)>=[100,200,300,400][stage]
}
function settleRecipeStage(s){
 const stage=s.recipeStage??0
 if(!Number.isInteger(stage)||stage<0||stage>3)throw RangeError('recipe stage')
 if(stage===3&&(s.bag?.length??0)>=50)return s
 return {...s,recipeStage:stage+1,...(stage===3?{bag:[...(s.bag??[]),32]}:{})}
}
module.exports={priorEggGate,consumeEgg,cookingVariation,cookingServingOrder,cookingContest,settleCooking,recipeGate,settleRecipeStage}
