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
// Ordinary native dispatcher with 9AF3 at 0/1: remember animation-only
// timers for successive attendance days of this period. All are 16-bit words.
function jobClipStep(job,prior,passed,hasBurden,draw){
 if(!Object.hasOwn(repeatRange,job))throw Error('unsupported animation')
 let [repeat,success,fail,failHold]=prior
 const wrap=x=>x&65535
 if(!failHold){
  draw(1,2)
  fail=success
  failHold=job==='farm'?2:job==='nursery'?(fail===0?1:3):(fail===0?1:2)
 }
 if(!repeat){
  success=draw(1,2)-1
  repeat=draw(1,repeatRange[job])+Number(job!=='nursery')
 }
 repeat=wrap(repeat-1)
 let variant
 if(passed){failHold=0;variant=success}
 else if(hasBurden)variant=4
 else {failHold=wrap(failHold-1);variant=2+fail}
 return {variant,timers:[repeat,success,fail,failHold]}
}
const allJobRepeatRange=Object.freeze({
 nursery:3,farm:2,church:2,
 housework:2,job34:2,job37:2,job38:2,hairdresser:2,
 job39:2,job40:2,job41:2,job42:2,job43:2,job44:2,nightclub:2
})
function extendedJobClipStep(job,prior,passed,hasBurden,draw){
 if(Object.hasOwn(repeatRange,job))return jobClipStep(job,prior,passed,hasBurden,draw)
 if(!Object.hasOwn(allJobRepeatRange,job))throw Error('unsupported animation')
 let [repeat,success,fail,failHold]=prior
 const wrap=x=>x&65535
 if(!failHold){
  draw(1,2)
  fail=success
  failHold=fail===0?1:2
 }
 if(!repeat){
  success=draw(1,2)-1
  repeat=draw(1,allJobRepeatRange[job])+1
 }
 repeat=wrap(repeat-1)
 let variant
 if(passed){failHold=0;variant=success}
 else if(hasBurden)variant=4
 else {failHold=wrap(failHold-1);variant=2+fail}
 return {variant,timers:[repeat,success,fail,failHold]}
}
module.exports={jobOpeningVariant,jobClipStep,repeatRange,allJobRepeatRange,extendedJobClipStep}
