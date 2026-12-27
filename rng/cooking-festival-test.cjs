'use strict'
const a=require('node:assert/strict'),C=require('./cooking-festival.cjs'),J=require('./journey.cjs')
const r=C.cookingContest({sense:420,cookingHidden:100,rivals:{'8B27':100,'8B25':60}},(lo,hi)=>Math.trunc(hi/2))
a.equal(r.scores[0],420)
a.deepEqual([r.rankings[0].entry,r.prize,r.evaluation,r.item],[1,3000,40,34])
a.equal(C.settleCooking({gold:99000,bag:[]},r).gold,99999)
a.equal(C.cookingContest({sense:420,cookingHidden:100,rivals:{'8B27':100,'8B25':60},bag:Array(50)},(lo,hi)=>Math.trunc(hi/2)).item,null)
let s=J.create('Cook')
for(let i=0;i<9;i++)s=J.act(s,'month:free,free,free')
for(const x of ['continue','festival-cooking','festival-cook','festival-return-plan'])s=J.act(s,x)
a.deepEqual(s.date,{year:1210,month:10,day:31})
a.equal(s.queue[0].month,11)
a.equal(s.queue[0].lo,1)
a.equal(s.annual,1)
const gold=s.gold
s=J.act(s,'month:free,free,free')
a.equal(s.gold,gold-30)
a.deepEqual(J.load(J.save(s)),s)

for(const [stage,xp,score] of [[0,15,100],[1,30,200],[2,60,300],[3,120,400]]){
 const state={recipeStage:stage,houseworkExp:2,restaurantExp:xp-4,tavernExp:2,bag:[]}
 a.equal(C.recipeGate(state,score),true)
 a.equal(C.recipeGate(state,score-1),false)
 a.equal(C.recipeGate({...state,houseworkExp:1},score),false)
 const trained=C.settleRecipeStage(state)
 a.equal(trained.recipeStage,stage+1)
 a.deepEqual(trained.bag,stage===3?[32]:[])
}
const full={recipeStage:3,bag:Array(50).fill(16)}
a.deepEqual(C.settleRecipeStage(full),full)
a.equal(C.recipeGate({recipeStage:4,houseworkExp:300},999),false)

let entered=J.create('Cook')
for(let i=0;i<9;i++)entered=J.act(entered,'month:free,free,free')
entered=['continue','festival-cooking'].reduce(J.act,entered)
const compatible=J.act(entered,'festival-cook'),original=J.act(entered,'festival-cook-original')
a.equal(compatible.festivalResult.servingOrder,undefined)
a.equal(new Set(original.festivalResult.servingOrder).size,3)
a.notEqual(original.seed,compatible.seed)
for(const result of [original,compatible]){
 a.deepEqual(J.load(J.save(result)),result)
 const returned=J.act(result,'festival-return-plan')
 a.deepEqual([returned.gold,returned.date.day,returned.queue[0].month,returned.queue[0].lo],[result.gold,31,11,1])
 a.deepEqual(J.load(J.save(returned)),returned)
}
