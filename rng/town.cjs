'use strict'
// 83:1B07 + 74*i. Only numeric shop IDs and base prices retained.
const stock=[[1,15],[2,40],[3,130],[4,250],[5,500],[6,1200],[7,2000],[11,98],[12,498],[13,980],[14,2980],[15,4480]]
const {debitWalletFloor}=require('./wallet.cjs')
function price(id,word){
 const row=stock.find(([k])=>k===id)
 if(!row||!Number.isInteger(word))throw Error('商品或折扣欄位錯誤')
 const percent=Math.min(50,Math.max(0,Math.trunc(word/100)*5))
 return row[1]-Math.trunc(row[1]*percent/100)
}
function purchase(s,id){
 const cost=price(id,s.discountWord??0)
 if(s.gold<cost)throw Error('持有金額不足')
 if((s.bag?.length??0)>=50)throw Error('行囊已滿')
 return {...s,bag:[...(s.bag??[]),id],gold:debitWalletFloor(s.gold,cost)}
}
// Seasonal clothes use their own slot. Price is the original shelf base price.
const clothingStock=Object.freeze([[44,70],[45,120]].map(Object.freeze))
function buyClothing(s,id){
 const item=clothingStock.find(([key])=>key===id)
 if(!item)throw Error('服裝店沒有這件商品')
 const cost=item[1],bag=s.bag??[]
 if(s.gold<cost)throw Error('金錢不足')
 if(bag.length>=50)throw Error('背包已滿')
 return {...s,bag:[...bag,id],gold:debitWalletFloor(s.gold,cost)}
}
function wearClothing(s,id){
 if(id!==43&&(!clothingStock.some(([key])=>key===id)||!s.bag?.includes(id)))
  throw Error('背包沒有這件服裝')
 return {...s,outfit:id}
}
module.exports={stock,price,purchase,clothingStock,buyClothing,wearClothing}

// Numeric modifiers from the two equipment tables in guest segment 13.
// Recompute from base values to avoid mutating learned stats on load.
const modifiers={
 1:[0,3],2:[0,6],3:[0,9],4:[-2,12],5:[0,18,-4],6:[0,20],7:[10,20],
 11:[0,0,8],12:[-3,0,14],13:[-15,0,18],14:[0,0,22,15],15:[0,0,2,0,50]
}
function gear(s){
 const w=modifiers[s.weapon]||[],a=modifiers[s.armor]||[]
 const totals=[s.fightHidden,s.swordHidden,s.defenseHidden??0,s.magicDefenseHidden,s.charm]
 const [pSkill,pAtk,pDef,pMDef,charm]=totals.map((base,i)=>Math.max(0,base+(w[i]||0)+(a[i]||0)))
 return {pSkill,pAtk,pDef,pMDef,charm}
}
function equip(s,id){
 if(!s.bag?.includes(id)||!modifiers[id])throw Error('行囊沒有這件裝備')
 const slot=id<10?'weapon':'armor'
 return {...s,[slot]:s[slot]===id?null:id}
}
module.exports.gear=gear
module.exports.equip=equip
