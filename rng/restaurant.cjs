'use strict'
const {add16,sub16,u16}=require('./win16-width.cjs')
const {debitWalletFloor}=require('./wallet.cjs')
const {effectiveDiscountWord}=require('./castle-fidelity.cjs')
// Original 83:205D menu. Weight units are hundredths of a kilogram.
const meals=Object.freeze([
 [39,80,'蛋糕',50,100,0],[40,120,'海鮮特餐',30,30,0],[41,200,'雞肉特餐',0,120,15]
].map(Object.freeze))
function mealCost(row,word){
 return row[1]-Math.trunc(row[1]*Math.min(50,Math.max(0,Math.trunc(word/100)*5))/100)
}
function mealDate(s){const {year,month,day}=s.date;return year+'/'+month+'/'+day}
function mealPurchase(s,id){
 const row=meals.find(x=>x[0]===id)
 if(!row)throw Error('沒有這道餐點')
 if(s.restaurantDebt)throw Error('請先到餐廳打工抵餐費')
 if(s.lastMeal===mealDate(s))throw Error('今天已經用過餐')
 const cost=mealCost(row,effectiveDiscountWord(s))
 // 84:078D/0888: the meal has already taken effect; there is no partial debit.
 const unpaid=s.gold<cost
 const stress=Math.max(0,sub16(s.stress,row[3]))
 return {state:{...s,lastMeal:mealDate(s),gold:unpaid?s.gold:debitWalletFloor(s.gold,cost),stress,
  ...(unpaid?{restaurantDebt:true,unpaidMeals:u16((s.unpaidMeals??0)+1)}:{}),
  stamina:add16(s.stamina,row[5]),mealWeightDelta:add16(s.mealWeightDelta??0,row[4])},
  receipt:{id,cost,...(unpaid?{unpaid:true}:{}),relief:s.stress-stress,weight:row[4],stamina:row[5]}}
}
module.exports={meals,mealCost,mealDate,mealPurchase}
