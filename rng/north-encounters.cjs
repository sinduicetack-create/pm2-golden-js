'use strict';
const {i16}=require('./win16-width.cjs');
const {forestRoute}=require('./forest-events.cjs');
// 49:2375 refreshes map and foot coordinates via 31:2ACE.
function northOpponent(area,x,y,draw){
 area=i16(area);x=i16(x);y=i16(y);
 const inBox=(l,t,r,b)=>x>=l&&x<=r&&y>=t&&y<=b;
 if(area===4){
  if(inBox(50,56,117,79))return draw(9);
  if(inBox(20,36,67,55)||inBox(92,18,139,55))return [1,2,4,5,7,8,9][draw(7)-1];
  if(inBox(4,0,71,35)||inBox(128,0,131,17))return 1;
 }else if(area===5&&(inBox(7,70,41,95)||inBox(81,55,155,95)))return 1;
 return 0;
}
function northEncounter({area,x,y,phase,signal,blocked=false},draw){
 if([1,2,3,4].includes(signal)||[3,4].includes(phase)||blocked)return null;
 if(draw(2)!==1)return null;
 const id=northOpponent(area,x,y,draw);
 return id?{id,code:forestRoute('enemy',id)[0]}:null;
}
module.exports={northOpponent,northEncounter};
