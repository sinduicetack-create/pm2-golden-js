'use strict';
const {i16}=require('./win16-width.cjs');
const {forestRoute}=require('./forest-events.cjs');
// Original 47:1A14 checks ordered inclusive rectangles; overlap uses the first.
function westOpponent(x,y,draw){
 x=i16(x);y=i16(y);
 const inside=(l,t,r,b)=>x>=l&&x<=r&&y>=t&&y<=b;
 if(inside(160,0,200,45)||inside(166,46,200,100))return draw(9);
 if(inside(136,0,160,45)||inside(104,46,166,100))return [1,2,4,5,7,8,9][draw(7)-1];
 if(inside(120,0,135,45)||inside(95,45,103,100))return 1;
 return 0;
}
function westEncounter({x,y,phase,signal,blocked=false},draw){
 if([1,2,3,4].includes(signal)||[3,4].includes(phase)||blocked)return null;
 if(draw(2)!==1)return null;
 const id=westOpponent(x,y,draw);
 return id?{id,code:forestRoute('enemy',id)[0]}:null;
}
module.exports={westOpponent,westEncounter};
