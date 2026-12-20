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
// 86:1170 / 11E7 / 1215. Compare signed 16-bit words, including the doubled thresholds.
function parentMarriageEligible({relationship,intelligence,temperament,charm,moral,faith,sin}){
 const m=i16(moral),f=i16(faith),threshold=i16(2*Math.max(m,f));
 return i16(relationship)===100&&m>=100&&f>=100&&i16(sin)<100&&
  [intelligence,temperament,charm].every(v=>i16(v)>=threshold);
}
const demonMarriageEligible=({bargains,charm,temperament,moral,sin})=>
 i16(bargains)>0&&i16(charm)>=300&&i16(temperament)>=200&&i16(sin)>=i16(2*i16(moral));
const dragonMarriageEligible=accepted=>i16(accepted)!==0;
const spouses=Object.freeze(['','青年武官（王子）','養父','管家','魔王路西弗','龍族青年']);
const marriageStyle=Object.freeze([1,2,3,2,3,2,1,2,1,1]);
const marriageLines=Object.freeze([null,[0xc71,0xce4,0xd43],[0xdb4,0xe1f,0xe98],[0xf09,0xf86,0xfdd],[0x1036,0x109d,0x1124],[0x11ab,0x11f8,0x124d]]);
function marriageCandidates(s){
 const flags=[
  officerMarriageEligible({...s,relationship:s.officerRelation}),
  parentMarriageEligible({...s,relationship:s.familyRelation}),
  butlerMarriageEligible({...s,relationship:s.butler}),
  demonMarriageEligible({...s,bargains:s.demonBargains}),
  dragonMarriageEligible(s.dragonBetrothed?1:0)
 ];
 return {...marriageCandidateOrder(flags),flags};
}
function marriageScore(primary){
 return primary===1?200:primary===4?-200:0;
}
const dragonProposalGate=s=>i16(s.age)>=16&&!!s.westDragonCleared&&i16(s.westElderAffinity)>=2&&!s.dragonProposalDone;
// 14:15F6–1619. Coordinates are the original foot tile checked after choosing to camp.
const demonBanquetGate=(x,y,seen)=>!seen&&Number.isInteger(x)&&Number.isInteger(y)&&x>=77&&x<=91&&y>=61&&y<=72;
const demonBoonStats=Object.freeze(['stamina','strength','intelligence','temperament','charm']);
module.exports={consolationButlerRelationship,butlerMarriageEligible,officerMarriageEligible,parentMarriageEligible,demonMarriageEligible,
 dragonMarriageEligible,marriageCandidateOrder,marriageCandidates,marriageScore,marriageStyle,marriageLines,spouses,
 dragonProposalGate,demonBanquetGate,demonBoonStats};
