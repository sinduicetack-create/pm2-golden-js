'use strict'
// Deterministic policy for the eight naturally earned annual meetings. No state writes.
function officerPlan(s){
 const a=s.stamina<160?'farm':s.charm<75&&s.gold>900?'dance':
  s.temperament<254&&s.gold>900?'etiquette':s.age>=15&&s.charm<204&&s.charm>=70?'job44':
  s.moral<45||s.sin>130?'church':s.charm>=204&&s.temperament>=254?'free':'job34'
 return s.queue.map((_,i)=>i===0||i===1&&['farm','church','job34'].includes(a)?a:'free')
}
module.exports={officerPlan}
