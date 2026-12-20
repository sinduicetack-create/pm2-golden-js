'use strict';
const {i16}=require('./win16-width.cjs');
const {forestPool}=require('./forest-events.cjs');
const {southSecondaryPool}=require('./south-secondary.cjs');
const rect=(x,y,[l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b;
const boxes=(x,y,list)=>list.some(b=>rect(x,y,b));
const west=[
 [15,[[76,28,79,46],[80,42,115,46],[100,0,111,9],[112,5,119,41],[120,0,155,43],[95,48,159,100]]],
 [19,[[0,0,71,200],[72,76,94,200]],[[68,63,71,76]]],
 [18,[[0,28,57,100],[58,73,94,200]],[[25,36,37,50]]],
 [14,[[120,0,155,43],[95,48,159,100]]],
 [13,[[0,0,28,20]]],
 [17,[[25,36,36,50],[53,64,91,75],[53,75,69,81]]],
 [20,[[53,64,91,75],[53,75,69,81]]],
 [21,[[84,20,99,23],[84,24,87,38],[88,35,94,38],[72,77,94,82]]]
];
// Preserve original quirks: North 2536 uses x for the upper y checks,
// its area-4 x>=92 and x<=74 is unreachable, as is area-5 x>=128 and x<=67.
const north=[
 [1,[[4,16,27,32767],[28,6,71,32767]],[]],
 [4,[[8,0,56,43],[40,44,67,63]],[[33,7,137,36],[95,32,129,50],[82,51,103,58],[121,14,155,37]]],
 [2,[[4,6,71,40],[92,0,139,21]],[[128,67,131,95]],[[14,0,15,15]]],
 [3,[[14,0,33,28]],[[7,44,75,95],[81,38,159,88],[95,32,118,37]]],
 [6,[],[[33,7,137,36],[79,27,90,31]]],
 [5,[[14,0,15,16],[32,0,33,6],[128,0,131,17]],[[-32768,-32768,32767,32767]]]
];
function regionalSecondaryPool(region,ctx){
 const x=i16(ctx.x),y=i16(ctx.y),flag=i16(ctx.areaFlag??0)
 if(region==='east')return forestPool(x,y,flag)
 if(region==='south')return southSecondaryPool(x,y,flag)
 if(region==='west')return west.filter(([,include,exclude])=>boxes(x,y,include)&&!boxes(x,y,exclude??[])).map(([id])=>id)
 if(region==='north'){
  if(![4,5].includes(ctx.area))return []
  return north.filter(([,one,two,exclude])=>boxes(x,y,ctx.area===4?one:two)&&!(ctx.area===4&&boxes(x,y,exclude??[]))).map(([id])=>id)
 }
 return []
}
function regionalSecondary(region,ctx,draw){
 if(ctx.blocked)return 0
 const pool=regionalSecondaryPool(region,ctx)
 return pool.length?pool[draw(pool.length)-1]:0
}
module.exports={regionalSecondaryPool,regionalSecondary};

// Original region dispatcher after the clock/movement signal has been produced.
// Do not use this helper to generate/reseed the clock signal itself. The fixed
// callback enters the native prepass; ordinary is the raw opponent lookup,
// not the public *Encounter wrapper, which already draws the 1..2 gate.
// Both may draw from the caller's stream; a falsey ID means that route missed.
function regionalEncounterPriority(region,ctx,draw,{fixed=()=>0,ordinary=()=>0,pool=regionalSecondaryPool}={}){
 const signal=i16(ctx.signal),phase=i16(ctx.phase)
 if(signal===0)return {kind:'none',id:0}
 if(signal===1)return {kind:'terrain',id:0}
 if(signal===3)return {kind:'menu',id:0}
 if(signal===4)return {kind:'pickup',id:0}
 const forced=fixed(ctx,draw)
 if(forced)return {kind:'fixed',id:forced}
 if(signal===2||phase===3||phase===4)return {kind:'clock',id:0}
 if(i16(ctx.blocked??0)===0&&draw(2)===1){
  const enemy=ordinary(ctx,draw)
  if(enemy)return {kind:'enemy',id:enemy}
 }
 if(i16(ctx.secondaryBlocked??0)===0){
  const ids=pool(region,ctx)
  if(ids.length)return {kind:'secondary',id:ids[draw(ids.length)-1]}
 }
 return {kind:'clock',id:0}
}

module.exports.regionalEncounterPriority=regionalEncounterPriority
