'use strict'
const DAY_HOURS=[8,10,12,14,16,18,16,14,12,10,8,6]
function expeditionLightTicks(month){
 if(!Number.isInteger(month)||month<1||month>12)throw Error('Invalid expedition month')
 const day=DAY_HOURS[month-1]
 return {day:day*50,night:(24-day)*50}
}
function expeditionEncounterTicks(draw){
 if(!Number.isInteger(draw)||draw<1||draw>1080)throw Error('Invalid expedition delay draw')
 return 60+draw
}
function debitExpeditionTicks(clock,elapsed,{capped=true}={}){
 if(!Number.isSafeInteger(elapsed)||elapsed<0||elapsed>=2**31)throw Error('Invalid elapsed expedition ticks')
 const delta=capped?Math.min(8,elapsed):elapsed
 return {light:(clock.light-delta)|0,encounter:(clock.encounter-delta)|0}
}
function expeditionClockSignal(clock){
 return clock.light<0?'light-ended':clock.encounter<0?'encounter-timer':null
}
module.exports={expeditionLightTicks,expeditionEncounterTicks,debitExpeditionTicks,expeditionClockSignal}
