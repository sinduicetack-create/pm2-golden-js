'use strict'
// Research only. Keep the action out of Journey until both branches settle.
// 50:0E3E uses low - 1 + draw(0..high-low+1). For 4,7,9 the
// lowest thresholds are 99,299,139. Only 4 can vary across the 1..100 gate.
function attackGate(id,roll,morality,faith,sin,count,thresholdDraw=0){
 const ranges=[null,[200],[100],[40],[100,150],[50],[55],[300,400],[180],[140,200]]
 const range=ranges[id]
 if(!Number.isInteger(id)||!range||!Number.isInteger(roll)||roll<1||roll>100)throw RangeError('attack gate')
 const [low,high]=range
 if(!Number.isInteger(thresholdDraw)||thresholdDraw<0||thresholdDraw>(high?high-low+1:0))throw RangeError('threshold draw')
 const bound=high?low-1+thresholdDraw:low
 return {branch:roll<=bound?'fight':'flee',morality:Math.max(0,morality-15),faith:Math.max(0,faith-10),
  sin:(sin+20)&65535,count:(count+1)&65535}
}
module.exports={attackGate}
const {creditWallet}=require('./wallet.cjs')
// Inputs are captured draws, never sampled here. The caller must distinguish
// the initial retreat from result 4 (retreat during combat or the turn limit).
function spoils(id,route,gold,bags,amountDraw,itemDraw){
 const amounts=[[50,100],[150,250],[20,50],[20,100],[500,1500],[50,100],[50,100],[50,100],[50,100]]
 if(!Number.isInteger(id)||id<1||id>9||!['win','retreat'].includes(route)||
   !Number.isInteger(bags)||bags<0||bags>50)throw RangeError('spoils input')
 const [low,high]=amounts[id-1]
 if(!Number.isInteger(amountDraw)||amountDraw<0||amountDraw>high-low+1)throw RangeError('gold draw')
 const amount=low-1+amountDraw
 const item=id===5?19:id===9?17:0
 if(item&&(!Number.isInteger(itemDraw)||itemDraw<1||itemDraw>100))throw RangeError('item draw')
 return {amount,gold:creditWallet(gold,amount),draws:item?1:0,item:itemDraw<=25&&bags<50?item:0}
}
function hitResult(side,hp,resolve,damage,escape,draw){
 if(!['player','opponent'].includes(side)||![hp,resolve,damage,escape].every(v=>Number.isInteger(v)&&v>=0&&v<=32767))throw RangeError('hit input')
 hp=Math.max(0,hp-damage)
 if(!hp)return {hp,resolve,status:side==='player'?2:1,draws:0}
 resolve=Math.max(0,resolve-damage)
 if(resolve)return {hp,resolve,status:0,draws:0}
 if(draw(30)>10)return {hp,resolve,status:0,draws:1}
 if(side==='opponent')return {hp,resolve,status:4,draws:1}
 return {hp,resolve,status:draw(100)<=escape?3:0,draws:2}
}
module.exports.spoils=spoils
module.exports.hitResult=hitResult
