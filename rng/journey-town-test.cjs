const {act,create,save,load}=require('./journey.cjs')
const assert=require('node:assert/strict')
let s=create('晴')
assert.throws(()=>act(act(s,'town'),'mystery'))
assert.throws(()=>act(s,'grant1'))
for(const choice of ['back','grant1',...Array(10).fill('grant10')]){
 const before=s
 const shop=act(act(s,'town-z'),'mystery')
 s=act(load(save(shop)),choice)
 assert.equal(s.gold,Math.min(99999,before.gold+({back:0,grant1:1000,grant10:10000})[choice]))
 assert.deepEqual(load(save(s)),s)
 // Leaving the mystery shop returns to the street; the QA gold grants stay at home.
 assert.equal(s.phase,choice==='back'?'town':'plan')
 if(choice==='back'){assert.equal(s.special,true);s=act(s,'back')}
 assert.throws(()=>act(s,choice))
}
const {price,purchase}=require('./town.cjs')
assert.equal(price(1,99),15)
assert.equal(price(1,100),15)
assert.equal(price(2,100),38)
assert.equal(price(2,1000),20)
assert.throws(()=>purchase({gold:999,bag:Array(50).fill(1)},1))
let w=act(act(create('晴'),'town'),'arms')
assert.throws(()=>act(w,'buy15'))
assert.throws(()=>act(w,'buy10'))
w=act(w,'buy5')
assert.equal(w.gold,0)
assert.deepEqual(load(save(w)).bag,[5])
assert.throws(()=>act(act(w,'back'),'donate'))
const {gear}=require('./town.cjs')
let u=['town','arms','buy2','buy11','back','back'].reduce(act,create('晴'))
assert.throws(()=>act(u,'gear1'))
const naked=gear(u)
for(let i=0;i<4;i++){
 u=act(act(u,'gear2'),'gear11')
 assert.deepEqual(gear(load(save(u))),{...naked,pAtk:naked.pAtk+6,pDef:naked.pDef+8})
 u=act(act(u,'gear2'),'gear11')
 assert.deepEqual(gear(u),naked)
}

const {marketStock}=require('./town.cjs')
const t=['town','market'].reduce(act,create('QA',true))
assert.equal(t.gold,500)
assert.equal(marketStock.length,6)
assert.throws(()=>act(t,'market-offer:15'))
assert.throws(()=>act(act(t,'back'),'market-confirm'))
let offer=act(t,'market-offer:16')
assert.deepEqual(load(save(offer)),offer)
assert.equal(offer.gold,t.gold)
assert.equal(act(offer,'back').gold,t.gold)
let paid=act(offer,'market-confirm')
assert.equal(paid.gold,470)
assert.deepEqual(paid.bag,[16])
assert.deepEqual(load(save(paid)),paid)
assert.throws(()=>act({...offer,gold:29},'market-confirm'))
assert.throws(()=>act({...offer,bag:Array(50).fill(16)},'market-confirm'))
assert.equal(act({...offer,discountWord:100},'market-confirm').gold,471)
assert.equal(require('./journey.cjs').sceneTrack(offer),'G10')

const returned=['town','market','market-offer:16','market-confirm','back','back',
 'expedition-east','east-attack:3:1','forest-pill','forest-battle-continue'
].reduce(act,create('QA',true))
assert.deepEqual(returned.bag,[])
assert.equal(returned.gold,440)
assert.equal(returned.log.at(-1).returnedDay,3)
assert.deepEqual(load(save(returned)),returned)

const {mealPurchase}=require('./restaurant.cjs')
for(const [id,base,fatigue,weight,stamina] of [[39,80,50,100,0],[40,120,30,30,0],[41,200,0,120,15]]){
 for(const discountWord of [0,100,500,1000])for(const stress of [0,22,35,53,120]){
  const cost=base-Math.trunc(base*discountWord/2000)
  const state={gold:cost,stress,stamina:30,discountWord,date:{year:1210,month:1,day:20}}
  const r=mealPurchase(state,id)
  assert.deepEqual(r.receipt,{id,cost,relief:Math.min(stress,fatigue),weight,stamina})
  assert.deepEqual([r.state.gold,r.state.stress,r.state.mealWeightDelta,r.state.stamina],[0,Math.max(0,stress-fatigue),weight,30+stamina])
  assert.throws(()=>mealPurchase(r.state,id))
  const unpaid=mealPurchase({...state,gold:cost-1,unpaidMeals:4},id)
  assert.deepEqual(unpaid.receipt,{...r.receipt,unpaid:true})
  assert.deepEqual([unpaid.state.gold,unpaid.state.restaurantDebt,unpaid.state.unpaidMeals,
   unpaid.state.stress,unpaid.state.stamina,unpaid.state.mealWeightDelta],
   [cost-1,true,5,r.state.stress,r.state.stamina,r.state.mealWeightDelta])
  assert.throws(()=>mealPurchase(unpaid.state,id))
  assert.equal(mealPurchase({...state,gold:0,unpaidMeals:65535},id).state.unpaidMeals,0)
 }
}

const eat=['town','restaurant','restaurant-order:41','restaurant-confirm']
const leave=['back','back']
const debt=['free',...eat,...leave,'free',...eat,...leave,'free',...eat,...leave].reduce(act,create('QA'))
assert.equal(debt.gold,70)
assert.equal(debt.restaurantDebt,true)
assert.deepEqual(load(save(debt)),debt)
for(const action of ['free','month:free,free,free','expedition-east','itinerary:expedition-east,free,free']){
 assert.throws(()=>act(debt,action),/打工抵餐費/)
}
const repaid=act(debt,'job37')
assert.equal(repaid.restaurantDebt,undefined)
assert.equal(repaid.unpaidMeals,1)
assert.equal(repaid.gold,40)
assert.equal(repaid.wage,0)
assert.equal(repaid.log.at(-1).restaurantRepayment,true)
assert.deepEqual(load(save(repaid)),repaid)

const ordinaryOffer=['town','market','market-offer:18'].reduce(act,create('QA'))
const originalMarket=act(ordinaryOffer,'market-confirm-original')
assert.deepEqual([originalMarket.gold,originalMarket.bag,originalMarket.sense,originalMarket.stress],
 [380,[18],ordinaryOffer.sense+5,0])
assert.deepEqual(load(save(originalMarket)),originalMarket)
assert.equal(act(ordinaryOffer,'market-confirm').sense,ordinaryOffer.sense,'legacy action still replays old saves')
