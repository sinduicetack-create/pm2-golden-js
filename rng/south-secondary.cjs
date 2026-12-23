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
// Original South CHIP atlas, 31:1EA7 and 31:1F7F. Both feet must be wet.
const water6=new Set([0,1,2,3,16,17,18,19,30,31,64,65,66,67,80,81,82,83,94,95]);
function southWetTile(chip){
 chip=i16(chip);
 return chip===2*128+120||chip===2*128+125||
  Math.trunc(chip/128)===6&&water6.has(chip%128);
}
function southWaterFlag(map,x,y){
 if(map?.region!=='RPGS'||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+1>=map.width||y>=map.height)return 0;
 const i=y*map.width+x;
 return southWetTile(map.tiles[i])&&southWetTile(map.tiles[i+1])?-1:0;
}
// East uses a different atlas and accepts only the eight entries in 31:208F.
const eastWater3=new Set([0,1,16,17,64,65,80,81])
function eastWaterFlag(map,x,y){
 if(map?.region!=='RPGE'||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+1>=map.width||y>=map.height)return 0
 const i=y*map.width+x
 const wet=chip=>Math.trunc(i16(chip)/128)===3&&eastWater3.has(i16(chip)%128)
 return wet(map.tiles[i])&&wet(map.tiles[i+1])?-1:0
}
module.exports={southSecondaryPool,southSecondary,southWetTile,southWaterFlag,eastWaterFlag};
