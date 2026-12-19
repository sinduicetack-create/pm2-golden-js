'use strict'
// Static Windows NE scheduler, segment 15:0B8D..0BFE.
// Inputs are resolved first calendar day and actual last day of month.
function splitMonthlySchedule(start,end){
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||start>end||end<28||end>31)throw RangeError('calendar bounds');
 const periods=[];
 for(let i=0;i<3;i++){
  const last=i===2||start+12>=end?end:start+9;
  periods.push([start,last]);
  if(last===end)return periods;
  start=last+1;
 }
 return periods;
}
module.exports={splitMonthlySchedule};
