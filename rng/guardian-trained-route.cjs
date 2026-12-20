'use strict'
const Journey=require('./journey.cjs')
// Real plans only. This is a repeatable career in lab mode, whose initial
// warrior/magic ratings are higher; ordinary career cannot yet enter the map.
function buildGuardianCareer(lab=true){
 let s=Journey.create('QA',lab)
 const actions=[]
 function act(a){s=Journey.act(s,a);actions.push(a)}
 for(let i=0;i<180;i++){
  if(s.phase==='announcement'){act('continue');act('skip')}
  const job=s.stress>Math.max(12,s.stamina*.45)?'free':s.stamina<220?'farm':s.fightHidden<185?'combat':'sword'
  try{act(job)}catch(e){
   if(!['combat','sword'].includes(job)||!e.message.includes('學費不足'))throw e
   act('farm')
  }
  if(s.swordHidden>=145&&s.fightHidden>=185&&s.phase==='plan'&&s.queue.length===3)
   return {state:s,periods:i+1,actions}
 }
 throw Error('Training target not reached')
}
module.exports=buildGuardianCareer
