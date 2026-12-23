'use strict'
// 83:1B07 + 74*i. Only numeric shop IDs and base prices retained.
const stock=[[1,15],[2,40],[3,130],[4,250],[5,500],[6,1200],[7,2000],[11,98],[12,498],[13,980],[14,2980],[15,4480]]
const {debitWalletFloor}=require('./wallet.cjs')
const {effectiveDiscountWord}=require('./castle-fidelity.cjs')
const {add16,sub16}=require('./win16-width.cjs')
const {expansionOutfitBonus,getExpansionOutfit,clearExpansionWearState}=require('./wardrobe.cjs')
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
 const cost=price(id,effectiveDiscountWord(s),shelf)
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
 const base=item[1], off=Math.min(50,Math.max(0,Math.trunc(effectiveDiscountWord(s)/100)*5))
 const cost=base-Math.trunc(base*off/100),bag=s.bag??[]
 if(s.gold<cost)throw Error('金錢不足')
 if(bag.length>=50)throw Error('背包已滿')
 return {...s,bag:[...bag,id],gold:debitWalletFloor(s.gold,cost)}
}
function wearClothing(s,id){
 if(id!==43&&(!Object.hasOwn(outfitNames,id)||!s.bag?.includes(id)))
  throw Error('背包沒有這件服裝')
 const next={...s,outfit:id}
 return s.wardrobe?clearExpansionWearState(next):next
}
module.exports={purchaseMarket,applyMarketCarry,stock,marketStock,price,purchase,clothingStock,mysteryClothing,outfitNames,buyClothing,wearClothing}

// Numeric modifiers from the two equipment tables in guest segment 13.
// Recompute from base values to avoid mutating learned stats on load.
// 8 恩賜之劍 / 9 武神之劍 / 10 威魯吉利亞劍 share the same 13:0324 table
// (prize swords; 9 is both the 武神 reward and the mystery-shop 武神之劍).
const modifiers={
 1:[0,3],2:[0,6],3:[0,9],4:[-2,12],5:[0,18,-4],6:[0,20],7:[10,20],
 8:[0,12],9:[20,30],10:[18,25,10],
 11:[0,0,8],12:[-3,0,14],13:[-15,0,18],14:[0,0,22,15],15:[0,0,2,0,50]
}
// Clothing effects while worn, from the same original apply/remove tables
// 13:0324 / 13:05DF (item id -> stat deltas). 51 國王的新衣 has no original
// effect; Joy asked (2026-12-23) that wearing it grants 氣質 +100.
const outfitEffects=Object.freeze({
 46:Object.freeze({temperament:15}),
 47:Object.freeze({temperament:40}),
 48:Object.freeze({charm:50,moral:-20}),
 49:Object.freeze({sense:40,moral:-30}),
 50:Object.freeze({charm:40}),
 51:Object.freeze({temperament:100}),
 52:Object.freeze({charm:45,moral:-100}),
 53:Object.freeze({charm:28,magicDefenseHidden:12})
})
const weaponEffects=Object.freeze({8:Object.freeze({temperament:50})})
const gearNames=Object.freeze({1:'狼牙棒',2:'銅劍',3:'鐵短劍',4:'鐵長劍',5:'雙手鐵劍',6:'米斯里劍',7:'東方片刃劍',
 8:'恩賜之劍',9:'武神之劍',10:'威魯吉利亞劍',11:'皮甲',12:'鎖子甲',13:'鐵鎧甲',14:'米斯里鎧甲',15:'絲甲'})
function outfitBonus(s){const exp=expansionOutfitBonus(s);return exp!==null?exp:(outfitEffects[s.outfit??43]??{})}
// Visible (effective) stats = learned base + worn weapon/armor/clothing.
// Derived on read, so removing or swapping equipment reverts the bonus exactly.
function equippedStats(s){
 const g=gear(s),o=outfitBonus(s),w=weaponEffects[s.weapon]??{}
 const add=(base,d)=>Math.max(0,(base??0)+(d||0))
 return {
  pSkill:g.pSkill,pAtk:g.pAtk,pDef:g.pDef,
  pMDef:add(g.pMDef,o.magicDefenseHidden),
  charm:add(g.charm,o.charm),
  temperament:add(s.temperament,(o.temperament||0)+(w.temperament||0)),
  moral:add(s.moral,o.moral),
  sense:add(s.sense,o.sense),
  outfitBonus:{...o}
 }
}
const statLabels={pSkill:'戰鬥技術',pAtk:'攻擊',pDef:'防禦',pMDef:'抗魔',magicDefenseHidden:'抗魔',charm:'魅力',temperament:'氣質',moral:'道德',sense:'感受'}
function bonusLabel(deltas){
 return Object.entries(deltas).filter(([,v])=>v).map(([k,v])=>statLabels[k]+(v>0?'+':'−')+Math.abs(v)).join(' ')
}
// Human-readable bonus of one weapon/armor/outfit id, e.g. "攻擊+12 氣質+50".
function equipmentBonusLabel(id){
 if(typeof id==='string'){const exp=getExpansionOutfit(id);return exp?bonusLabel(exp.bonuses):''}
 if(Object.hasOwn(outfitEffects,id))return bonusLabel(outfitEffects[id])
 const m=modifiers[id]
 if(!m)return ''
 const [pSkill,pAtk,pDef,pMDef,charm]=m
 return bonusLabel({pSkill,pAtk,pDef,pMDef,charm,...(weaponEffects[id]??{})})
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
 const slot=id<=10?'weapon':'armor'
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
 return [null,1,2,3,6,7,8,9,10].includes(s.weapon??null)&&([null,11,14,15].includes(s.armor??null)||(s.armor===4&&s.regionalAccessory4Equipped===true))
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
Object.assign(module.exports,{outfitEffects,outfitBonus,equippedStats,equipmentBonusLabel,gearNames})

// Mystery shop shelves read from pm2win.exe segment 3 (3:25B0 upper, 3:2A0B lower):
// [id, price, name]. Clothing rows keep using buyClothing.
const mysteryGoods=Object.freeze({
 'mystery-upper':Object.freeze([
  [29,950,'人魚之淚'],[8,2500,'恩賜之劍'],[25,1500,'維納斯的首飾'],[10,5000,'威魯吉利亞劍'],
  [37,1000,'無敵的戒指'],[31,800,'誘惑的香水'],[32,10,'幸福的麵包粉'],[53,1200,'龍的緊身衣'],
  [27,600,'貓眼石'],[36,600,'冰魂'],[30,800,'銀狼皮'],[9,5000,'武神之劍']
 ].map(Object.freeze)),
 'mystery-lower':Object.freeze([
  [42,200,'魅力上昇'],[52,3000,'惡魔的服裝'],[26,500,'漆黑的鱗片'],[22,1000,'精靈的戒指'],
  [23,1000,'獨角獸之笛'],[24,1200,'惡魔的首飾'],[39,10,'營養素'],[34,1400,'天堂鳥的蛋'],
  [105,1200,'豐乳丸'],[104,500,'古代的牛奶'],[51,5000,'國王的新衣'],[38,500,'王家的豎琴']
 ].map(Object.freeze))
})
// Carry effects applied when an item enters the bag (13:0324), matching forestCarry.
const mysteryCarry={25:[['charm',20],['temperament',20]],26:[['defenseHidden',3]],27:[['forestCrystalCount',1]],
 30:[['magicDefenseHidden',5]],36:[['stamina',10],['stress',-10]],42:[['charm',10]],38:[['artHidden',50]]}
function buyMysteryGood(s,id,shelf){
 const row=mysteryGoods[shelf]?.find(([key])=>key===id)
 if(!row)throw Error(Object.hasOwn(outfitNames,id)?'服裝店沒有這件商品':'神秘商店沒有這件商品')
 if(Object.hasOwn(outfitNames,id))return buyClothing(s,id,shelf)
 if(s.gold<row[1])throw Error('金錢不足')
 if((s.bag?.length??0)>=50)throw Error('背包已滿')
 const next={...s,bag:[...(s.bag??[]),id],gold:debitWalletFloor(s.gold,row[1])}
 for(const [key,delta] of mysteryCarry[id]??[]){
  const v=add16(next[key]??0,delta)
  next[key]=key==='stress'?v:Math.max(0,v)
 }
 if(id===29)next.coastalCharmCount=(next.coastalCharmCount??0)+1
 return next
}
Object.assign(module.exports,{mysteryGoods,buyMysteryGood})
