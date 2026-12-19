'use strict'
const {u16,percentLong16}=require('./win16-width.cjs')
// Isolated 6:0DE5..0F75. The caller decides whether this branch runs.
const RIVAL_RULES=Object.freeze([
 ['8AEB','7D3F',90,100],['8AED','7D41',90,110],['8AFD','7D3F',80,100],
 ['8AFF','7D41',90,120],['8B01','7D43',80,100],['8B03','7D45',90,100],['8B05','7D47',90,110],
 ['8B0F','7D23',80,90],['8B13','7D4D',90,100],['8B27','7D33',80,110]
].map(x=>Object.freeze(x)))
function updateMonthlyRivalRatings(playerWords,percentages){
 if(!Array.isArray(percentages)||percentages.length!==RIVAL_RULES.length)throw RangeError('ten ordered percentages required')
 return Object.fromEntries(RIVAL_RULES.map(([r,p,lo,hi],i)=>{
  const v=playerWords[p],n=percentages[i]
  if(!Number.isInteger(v)||v< -32768||v>65535)throw RangeError('invalid player word '+p)
  if(!Number.isInteger(n)||n<lo||n>hi)throw RangeError('invalid percentage for '+r)
  return [r,u16(percentLong16(v,n))]
 }))
}
// Confirmed stored-word handoff only; not a contest simulation or winner.
function copyConfirmedRivalContestWords(rivalRatings){
 const out={}
 for(const [r,d] of [['8AEB','9CC3'],['8AED','9CC5']]){
  const v=rivalRatings[r];if(!Number.isInteger(v)||v<0||v>65535)throw RangeError('invalid rival word '+r)
  out[d]=v
 }
 return out
}


// Separate 10/31 branch: cumulative words, unlike the ten monthly overwrites.
const ANNUAL_RIVAL_RULES=Object.freeze([
 ['8AE5',50,120],['8AE9',70,100],['8AF5',5,10],['8AF7',40,100],
 ['8AF9',50,100],['8AFB',70,100],['8B07',1,3],['8B11',20,30],['8B25',5,10]
].map(x=>Object.freeze(x)))
const ANNUAL_RIVAL_FIXED=Object.freeze({'8AEF':5,'8AF1':5,'8B0D':1,'8B15':1,'8B17':1,
 '8B19':1,'8B1B':1,'8B1D':1,'8B1F':1,'8B21':1,'8B23':1,'8B29':1})
function updateRivalDate(date,playerWords,previousWords,draw){
 const monthly=updateMonthlyRivalRatings(playerWords,RIVAL_RULES.map(([, ,lo,hi])=>draw(lo,hi)));
 const update={...previousWords,...monthly};
 if(date.month===10&&date.day===31){
  const add=(k,v)=>{
   const old=update[k];
   if(!Number.isInteger(old)||old<0||old>65535)throw RangeError('invalid original rival word '+k);
   update[k]=u16(old+v);
  };
  for(const [k,lo,hi] of ANNUAL_RIVAL_RULES){
   const v=draw(lo,hi);
   if(!Number.isInteger(v)||v<lo||v>hi)throw RangeError('out of range '+k);
   add(k,v);
  }
  for(const [k,v] of Object.entries(ANNUAL_RIVAL_FIXED))add(k,v);
 }
 return update;
}
module.exports={RIVAL_RULES,ANNUAL_RIVAL_RULES,ANNUAL_RIVAL_FIXED,updateRivalDate,updateMonthlyRivalRatings,copyConfirmedRivalContestWords}
