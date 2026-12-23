'use strict';
const {i16,add16}=require('./win16-width.cjs');
const {creditWallet}=require('./wallet.cjs');
const {guardianTrial,runTrialRound}=require('./forest-attack-study.cjs');
const {dropFor}=require('./secondary-registry.cjs');
// Segment 51 event 1. This is settlement for a known result, not a turn simulator.
function event1Settlement({status,reward,gold,sin,wins,butler,bag,event=1,demonSwordClaimed=false},draw){
 if(![1,2,3,4].includes(status)||!Number.isInteger(event)||event<1||event>25)throw RangeError('secondary result');
 let item=0;
 if(status===1){
  if(i16(reward)>0)gold=creditWallet(gold,reward);
  sin=add16(sin,3);wins=add16(wins,1);
  const drop=event===20&&demonSwordClaimed?null:dropFor(event);
  if(drop&&draw(100)<=drop[1]&&bag<50)item=drop[0];
 }else if(status===2){
  butler=Math.min(100,add16(butler,2));
 }
 return {gold,sin,wins,butler,item,returnHome:status===2};
}
function secondaryRoundLimit(kind){return kind===7?{rounds:60,status:3}:{rounds:20,status:4};}
function event1Trial(v,gear,magic,power,opening){
 const [attack,ward,hp,reward]=opening.combat;
 const t=guardianTrial(v,gear,magic,power);
 const stats=opening.stats??[50,35,28,20,0,0,30,70,0,0]
 return {...t,guardian:false,secondary:true,specialEvent:opening.opponent??1,reward,hero:{...t.hero,ward:gear.pMDef},
  foe:{hp,mp:stats[9],skill:stats[1],attack,defence:stats[2],magic:stats[4],power:stats[5],ward,
   resolve:stats[6],escape:stats[7],critical:stats[8]}};
}
function event1Turn(t,action,draw){
 if(!t.secondary||!['attack','spell','pill','bomb'].includes(action))throw RangeError('unverified secondary action');
 return runTrialRound(t,action,draw);
}
module.exports={event1Settlement,secondaryRoundLimit,event1Trial,event1Turn};
