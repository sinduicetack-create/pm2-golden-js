'use strict';
const {i16}=require('./win16-width.cjs');
const {forestRoute,forestPickup}=require('./forest-events.cjs');
function southOpponent(x,y,areaFlag,draw){
 x=i16(x);y=i16(y);
 if(i16(areaFlag)<0)return 0;
 const within=(l,t,r,b)=>x>=l&&x<=r&&y>=t&&y<=b;
 if(within(0,0,160,36))return draw(9);
 if(within(60,37,63,47)||within(96,37,99,43)||within(100,42,133,43)||within(134,42,141,57))
  return [1,2,4,5,7,8,9][draw(7)-1];
 if(within(27,46,59,59)||within(60,48,77,59)||within(92,50,119,59))return 1;
 return 0;
}
// After the dragon and pickup handlers have yielded; secondary event
// selection is deliberately not interpreted as an opponent.
function southEncounter({x,y,areaFlag=0,phase,signal,blocked=false},draw){
 if([1,2,3,4].includes(signal)||[3,4].includes(phase)||blocked)return null;
 if(draw(2)!==1)return null;
 const id=southOpponent(x,y,areaFlag,draw);
 return id?{id,code:forestRoute('enemy',id)[0]}:null;
}
// South 48:0C72 delegates to the same item frequency tiers as East.
// Retain the original inventory argument for verification; the browser
// only persists the item identity until the shared item effect model is ready.
function southPickup(draw){
 const item=forestPickup(draw(100));
 return {item,gold:item?0:draw(50),effectWord:item===26||item===42?4000:0};
}
module.exports={southOpponent,southEncounter,southPickup};
