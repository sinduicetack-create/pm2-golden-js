'use strict'
const {clothingStock,marketStock,price,applyMarketCarry}=require('./town.cjs')
const {meals}=require('./restaurant.cjs')
const {debitWalletFloor}=require('./wallet.cjs')
const {i16,add16,sub16}=require('./win16-width.cjs')

// Isolated event 52 settlement, 83:3AFF–40AF. General goods do not
// reroll; clothing is redrawn using the pre-discount shelf price.
const outer=Object.freeze([null,'general','clothes','meal'])
const carryGoods={18:['sense',5],19:['temperament',10],20:['intelligence',8],21:['sense',12]}
const hasBagSpace=s=>(s.bag?.length??0)<50
function finishAllowanceOuting(s,draw){
 const first=hasBagSpace(s)?draw(1,3):3
 const kind=outer[first===2&&s.gold<250?1:first]
 const shelf=kind==='general'?marketStock:kind==='clothes'?clothingStock:meals
 let row=shelf[draw(1,shelf.length)-1]
 while(kind==='clothes'&&s.gold<row[1])row=shelf[draw(1,shelf.length)-1]
 const [id,base]=row,cost=price(id,i16(s.discountWord??0),shelf)
 const gold=debitWalletFloor(s.gold,cost)
 const receipt={kind,id,base,cost,paid:s.gold-gold,date:{...s.date}}
 if(kind==='meal'){
  const [, , ,relief,weight,stamina]=row
  s.stress=Math.max(0,sub16(s.stress,relief))
  s.stamina=add16(s.stamina,stamina)
  s.mealWeightDelta=add16(s.mealWeightDelta??0,weight)
 }else{
  s.bag=[...(s.bag??[]),id]
  const effect=kind==='general'&&carryGoods[id]
  // Replay logs that predate this explicit action keep their historical result.
  if(kind==='general'&&s.allowanceMarketRules)applyMarketCarry(s,id)
  else if(effect){
   const [field,delta]=effect
   s[field]=add16(s[field]??0,delta)
  }
 }
 s.gold=gold
 s.allowanceOutings=add16(s.allowanceOutings??0,1)
 s.lastAllowanceOuting=receipt
 return receipt
}
// The ordinary rest completion (118:00E0 -> event 52) reads
// cached health, then checks the actual wallet. A pending allowance bypasses the die.
function restAllowanceGate(s,{illness,trouble},draw){
 const pending=!!s.parentalAllowanceRebel
 delete s.parentalAllowanceRebel
 return illness<90&&s.gold>=200&&(pending||(trouble>=1&&draw(1,100)<=trouble))
}
module.exports={finishAllowanceOuting,restAllowanceGate}
