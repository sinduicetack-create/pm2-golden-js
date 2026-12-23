'use strict'
const a=require('node:assert/strict'),J=require('./journey.cjs'),{merchantStock,merchantGate,merchantBuy}=require('./visiting-merchant.cjs')
const ready=J.create('Test'),dec={year:1210,month:12,day:31}
for(const [merchantVisits,threshold] of [[0,1000],[1,2000],[2,5000]])for(const delta of [-1,0,1])
 a.equal(merchantGate({...ready,months:10,date:dec,merchantVisits,gold:threshold+delta}),delta>0)
a.equal(merchantGate({...ready,months:0,date:dec,gold:99999}),false)
a.equal(merchantGate({...ready,months:82,date:{...dec,year:1217},age:17,gold:99999}),false)
a.equal(merchantGate({...ready,months:82,date:dec,age:18,gold:99999}),false)
a.equal(merchantGate({...ready,months:10,date:dec,merchantVisits:3,gold:99999}),false)
for(const [id,cost] of merchantStock){
 a.throws(()=>merchantBuy({...ready,gold:cost-1},id),/不足/)
 a.throws(()=>merchantBuy({...ready,gold:cost,bag:Array(50).fill(16)},id),/行囊/)
 const bought=merchantBuy({...ready,gold:cost,discountWord:1000},id)
 a.deepEqual([bought.gold,bought.bag],[0,[id]])
}
let s=ready
function act(x){s=J.act(s,x)}
for(let i=0;i<11;i++){
 if(s.phase==='announcement'){act('continue');act('skip')}
 act('month:'+s.queue.map(()=> 'farm').join(','))
}
act('castle');act('castle-guard');const relation=s.guardRelationship;act('back')
act('town');act('clothes');act('buy45');act('back');act('back')
act('town-z');act('mystery');act('grant10')
act('wardrobe');act('season-enable');act('back');act('daily-visitors-enable')
act('month:farm,free,church')
a.deepEqual(s.date,dec);a.equal(s.phase,'visiting-merchant')
const offered=s.gold
act('merchant-offer:50')
s=J.load(J.save(s))
act('merchant-cancel');a.equal(s.gold,offered)
act('merchant-offer:50');act('merchant-confirm')
a.deepEqual([s.phase,s.gold,s.merchantVisits,s.outfit??43,s.bag],['plan',offered-4000,1,43,[45,50]])
act('wardrobe');act('wear50');act('back')
act('month:free,farm,free')
if(s.phase==='seasonal'){
 a.equal(s.pendingSeason.target,45);act('season-wear')
}
if(s.phase==='visiting-merchant')act('merchant-leave')
a.deepEqual(s.date,{year:1211,month:1,day:31})
a.equal(s.guardRelationship,relation)
a.deepEqual(s.bag,[45,50]);a.deepEqual(J.load(J.save(s)),s)
console.log('Merchant boundaries, fixed prices, one transaction, exact mid-offer replay and cross-year daily flow')
