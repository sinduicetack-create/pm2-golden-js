'use strict'
const {debitWalletFloor}=require('./wallet.cjs')
const {dateInfo}=require('./calendar.cjs')
// 7:021A–026D, 119:1040: compare the 32-bit purse strictly above this threshold.
const thresholds=Object.freeze([1000,2000,5000])
// 62:13F2. These prices are fixed, unlike the regular town shelves.
const merchantStock=Object.freeze([
 [22,1000,'精靈的戒指'],[23,1000,'獨角獸之笛'],[24,1200,'惡魔的首飾'],
 [105,1200,'豐乳丸'],[25,1500,'維納斯的首飾'],[50,4000,'傾國的衣服']
].map(Object.freeze))
function merchantGate(s){
 const limit=thresholds[s.merchantVisits??0]
 return s.months>0&&s.age<18&&dateInfo(s.date,s.birth).ageEvent!==3&&limit!==undefined&&s.gold>limit
}
function merchantBuy(s,id){
 const item=merchantStock.find(r=>r[0]===id)
 if(!item)throw Error('來訪商人沒有這件商品')
 if(s.gold<item[1])throw Error('持有金額不足')
 if((s.bag?.length??0)>=50)throw Error('行囊已滿')
 return {...s,bag:[...s.bag??[],id],gold:debitWalletFloor(s.gold,item[1])}
}
module.exports={merchantStock,merchantGate,merchantBuy}
