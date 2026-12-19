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
module.exports={stock,price,purchase}
