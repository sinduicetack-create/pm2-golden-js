'use strict'
const {add16}=require('./win16-width.cjs')
// 8:1645–1800, 82:140C -> 12:0C2E -> 13:0324.
// Only the three consumables explicitly handled in the home menu.
const homeItems=Object.freeze({
 39:Object.freeze({name:'營養素',field:'weight',delta:1000}),
 104:Object.freeze({name:'古代的牛奶',field:'weight',delta:-100}),
 105:Object.freeze({name:'豐乳丸',field:'bust',delta:200})
})
function useHomeItem(s,index){
 if(!Number.isInteger(index)||index<0||!s.bag||index>=s.bag.length||!Object.hasOwn(homeItems,s.bag[index]))throw Error('此物品不能在家使用。')
 const bag=s.bag.slice(),[id]=bag.splice(index,1),e=homeItems[id]
 const k=e.field==='weight'?'itemWeightDelta':'itemBustDelta'
 return {...s,bag,[k]:add16(s[k]??0,e.delta),...(id===105?{itemBustTrack:3}:{}),homeItemReceipt:{id,field:e.field,delta:e.delta}}
}
module.exports={homeItems,useHomeItem}
