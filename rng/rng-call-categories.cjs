'use strict'
// Classification is per callsite and verified context, not per returned value.
// Unclassified calls never fall through as idle.
const registry=Object.freeze({
 '9:18AE':['idle','message wait loop; returned roll discarded'],
 '9:1A6C':['idle','dialog/message wait loop; returned roll discarded'],
 '9:1C08':['idle','message wait loop; returned roll discarded'],
 '9:1D04':['idle','message wait loop; returned roll discarded'],
 '5:0288':['idle','message-loop path; returned roll discarded'],
 '33:05C8':['other','nursery: base increments an auxiliary persistent counter'],
 '33:0643':['decision','nursery: fatigue penalty'],
 '33:10E0':['decision','nursery: conditional status penalty'],
 '33:110B':['decision','nursery: conditional status penalty'],
 '33:1127':['decision','nursery: conditional status penalty'],
 '33:0A79':['presentation','nursery animation setup parameter'],
 '33:0B98':['presentation','nursery initial actor sprites'],
 '33:0C6B':['presentation','nursery scene branch, can be overwritten'],
 '33:0CAF':['presentation','nursery scene variant'],
 '33:0CBE':['presentation','nursery animation countdown'],
 '35:0628':['decision','farm: fatigue penalty'],
 '35:114C':['decision','farm: conditional status penalty'],
 '35:1177':['decision','farm: conditional status penalty'],
 '35:1193':['decision','farm: conditional status penalty'],
 '52:0EB3':['decision','science: fatigue roll'],
 '52:0ECE':['decision','science: aptitude roll'],
 '52:12C9':['decision','science: conditional status roll'],
 '52:0930':['growth','science: intelligence'],
 '52:0947':['growth','science: faith'],
 '52:096B':['growth','science: magic defense'],
 '52:10E7':['presentation','science: animation counter branch'],
 '12:0478':['growth','month-end body growth: writes 7DA9'],
 '12:04BD':['growth','month-end body growth: writes 7DAB'],
 '12:05F0':['growth','month-end body growth: writes 7DAD'],
 '12:06A0':['growth','month-end body growth: writes 7DB1'],
 '6:0DE9':['decision','month-end rival rating: writes 8AEB'],
 '6:0E11':['decision','month-end rival rating: writes 8AED'],
 '6:0E39':['decision','month-end rival rating: writes 8AFD'],
 '6:0E61':['decision','month-end rival rating: writes 8AFF'],
 '6:0E89':['decision','month-end rival rating: writes 8B01'],
 '6:0EB1':['decision','month-end rival rating: writes 8B03'],
 '6:0ED9':['decision','month-end rival rating: writes 8B05'],
 '6:0F01':['decision','month-end rival rating: writes 8B0F'],
 '6:0F29':['decision','month-end rival rating: writes 8B13'],
 '6:0F51':['decision','month-end rival rating: writes 8B27'],
 '7:01D3':['decision','eligible monthly heat event'],
 '7:0202':['decision','eligible monthly cold event'],
})
function tagDraw(call){
 const site=typeof call?.site==='string'?call.site.toUpperCase():null
 const entry=site&&Object.hasOwn(registry,site)?registry[site]:null
 return {...call,site,category:entry?.[0]??'unknown',context:entry?.[1]??null}
}
function compareDay(native,actual){
 const required=native.map(tagDraw).filter(c=>c.category!=='idle'), observed=actual.map(tagDraw).filter(c=>c.category!=='idle')
 for(let i=0;i<Math.max(required.length,observed.length);i++){
  const a=required[i],b=observed[i]
  if(a?.category==='unknown'||b?.category==='unknown')return {status:'unknown',index:i,original:a??null,js:b??null}
  if(!a||!b)return {status:'different',index:i,field:'count',original:required.length,js:observed.length}
  for(const k of ['site','category','lo','hi','value']){
   if(!Object.hasOwn(a,k)||!Object.hasOwn(b,k))return {status:'incomplete',index:i,field:k,site:a.site}
   if(a[k]!==b[k])return {status:'different',index:i,field:k,original:a[k],js:b[k]}
  }
 }
 return {status:'match',compared:required.length,excludedIdle:native.length-required.length}
}
module.exports={tagDraw,compareDay}
