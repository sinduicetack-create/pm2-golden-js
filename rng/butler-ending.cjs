'use strict';
const {i16,u16}=require('./win16-width.cjs');
const consolationButlerRelationship=(wins,relationship)=>i16(wins)<=0?u16(Math.min(100,i16(relationship+5))):relationship;
const butlerMarriageEligible=({relationship,charm,sense})=>i16(relationship)===100&&i16(charm)>=200&&i16(sense)>=250;
// 86:1145–116A: the officer is the first marriage candidate.
const officerMarriageEligible=({relationship,charm,temperament,moral,sin})=>
 i16(relationship)>=90&&i16(charm)>=200&&i16(temperament)>=250&&i16(moral)>=30&&i16(sin)<100;
// Receives already-evaluated eligibility flags in original priority order (IDs 1–5).
function marriageCandidateOrder(flags){
 if(!Array.isArray(flags)||flags.length!==5)throw new RangeError('five candidate flags required');
 const f=flags.flatMap((x,i)=>x?[i+1]:[]);
 return {primary:f[0]??0,alternative:f[1]??0};
}
module.exports={consolationButlerRelationship,butlerMarriageEligible,officerMarriageEligible,marriageCandidateOrder};
