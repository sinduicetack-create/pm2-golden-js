'use strict'
const {i16,add16,percentLong16}=require('./win16-width.cjs');

// Currency evidence: PM2WIN nursery 33:0780-079A; 119:0F06.
function settleSubtotal(subtotal,wins,work,bonusPercent=50){
 const base=i16(subtotal);
 const allSuccess=i16(wins)===i16(work);
 const bonus=allSuccess?percentLong16(base,bonusPercent):0;
 return {base,bonus,wage:add16(base,bonus),allSuccess};
}
// Only scheduled workdays belong here. false = worked but failed.
// Sundays/absence are handled by the scheduling layer, not guessed here.
function settleOutcomes(outcomes,rate,bonusPercent=50){
 if(!Array.isArray(outcomes)||!outcomes.every(v=>typeof v==='boolean'))throw TypeError('workday success flags');
 if(!Number.isInteger(rate)||rate<0||rate>32767||!Number.isInteger(bonusPercent)||bonusPercent<0||bonusPercent>100)throw RangeError('rate / bonus');
 let subtotal=0,wins=0;
 for(const ok of outcomes)if(ok){subtotal=add16(subtotal,rate);wins++;}
 return {wins,work:outcomes.length,...settleSubtotal(subtotal,wins,outcomes.length,bonusPercent)};
}
module.exports={settleSubtotal,settleOutcomes};
