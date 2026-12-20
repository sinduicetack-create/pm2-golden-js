'use strict';
const {i16,add16}=require('./win16-width.cjs');
const {creditWallet}=require('./wallet.cjs');
const {guardianTrial,runTrialRound}=require('./forest-attack-study.cjs');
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
function event1Trial(v,gear,magic,power,opening){
 const [attack,ward,hp,reward]=opening.combat;
 const t=guardianTrial(v,gear,magic,power);
 return {...t,guardian:false,secondary:true,reward,hero:{...t.hero,ward:gear.pMDef},
  foe:{hp,mp:0,skill:35,attack,defence:28,magic:0,power:0,ward,resolve:30,escape:70,critical:0}};
}
function event1Turn(t,action,draw){
 if(!t.secondary||!['attack','spell','pill','bomb'].includes(action))throw RangeError('unverified secondary action');
 return runTrialRound(t,action,draw);
}
module.exports={event1Settlement,secondaryRoundLimit,event1Trial,event1Turn};
