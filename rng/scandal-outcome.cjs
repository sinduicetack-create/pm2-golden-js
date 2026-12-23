'use strict'
const {i16,add16}=require('./win16-width.cjs')

// 68:0344–0375, after event 23 has already been selected by 15:0450.
// Passing this second roll goes around the date/flag write at 68:04AC;
// the event return latch is raised for either dialogue branch.
function scandalOutcome({moral,faith,charm},draw){
 const combined=add16(moral,faith),denominator=i16(charm)
 const threshold=denominator===0?100:i16(Math.trunc(100*combined/denominator))
 const roll=draw(1,100)
 if(!Number.isInteger(roll)||roll<1||roll>100)throw RangeError('event 23 roll')
 return {threshold,roll,setsFlag:roll>threshold}
}
module.exports={scandalOutcome}
