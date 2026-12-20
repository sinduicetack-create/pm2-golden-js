'use strict';
const {i16}=require('./win16-width.cjs');
// Segment 51 event 1, opening only. Four ranges and four dialogue indices
// are initialized even if the hero leaves without entering combat.
function event1Opening(stamina,draw){
 const combat=[40+draw(26)-1,10+draw(6)-1,60+draw(61)-1,10+draw(141)-1];
 const variants=[
  [0x250d,0x251a,0x252d],[0x2542,0x255b,0x2580],
  [0x25a1,0x25be,0x25e7],[0x260e,0x262d,0x2644]
 ].map(row=>row[draw(3)-1]);
 return {opponent:1,name:0x24eb,menu:0x37,opening:0x11,combat,
  stats:[50,35,28,20,0,0,30,70,0,0,3,16,30,0,15],
  pointers:[0x24f8,0x24fd,0x2504,...variants,0x2675,0x2696],
  eligible:i16(stamina)>=200};
}
// 51:0551–0976, first choice only. No combat or movement is simulated.
function event1Choice(action,stamina,draw){
 stamina=i16(stamina);
 if(action===0)return {path:'fight',hint:null};
 if(action===1)return stamina>=200?{path:'leave',hint:draw(100)<=80?0xad:0xb4}:{path:'fight',hint:0xdd};
 if(action===2)return draw(100)<=70?{path:'leave',hint:0x107}:{path:'fight',hint:0x158};
 if(action===3){
  const hunt=i16(stamina+50);
  const threshold=hunt===0?100:i16(Math.trunc(stamina*100/hunt));
  return draw(100)<=threshold||stamina>=150?{path:'leave',hint:0x17a}:{path:'retry',hint:0x1be};
 }
 return {path:'leave',hint:null};
}
module.exports={event1Opening,event1Choice};
