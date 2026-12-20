'use strict';
const {add16,i16}=require('./win16-width.cjs');
const {creditWallet}=require('./wallet.cjs');
const entries=[500,1500,3500];
// Monthly event 42, original 7:019C. Only an unclaimed win, exactly 1,
// qualifies. Available does not mean higher-priority events have cleared.
function dragonBountyGate(flags){
 return flags.some(flag=>i16(flag)===1);
}
// Segment 80:0000. A double tie favors Warrior (80:0448–0460).
function dragonBounty({flags,warrior,magic,gold,martialMarks=0,magicMarks=0,visits=0}){
 if(!dragonBountyGate(flags))throw RangeError('No unclaimed dragon win');
 const won=flags.map((f,i)=>i16(f)===1?i:-1).filter(i=>i>=0);
 const pay=won.reduce((sum,i)=>add16(sum,entries[i]),0);
 const left=i16(martialMarks),right=i16(magicMarks),w=i16(warrior),m=i16(magic);
 const kind=left>right?1:left<right?2:w>=m?1:2;
 const bonus=won.length*30;
 return {flags:flags.map((f,i)=>won.includes(i)?2:i16(f)),kind,gold:creditWallet(gold,pay),pay,
  warrior:add16(w,kind===1?bonus:0),magic:add16(m,kind===2?bonus:0),count:won.length,visits:add16(visits,1),
  martialMarks:0,magicMarks:0};
}
module.exports={dragonBountyGate,dragonBounty};
