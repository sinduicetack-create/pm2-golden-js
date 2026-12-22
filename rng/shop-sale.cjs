'use strict'
const {stock,marketStock,outfitNames}=require('./town.cjs')
const {merchantStock}=require('./visiting-merchant.cjs')
const {homeItems,useHomeItem}=require('./home-items.cjs')
const {i16,add16}=require('./win16-width.cjs')
const {creditWallet}=require('./wallet.cjs')
const outfits=require('./wardrobe-catalog.json')
// Sell price uses each stored base value, not the most recent shop discount
// (83:0977 / 119:0F06). Unknown or ambiguous old records remain read-only.
const {mysteryGoods}=require('./town.cjs')
// Mystery-shop shelf prices (segment 3) also serve as the sale base price.
const mysteryPrices=[...mysteryGoods['mystery-upper'],...mysteryGoods['mystery-lower']]
const prices=new Map([...stock,...marketStock,...merchantStock,...mysteryPrices,
 ...outfits.filter(x=>x.id!==53&&x.id!==43).map(x=>[x.id,x.price]),
 [26,500],[27,600],[29,950],[30,800],[36,600],[42,200]])
const removable=Object.freeze({
 18:[['sense',-5],['stress',40]],19:[['temperament',-10]],20:[['intelligence',-8]],21:[['sense',-12]],
 25:[['charm',-20],['temperament',-20]],26:[['defenseHidden',-3]],27:[['forestCrystalCount',-1]],29:[['coastalCharmCount',-1]],
 30:[['magicDefenseHidden',-5]],36:[['stamina',-10],['stress',10]],38:[['artHidden',-50]],42:[['charm',-10]]
})
const names=Object.freeze({26:'漆黑的鱗片',42:'妖精之蜜'})
const basePrice=(id)=>prices.get(id)
const saleValue=base=>i16(Math.trunc(i16(base)*50/100))
function saleCatalog(s){
 const ids=s.bag??[],typed=Math.min(ids.filter(x=>x===4).length,s.regionalAccessory4Count??0)
 const ordinary4=ids.filter(x=>x===4).length-typed
 const kinds={weapon:[...stock.filter(([id])=>id<10).map(([id])=>id),8,9,10],armor:stock.filter(([id])=>id>=10).map(([id])=>id)}
 const seen=new Set()
 let own4=0
 return ids.map((id,index)=>{
  const field=id===4&&own4++>=ordinary4
  let slot=field?'armor':kinds.weapon.includes(id)?'weapon':kinds.armor.includes(id)?'armor':Object.hasOwn(outfitNames,id)?'outfit':null
  const active=slot!==null&&s[slot]===id&&!seen.has(slot)&&(!field||s.regionalAccessory4Equipped)
  if(active)seen.add(slot)
  const price=basePrice(id)
  const status=id===43?'ordinary':active?'equipped':price===undefined?'unverified':'ready'
  const name=marketStock.find(x=>x[0]===id)?.[2]??merchantStock.find(x=>x[0]===id)?.[2]??outfitNames[id]??names[id]??homeItems[id]?.name??mysteryPrices.find(x=>x[0]===id)?.[2]??require('./town.cjs').gearNames[id]
  return {index,id,field,status,value:price===undefined?null:saleValue(price),name}
 })
}
function sellItem(s,index){
 const offer=saleCatalog(s)[index]
 if(!offer||offer.status!=='ready')throw Error('這件物品目前不能出售。')
 const {id,field,value}=offer
 const out={...s,gold:creditWallet(s.gold,value)}
 if(Object.hasOwn(homeItems,id)){
  const used=useHomeItem(out,index)
  const {homeItemReceipt,...rest}=used
  return {...rest,lastSale:{id,field,value,received:out.gold-s.gold}}
 }
 out.bag=s.bag.filter((_,i)=>i!==index)
 if(field)out.regionalAccessory4Count--
 for(const [key,delta] of removable[id]??[]){
  const raw=add16(out[key]??0,delta)
  out[key]=key==='stamina'?raw:Math.max(0,raw)
 }
 out.lastSale={id,field,value,received:out.gold-s.gold}
 // Original event 「恩賜之劍的賣出」 (segment 76, 76:1A71): selling the king's
 // martial-tournament prize sword is discovered by the judge/king.
 // 社交評價 -30, 戰士評價 -30 (both floored at 0), and the 國王 / 將軍
 // relationships are each halved (toward zero).
 if(id===8){
  out.socialRatingPenalty=(out.socialRatingPenalty??0)+30
  out.warrior=Math.max(0,(out.warrior??0)-30)
  const half=v=>i16(v??0)-Math.trunc(i16(v??0)/2)
  const before={...(out.castleOriginalRelations??{})}
  const king=i16(before.king??0),general=i16(before.general??0)
  const kingDrop=king-half(king),generalDrop=general-half(general)
  out.castleOriginalRelations={...before,king:king-kingDrop,general:general-generalDrop}
  const {buildRoyalSwordSoldEvent}=require('./event-dispatcher.cjs')
  const event=buildRoyalSwordSoldEvent(kingDrop,generalDrop)
  out.lastEvent=event
  out.lastSale={...out.lastSale,royalSwordSold:true,eventId:'royal_sword_sold',event,socialDrop:30,warriorDrop:30,relationDrop:kingDrop+generalDrop}
 }
 return out
}
module.exports={saleCatalog,saleValue,sellItem}
