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
  if(['combat','sword'].includes(job)){
   const probe=Journey.act(s,job)
   if(probe.log.at(-1)?.insufficientTuition)act('farm')
   else act(job)
  }else act(job)
  if(s.swordHidden>=145&&s.fightHidden>=185&&s.phase==='plan'&&s.queue.length===3)
   return {state:s,periods:i+1,actions}
 }
 throw Error('Training target not reached')
}
module.exports=buildGuardianCareer

// Standard preset; all stats and funds are earned with replayable public actions.
function standardGuardianCareer(){
 let state=Journey.fresh('QA','A')
 const actions=[]
 const act=key=>{state=Journey.act(state,key);actions.push(key)}
 for(const key of ['town','clothes','buy44','buy45','back','back'])act(key)
 for(let i=0;i<450;i++){
  if(state.age>=18)break
  if(state.fightHidden>=185&&state.swordHidden>=145&&state.phase==='plan'&&state.queue.length===3)
   return {state,actions,steps:i}
  if(state.phase!=='plan'){
   const phase=state.phase
   const weather=state.outfit!==state.pendingSeason?.target&&state.bag.includes(state.pendingSeason?.target)
   const decisions={announcement:'continue',choice:'skip',seasonal:weather?'season-wear':'season-continue',
    'visiting-merchant':'merchant-leave','daily-event':state.log.at(-1)?.dailyEvent?.id===21?'duel-refuse':'daily-continue',
    'duel-result':'daily-continue','daily-offer':'daily-discourage','daily-intervention':'daily-continue',
    'daily-missing':'daily-wait','dragon-proposal':'dragon-proposal-decline','jester-home':'jester-continue'}
   if(!decisions[phase])throw Error('Training interrupted by '+phase)
   act(decisions[phase]);continue
  }
  const health=Journey.healthStatus(state)
  const studying=state.gold>=500
  const job=health.sick?(Journey.restOptions(state).includes('care-steward')?'care-steward':'free'):
   state.stress>Math.max(12,state.stamina*.40)?'free':state.stamina<220||!studying?'farm':state.fightHidden<185?'combat':'sword'
  try{act(job)}catch(e){if(!['combat','sword'].includes(job)||!e.message.includes('學費不足'))throw e;act('farm')}
 }
 throw Error('Standard training target not reached')
}
module.exports.standard=standardGuardianCareer
