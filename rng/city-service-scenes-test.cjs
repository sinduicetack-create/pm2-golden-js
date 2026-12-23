'use strict'
const a=require('node:assert/strict')
const {cityServicePresentation:show,fillCityCue}=require('./city-service-scenes.cjs')
const date={year:1215,month:10,day:30}
const check=(s,expected)=>{
 const copy=structuredClone(s),v=show(s)
 a.deepEqual([v.face,v.plate,v.cues.map(c=>[c.segment,c.text,c.args])],expected)
 a.deepEqual(s,copy)
}
check({phase:'restaurant',date},[64,null,[[83,0x99,[]],[83,0xa6,[]],[83,0x12d,[]]]])
check({phase:'restaurant',date,restaurantDebt:true},[64,null,[[83,0x55,[]],[83,0x62,[]]]])
check({phase:'restaurant',date,lastMeal:'1215/10/30'},[64,null,[[83,0x77,[]],[83,0x84,[]]]])
check({phase:'hospital',stamina:25,stress:40},[77,null,[[83,0x36ba,[]],[83,0x36c9,[]],[83,0x36e6,[30]]]])
check({phase:'hospital-result',hospitalReceipt:{kind:'insufficient'}},[77,null,[[83,0x3758,[]]]])
check({phase:'hospital-result',hospitalReceipt:{kind:'treated',discount:10,listPrice:50,cost:45,relief:26}},
 [77,null,[[83,0x377d,[26]],[83,0x3790,[]],[83,0x37c9,[50,45]]]])
check({phase:'restaurant-result',mealReceipt:{id:40,cost:108,relief:28,weight:30,stamina:0}},
 [64,'E011B',[[84,0x1e7,[]],[84,0x24f,[]],[84,0x266,[28]],[84,0x28c,[0,3]],[84,0x30b,[120,108]]]])
check({phase:'restaurant-result',mealReceipt:{id:41,unpaid:true}},[64,'E011A',[[84,0x7f5,[]]]])
a.equal(show({phase:'plan'}),null)
a.equal(show({phase:'restaurant-offer',mealOffer:45}),null)
a.equal(fillCityCue('%s %s', ['food',120]),'food 120')
a.throws(()=>fillCityCue('%s',[]))
a.throws(()=>fillCityCue('unchanged',['unexpected']))
console.log('City service media is state-neutral; branch references and dialogue arity verified.')
