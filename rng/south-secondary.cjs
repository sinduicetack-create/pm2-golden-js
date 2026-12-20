'use strict';
const {i16}=require('./win16-width.cjs');
// 48:18BC appends in this order. Numbers are event IDs, not enemy IDs.
function southSecondaryPool(x,y,areaFlag=0){
 x=i16(x);y=i16(y);areaFlag=i16(areaFlag);
 const inBox=(l,t,r,b)=>x>=l&&x<=r&&y>=t&&y<=b;
 const wanted=inBox(123,129,140,139), pool=[];
 if(areaFlag>=0&&wanted)pool.push(2);
 if(inBox(2,41,15,51)||inBox(17,91,32,102)||inBox(100,87,118,98))pool.push(13);
 if(inBox(118,79,137,81)||inBox(16,135,43,137)||!wanted&&inBox(90,120,160,160))pool.push(23);
 if(inBox(92,60,95,80)||inBox(138,57,141,63)||inBox(146,65,148,79)||
    inBox(44,111,47,127)||inBox(72,104,75,126)||inBox(140,96,143,118))pool.push(25);
 if(areaFlag<0)pool.push(24);
 if(inBox(12,96,16,98)||inBox(20,88,23,91)||inBox(17,91,32,102)||
    inBox(33,96,37,97)||inBox(88,96,100,98)||inBox(100,87,118,98)||inBox(120,94,131,96))pool.push(22);
 if(areaFlag>=0&&y>=36)pool.push(1);
 return pool;
}
function southSecondary({x,y,areaFlag=0,blocked=false},draw){
 if(blocked)return 0;
 const pool=southSecondaryPool(x,y,areaFlag);
 return pool.length?pool[draw(pool.length)-1]:0;
}
module.exports={southSecondaryPool,southSecondary};
