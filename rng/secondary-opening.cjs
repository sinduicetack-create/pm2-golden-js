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
function event2Opening(sense,draw){
 const skill=24+draw(21),hp=19+draw(81)
 return {opponent:2,name:0x26a7,menu:0x37,opening:0x11,combat:[30,0,hp,0],
  stats:[10,skill,18,18,0,0,100,80,30,0,3,0,0,0,0],
  pointers:[0x26ae,0,1,0x26b9,0x26ce,0x26e1,0x26ee,0x2707,0x2720],
  eligible:i16(sense)>=200}
}
function event13Opening(sense,draw){
 const skill=39+draw(16),attack=49+draw(16),hp=279+draw(121)
 const p=[0x31e4,0x3203,0x3220][draw(3)-1],q=[0x3233,0x3246,0x3263][draw(3)-1]
 return {opponent:13,name:0x31b0,menu:0x37,opening:0x11,combat:[attack,0,hp,0],
  stats:[30,skill,60,60,0,0,30,100,25,0,1,42,200,4000,10],
  pointers:[0x31b7,0x31c2,0x31cb,0x31d3,p,q,0x327a,0x3285,0x3292],
  eligible:i16(sense)>=600}
}
function event22Opening(sense,draw){
 const skill=39+draw(11),magic=29+draw(6),hp=94+draw(56),mp=34+draw(6),reward=draw(50)
 const p=[0x3d41,0x3d56,0x3d77][draw(3)-1],q=[0x3d94,0x3db9,0x3dd6][draw(3)-1]
 return {opponent:22,name:0x3d2e,menu:0x37,opening:0x11,combat:[45,25,hp,reward],
  stats:[60,skill,20,15,magic,40,30,70,30,mp,4,0,0,0,0],
  pointers:[0x3d35,0,1,0x3d3a,p,q,0x3dff,0x3e08,0x3e17],
  eligible:i16(sense)>=200}
}
function event23Opening(faith,draw){
 const attack=44+draw(6),hp=149+draw(71),reward=9+draw(71)
 const p=[0x3e47,0x3e62,0x3e7b][draw(3)-1],q=[0x3ea2,0x3ebb][draw(2)-1]
 return {opponent:23,name:0x3e24,menu:0x37,opening:0x11,combat:[attack,0,hp,reward],
  stats:[75,60,35,25,0,0,100,25,10,0,4,29,950,4000,20],
  pointers:[0x3e29,0x3e2e,0x3e37,0x3e38,p,q,0x3eda,0x3ee9,0x3efe],
  eligible:i16(faith)>=300}
}
function event24Opening(faith,draw){
 const skill=29+draw(11),attack=44+draw(6),ward=44+draw(16),hp=59+draw(61),mp=draw(20),reward=44+draw(81)
 return {opponent:24,name:0x3f11,menu:0x37,opening:0x11,combat:[attack,ward,hp,reward],
  stats:[45,skill,55,40,0,0,45,100,15,mp,4,26,500,4000,20],
  pointers:[0x3f18,0x3f1d,0x3f28,0x3f2f,0x3f3a,0x3f4d,0x3f56,0x3f5f,0x3f6e],eligible:i16(faith)>=400}
}
function event25Opening(sense,draw){
 const skill=39+draw(16),attack=59+draw(11),ward=29+draw(6),hp=89+draw(111),reward=119+draw(81)
 return {opponent:25,name:0x3f81,menu:0x37,opening:0x11,combat:[attack,ward,hp,reward],
  stats:[60,skill,50,40,0,0,50,90,50,0,4,0,0,0,0],
  pointers:[0x3f86,0,1,0x3f91,0x3f9e,0x3fb1,0x3fc4,0x3fcd,0x3fda],eligible:i16(sense)>=200}
}
function secondaryChoice(opening,action,stamina,draw){
 stamina=i16(stamina)
 const [size,,,,,,,escape]=opening.stats;
 const eligible=opening.eligible;
 if(action===0)return {path:'fight',hint:null};
 if(action===1)return eligible?{path:'leave',hint:draw(100)<=80?0xad:0xb4}:{path:'fight',hint:0xdd};
 if(action===2)return draw(100)<=escape?{path:'leave',hint:0x107}:{path:'fight',hint:0x158};
 if(action===3){
  const hunt=i16(stamina+size);
  const threshold=hunt===0?100:i16(Math.trunc(stamina*100/hunt));
  return draw(100)<=threshold||stamina>=i16(size*3)?{path:'leave',hint:0x17a}:{path:'retry',hint:0x1be};
 }
 return {path:'leave',hint:null};
}
function event1Choice(action,stamina,draw){
 return secondaryChoice({eligible:i16(stamina)>=200,stats:[50,0,0,0,0,0,0,70]},action,stamina,draw)
}
module.exports={event1Opening,event2Opening,event13Opening,event22Opening,event23Opening,event24Opening,event25Opening,event1Choice,secondaryChoice};
