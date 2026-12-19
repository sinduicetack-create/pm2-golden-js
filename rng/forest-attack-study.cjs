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
