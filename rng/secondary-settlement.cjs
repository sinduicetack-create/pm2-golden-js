'use strict';
const {i16,add16}=require('./win16-width.cjs');
const {creditWallet}=require('./wallet.cjs');
// Segment 51 event 1. This is settlement for a known result, not a turn simulator.
function event1Settlement({status,reward,gold,sin,wins,butler,bag},draw){
 if(![1,2,3,4].includes(status))throw RangeError('secondary result');
 let item=0;
 if(status===1){
  if(i16(reward)>0)gold=creditWallet(gold,reward);
  sin=add16(sin,3);wins=add16(wins,1);
  if(draw(100)<=15&&bag<50)item=16;
 }else if(status===2){
  butler=Math.min(100,add16(butler,2));
 }
 return {gold,sin,wins,butler,item,returnHome:status===2};
}
function secondaryRoundLimit(kind){return kind===7?{rounds:60,status:3}:{rounds:20,status:4};}
module.exports={event1Settlement,secondaryRoundLimit};
