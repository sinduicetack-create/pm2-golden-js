'use strict';
// Only the observed babysitting job. No hidden draw defaults for status checks.
function next(state){return (Math.imul(state,0x015a4e35)+1)>>>0}
function scale(state,lo,hi){
 return lo+Math.floor(((state>>>16)&32767)*(hi-lo+1)/32768)
}
function work(before,rand){
 const {week,stamina,charm,sense,stress,rate,a,b}=before;
 if(!week)return {charm,sense,stress,add:0};
 let score=stamina-rand(0,stress+3);
 if(a && rand(1,100)<=20)score=0;
 if(b>=10 && rand(1,100)<=(b>=30?80:40))score=0;
 const ok=+(score>=20);
 return {score,ok,add:ok*rate,charm:Math.max(0,charm-1),sense:sense+1,stress:stress+3}
}
function settle(wage,wins,days){return wage+(days>0&&wins===days?Math.floor(wage/2):0)}
module.exports={next,scale,work,settle}
