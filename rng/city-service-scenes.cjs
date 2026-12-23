'use strict'
const {meals,mealDate}=require('./restaurant.cjs')
const {hospitalQuote}=require('./care.cjs')
const segmentSources=Object.freeze({
 83:[766976,16560,'3221f29392474859e16893263e825371331e4f9b30da1a2bdd4e12ba1a04362f'],
 84:[786944,2470,'925d59fca759f989c2a5448b4ecfe9952d43d1d2ab4fa7e2ab479d5de3c398d4']
})
const cue=(segment,text,...args)=>({segment,text,args})
const restaurant=(cues,{face=64,plate=null}={})=>({kind:'restaurant',face,plate,cues})
const hospital=cues=>({kind:'hospital',face:77,plate:null,cues})
function cityServicePresentation(s){
 switch(s.phase){
  case 'restaurant':
   // Common 98F1=1 actor; the alternate visitor identity at 83:06F2
   // does not have an engine state in this browser campaign.
   return restaurant(s.restaurantDebt?[cue(83,0x55),cue(83,0x62)]:
    s.lastMeal===mealDate(s)?[cue(83,0x77),cue(83,0x84)]:
    [cue(83,0x99),cue(83,0xa6),cue(83,0x12d)])
  case 'restaurant-offer':{
   const row=meals.find(x=>x[0]===s.mealOffer)
   // 83:07BA formats the ordinary list price. The existing confirmation
   // control separately displays the actual payable (possibly discounted) amount.
   return row?restaurant([cue(83,0x15d,row[2],row[1])]):null
  }
  case 'restaurant-result':{
   const r=s.mealReceipt,row=meals.find(x=>x[0]===r?.id)
   if(!row)return null
   // 84:03A6/03C1/03DC for the three dish illustrations. 84:0413
   // and 84:0902 select the restaurant proprietor on the outcome path.
   const plate=['E011C','E011B','E011A'][r.id-39]
   if(r.unpaid)return restaurant([cue(84,0x7f5)],{face:64,plate})
   const cues=[cue(84,0x1e7),cue(84,0x24f)]
   if(r.relief>0)cues.push(cue(84,0x266,r.relief))
   if(r.stamina>0)cues.push(cue(84,0x279,r.stamina))
   cues.push(cue(84,0x28c,Math.trunc(r.weight/100),Math.trunc(r.weight/10)%10))
   cues.push(r.cost===row[1]?cue(84,0x2dc,r.cost):cue(84,0x30b,row[1],r.cost))
   return restaurant(cues,{face:64,plate})
  }
  case 'hospital':{
   const q=hospitalQuote(s)
   return hospital(q.sick?[cue(83,0x36ba),cue(83,0x36c9),cue(83,0x36e6,q.listPrice)]:
    [cue(83,0x3686),cue(83,0x3695)])
  }
  case 'hospital-result':{
   const r=s.hospitalReceipt
   if(!r)return null
   if(r.kind==='insufficient')return hospital([cue(83,0x3758)])
   if(r.kind==='treated'){
    const cues=[cue(83,0x377d,r.relief),cue(83,0x3790)]
    if(r.discount>0)cues.push(cue(83,0x37c9,r.listPrice,r.cost))
    return hospital(cues)
   }
   return hospital([cue(83,0x3686),cue(83,0x3695)])
  }
  default:return null
 }
}
function fillCityCue(template,args){
 let i=0
 const line=template.replace(/%s/g,()=>String(args[i++]))
 if(i!==args.length||!line||line.includes('\uFFFD'))throw Error('Service dialogue template does not match original arity')
 return line
}
module.exports={segmentSources,cityServicePresentation,fillCityCue}
