'use strict'
const {next,scale}=require('./core.cjs')
const {tagDraw}=require('./rng-call-categories.cjs')
const uint=x=>Number.isInteger(x)&&x>=0&&x<=0xffffffff
function bounds(lo,hi){if(!Number.isInteger(lo)||!Number.isInteger(hi)||hi<lo||hi-lo+1>32768)throw RangeError('invalid RNG bounds')}
function createVerificationRng(tape,initialSeed){
 if(!Array.isArray(tape)||!uint(initialSeed))throw TypeError('verification needs a tape and a seed anchor')
 let i=0,seed=initialSeed
 return {
  draw(site,lo,hi){
   bounds(lo,hi)
   const expected=tagDraw(tape[i]),actual=tagDraw({site})
   if(!tape[i]||expected.category==='unknown'||actual.site!==expected.site)throw Error('RNG call mismatch at '+i)
   const computed=next(seed),value=scale(computed,lo,hi)
   if(expected.seed!==computed)throw Error('RNG seed mismatch at '+i)
   if(expected.lo!==lo||expected.hi!==hi||expected.value!==value)throw Error('RNG value or bounds mismatch at '+i)
   i++;seed=computed
   return expected.value
  },
  finish(){if(i!==tape.length)throw Error('unconsumed original RNG entries: '+(tape.length-i));return {count:i,seed}}
 }
}
function createPlayRng(decisionSeed,visualSeed){
 if(!uint(decisionSeed)||!uint(visualSeed))throw TypeError('play needs two seeds')
 const roll=(seed,lo,hi)=>{bounds(lo,hi);const after=next(seed);return [after,scale(after,lo,hi)]}
 return {
  gameplay(lo,hi){let val;[decisionSeed,val]=roll(decisionSeed,lo,hi);return val},
  presentation(lo,hi){let val;[visualSeed,val]=roll(visualSeed,lo,hi);return val},
  snapshot(){return {decisionSeed,visualSeed}}
 }
}
module.exports={createVerificationRng,createPlayRng}
