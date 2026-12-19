'use strict'
const {next,scale}=require('./core.cjs')
// Isolated original first-day dispatcher: all three visual timers begin at 0.
// Use a copy of the post-day RNG: never alter legacy save/replay decisions.
const repeatRange=Object.freeze({nursery:3,farm:2,church:2})
function jobOpeningVariant(job,passed,hasBurden,seed){
 if(!Object.hasOwn(repeatRange,job))return undefined
 const first=next(seed),second=next(first)
 if(passed)return scale(second,1,2)-1
 return hasBurden?4:2
}
module.exports={jobOpeningVariant,repeatRange}
