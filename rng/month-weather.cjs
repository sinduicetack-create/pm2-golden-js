'use strict'
const selectors={heat:'7:01D3',cold:'7:0202'}
function weatherEligibility(month,{usedHeat=false,usedCold=false}={}){
 if(!Number.isInteger(month)||month<1||month>12)throw RangeError('month')
 const flags={usedHeat:month===8?false:!!usedHeat,usedCold:month===2?false:!!usedCold}
 const kind=!flags.usedHeat&&(month===6||month===7)?'heat':!flags.usedCold&&(month===11||month===1)?'cold':null
 return {flags,kind}
}
// Call only if the original event dispatcher has reached this priority.
// Both the decision and the explicit roll consumption are exposed for replay.
function weatherLottery(month,flags,draws){
 const e=weatherEligibility(month,flags)
 if(!Array.isArray(draws)||draws.length!==Number(!!e.kind))throw RangeError('weather draws: exact arity')
 if(!e.kind)return {...e,event:null,calls:[]}
 const v=draws[0]
 if(!Number.isInteger(v)||v<1||v>4)throw RangeError('weather draw range [1,4]')
 return {...e,event:v===4?e.kind:null,calls:[{ordinal:1,site:selectors[e.kind],lo:1,hi:4,value:v}]}
}
// Apply a confirmed event. Do not invent a random result when a trace supplies none.
function applyWeatherEvent(s,e){
 if(!e)return {...s}
 if(e.kind!=='heat'&&e.kind!=='cold')throw RangeError('weather event')
 if(!Number.isInteger(s.stamina)||s.stamina<0)throw RangeError('weather stamina')
 const needed=e.kind==='heat'?'summer':'winter'
 if(!['ordinary','summer','winter'].includes(e.outfit))throw RangeError('weather attire')
 if(e.outfit!==needed&&e.ownsMatching!==false)throw Error('resolve original outfit-change prompt first')
 const loss=e.outfit===needed?0:Math.trunc(s.stamina/3)
 return {...s,stamina:s.stamina-loss,weather:{kind:e.kind,outfit:e.outfit,loss},
  usedHeat:e.kind==='heat'||!!s.usedHeat,usedCold:e.kind==='cold'||!!s.usedCold}
}
module.exports={weatherEligibility,weatherLottery,applyWeatherEvent}
