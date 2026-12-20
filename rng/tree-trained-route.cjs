'use strict';
const Journey=require('./journey.cjs');
// Ordinary training actions in a lab career. No edits to the save or RNG.
module.exports=function treeTrained(){
 let s=Journey.create('QA',true);
 for(let i=0;i<150;i++){
  if(s.phase==='announcement'){s=Journey.act(s,'continue');s=Journey.act(s,'skip');}
  if(s.sense>=200&&s.fightHidden>=12&&s.queue.length===3)return s;
  const job=s.stress>Math.max(12,s.stamina*.45)?'free':s.stamina<100||s.gold<1200?'farm':s.fightHidden<12?'combat':'poetry';
  s=Journey.act(s,job);
 }
 throw Error('Lab training target not reached');
};
