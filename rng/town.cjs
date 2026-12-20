'use strict'
// 83:1B07 + 74*i. Only numeric shop IDs and base prices retained.
const stock=[[1,15],[2,40],[3,130],[4,250],[5,500],[6,1200],[7,2000],[11,98],[12,498],[13,980],[14,2980],[15,4480]]
const {debitWalletFloor}=require('./wallet.cjs')
const {add16,sub16}=require('./win16-width.cjs')
const marketStock=Object.freeze([
 [18,120,'洋娃娃'],[19,500,'茶杯'],[20,120,'書'],[21,400,'詩集'],[16,30,'快癒丸'],[17,100,'雷火彈']
].map(Object.freeze))
function price(id,word,shelf=stock){
 const row=shelf.find(([k])=>k===id)
 if(!row||!Number.isInteger(word))throw Error('商品或折扣欄位錯誤')
 const percent=Math.min(50,Math.max(0,Math.trunc(word/100)*5))
 return row[1]-Math.trunc(row[1]*percent/100)
}
function purchase(s,id,shelf=stock){
 const cost=price(id,s.discountWord??0,shelf)
 if(s.gold<cost)throw Error('持有金額不足')
 if((s.bag?.length??0)>=50)throw Error('行囊已滿')
 return {...s,bag:[...(s.bag??[]),id],gold:debitWalletFloor(s.gold,cost)}
}
// Normal general store uses the native 12:0D20 on-carry effects.
function purchaseMarket(s,id){
 const next=purchase(s,id,marketStock)
 applyMarketCarry(next,id)
 return next
}
function applyMarketCarry(next,id){
 const s=next
 switch(id){
 case 18:next.sense=Math.max(0,add16(s.sense,5));next.stress=Math.max(0,sub16(s.stress,40));break
 case 19:next.temperament=Math.max(0,add16(s.temperament,10));break
 case 20:next.intelligence=Math.max(0,add16(s.intelligence,8));break
 case 21:next.sense=Math.max(0,add16(s.sense,12));break
 }
 return next
}
// Seasonal clothes use their own slot. Price is the original shelf base price.
const wardrobeCatalog=require('./wardrobe-catalog.json')
const outfitNames=Object.freeze(Object.fromEntries(wardrobeCatalog.map(x=>[x.id,x.name])))
const clothingStock=Object.freeze(wardrobeCatalog.filter(x=>x.shop==='clothes').map(x=>Object.freeze([x.id,x.price])))
const mysteryClothing=Object.freeze(Object.fromEntries(['mystery-upper','mystery-lower'].map(
 row=>[row,Object.freeze(wardrobeCatalog.filter(x=>x.shop===row).map(x=>Object.freeze([x.id,x.price])))])))
function buyClothing(s,id,shop='clothes'){
 const item=(shop==='clothes'?clothingStock:mysteryClothing[shop])?.find(([key])=>key===id)
 if(!item)throw Error('服裝店沒有這件商品')
 const base=item[1], off=Math.min(50,Math.max(0,Math.trunc((s.discountWord??0)/100)*5))
 const cost=base-Math.trunc(base*off/100),bag=s.bag??[]
 if(s.gold<cost)throw Error('金錢不足')
 if(bag.length>=50)throw Error('背包已滿')
 return {...s,bag:[...bag,id],gold:debitWalletFloor(s.gold,cost)}
}
function wearClothing(s,id){
 if(id!==43&&(!Object.hasOwn(outfitNames,id)||!s.bag?.includes(id)))
  throw Error('背包沒有這件服裝')
 return {...s,outfit:id}
}
module.exports={purchaseMarket,applyMarketCarry,stock,marketStock,price,purchase,clothingStock,mysteryClothing,outfitNames,buyClothing,wearClothing}

// Numeric modifiers from the two equipment tables in guest segment 13.
// Recompute from base values to avoid mutating learned stats on load.
const modifiers={
 1:[0,3],2:[0,6],3:[0,9],4:[-2,12],5:[0,18,-4],6:[0,20],7:[10,20],
 11:[0,0,8],12:[-3,0,14],13:[-15,0,18],14:[0,0,22,15],15:[0,0,2,0,50]
}
function gear(s){
 if(s.regionalGearHistory){const [pSkill,pAtk,pDef,pMDef,charm]=regionalGearTotals(s);return {pSkill,pAtk,pDef,pMDef,charm}}
 const w=modifiers[s.weapon]||[],a=modifiers[s.armor]||[]
 const totals=[s.fightHidden,s.swordHidden,s.defenseHidden??0,s.magicDefenseHidden,s.charm]
 const [pSkill,pAtk,pDef,pMDef,charm]=totals.map((base,i)=>Math.max(0,base+(w[i]||0)+(a[i]||0)))
 return {pSkill,pAtk,pDef,pMDef,charm}
}
function equip(s,id){
 if(id===4&&(s.regionalAccessory4Count??0)>0&&s.bag?.filter(item=>item===4).length<=s.regionalAccessory4Count)
  throw Error('Only the regional armor copy is in the bag')
 if(!s.bag?.includes(id)||!modifiers[id])throw Error('行囊沒有這件裝備')
 const slot=id<10?'weapon':'armor'
 if(s.regionalAccessory4Equipped){
  if(slot==='armor'&&[11,14,15].includes(id))return equipRegionalAccessory(s,id)
  if(slot==='armor'||![1,2,3,6,7].includes(id))throw Error('請先卸下這件區域防具')
 }
 return {...s,[slot]:s[slot]===id?null:id}
}
module.exports.gear=gear
module.exports.equip=equip
// Pending the original equip/remove clamp history, use only nonnegative
// shop modifiers in the forest. Keep the previous festival interface separate.
function forestGearAllowed(s){
 return [null,1,2,3,6,7].includes(s.weapon??null)&&([null,11,14,15].includes(s.armor??null)||(s.armor===4&&s.regionalAccessory4Equipped===true))
}
function forestGear(s){
 if(!forestGearAllowed(s))throw Error('此裝備尚未完成武者修行對照。')
 if(s.regionalGearHistory){const [pSkill,pAtk,pDef,pMDef,charm]=regionalGearTotals(s);return {pSkill,pAtk,pDef,pMDef,charm,critical:s.weapon===7?6:3}}
 const w=modifiers[s.weapon]||[],a=modifiers[s.armor]||[]
 const totals=[s.fightHidden,s.swordHidden,s.defenseHidden??0,s.magicDefenseHidden,s.charm]
 // 13:0811 clamps at each separate equipment application.
 const signedFloor=(v,delta)=>Math.max(0,add16(v,delta))
 const [pSkill,pAtk,pDef,pMDef,charm]=totals.map((v,i)=>{
  if(s.weapon)v=signedFloor(v,w[i]||0)
  if(s.armor)v=signedFloor(v,a[i]||0)
  return v
 })
 return {pSkill,pAtk,pDef,pMDef,charm,critical:s.weapon===7?6:3}
}
const regionalStatFields=['fightHidden','swordHidden','defenseHidden','magicDefenseHidden','charm']
function regionalGearTotals(s){
 const w=modifiers[s.weapon]??[],a=modifiers[s.armor]??[]
 return regionalStatFields.map((key,i)=>Math.max(0,add16(add16(s[key]??0,w[i]??0),a[i]??0)))
}
// 12:0F92 removes the old armor, then applies the new one; 13:0811
// floors each step independently. Retain the difference if either step clamps.
function equipRegionalAccessory(s,id=4){
 if(id===4?(!s.regionalAccessory4Count||!s.bag?.includes(4)):
    (![11,14,15].includes(id)||!s.regionalAccessory4Equipped||!s.bag?.includes(id)))
  throw Error('Regional armor receipt not available')
 if(!forestGearAllowed(s))throw Error('Unverified equipment combination')
 const current=forestGear(s), values=[current.pSkill,current.pAtk,current.pDef,current.pMDef,current.charm]
 const slot=id===4&&s.regionalAccessory4Equipped?null:id
 const old=modifiers[s.armor]??[], fresh=modifiers[slot]??[], weapon=modifiers[s.weapon]??[]
 const next={...s,armor:slot,regionalAccessory4Equipped:slot===4,regionalGearHistory:true}
 regionalStatFields.forEach((key,i)=>{
  const removed=Math.max(0,sub16(values[i],old[i]??0))
  const applied=Math.max(0,add16(removed,fresh[i]??0))
  next[key]=sub16(sub16(applied,fresh[i]??0),weapon[i]??0)
 })
 return next
}
Object.assign(module.exports,{forestGearAllowed,forestGear,equipRegionalAccessory})
