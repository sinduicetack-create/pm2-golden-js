'use strict'
const {add16}=require('./win16-width.cjs')
// 8:1645–1800, 82:140C -> 12:0C2E -> 13:0324.
// Only the three consumables explicitly handled in the home menu.
const homeItems=Object.freeze({
 39:Object.freeze({name:'營養素',field:'weight',delta:1000,actionLine:'%s使用了營養素。',effectLine:'體重加了十公斤。'}),
 104:Object.freeze({name:'古代的牛奶',field:'weight',delta:-100,actionLine:'%s喝下了古代的牛奶。',effectLine:'體重減輕了一公斤。'}),
 105:Object.freeze({name:'豐乳丸',field:'bust',delta:200,actionLine:'%s使用了豐乳丸。',effectLine:'胸圍增加了二公分。'})
})
const ITEM_UNUSABLE_HOME_LINE='這個東西不能在這裡使用。'
const BAG_ITEM_NAMES=Object.freeze({16:'快癒丸',17:'雷火彈',18:'洋娃娃',19:'茶杯',20:'書',21:'詩集',39:'營養素',104:'古代的牛奶',105:'豐乳丸'})
const MARKET_SOUVENIR_IDS=new Set([18,19,20,21])
const ADVENTURE_CONSUMABLE_IDS=new Set([16,17])
const GEAR_ITEM_IDS=new Set([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15])
function formatHomeItemUseLine(id,daughterName='女兒'){
 const e=homeItems[id]
 if(!e)return ITEM_UNUSABLE_HOME_LINE
 return e.actionLine.replace('%s',daughterName||'女兒')+'\n'+e.effectLine
}
function classifyBagItem(id,outfitsMap){
 if(Object.hasOwn(homeItems,id))return {kind:'consumable',tag:'使用',canUseHome:true,hint:''}
 if(GEAR_ITEM_IDS.has(id))return {kind:'gear',tag:'裝備',canUseHome:true,hint:''}
 if(ADVENTURE_CONSUMABLE_IDS.has(id))return {kind:'adventure',tag:'僅武者修行',canUseHome:false,hint:'這個東西不能在這裡使用。（僅限武者修行時使用）'}
 if(MARKET_SOUVENIR_IDS.has(id))return {kind:'souvenir',tag:'已生效・紀念品',canUseHome:false,hint:'這個東西不能在這裡使用。（購買時屬性加成已生效）'}
 if(outfitsMap&&Object.hasOwn(outfitsMap,id))return {kind:'outfit',tag:'衣櫃換裝',canUseHome:false,hint:'服裝請至「衣櫃（洋娃娃換裝屋）」換穿。'}
 return {kind:'other',tag:'持有中',canUseHome:false,hint:ITEM_UNUSABLE_HOME_LINE}
}
function useHomeItem(s,index){
 if(!Number.isInteger(index)||index<0||!s.bag||index>=s.bag.length||!Object.hasOwn(homeItems,s.bag[index]))throw Error('此物品不能在家使用。')
 const bag=s.bag.slice(),[id]=bag.splice(index,1),e=homeItems[id]
 const k=e.field==='weight'?'itemWeightDelta':'itemBustDelta'
 return {...s,bag,[k]:add16(s[k]??0,e.delta),...(id===105?{itemBustTrack:3}:{}),homeItemReceipt:{id,field:e.field,delta:e.delta}}
}
module.exports={homeItems,useHomeItem,formatHomeItemUseLine,classifyBagItem,ITEM_UNUSABLE_HOME_LINE,BAG_ITEM_NAMES}
