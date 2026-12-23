'use strict'
const a=require('node:assert/strict')
const {northBridgeScene,northStairsScene,northPaintRows,southSwimLayers}=require('./north-swim-presentation.cjs')
a.deepEqual(northPaintRows(northBridgeScene,0),{x:208,y:0,width:32,height:0})
a.deepEqual(northPaintRows(northBridgeScene,72),{x:208,y:0,width:32,height:144})
a.deepEqual(northPaintRows(northStairsScene,80),{x:224,y:0,width:32,height:160})
a.throws(()=>northPaintRows(northBridgeScene,73),RangeError)
a.deepEqual(northBridgeScene.done,{bridgeGone:true,suppressRemainingEncounterChecks:true})
for(let rotation=0;rotation<4;rotation++)for(let step=0;step<4;step++)for(let frame=0;frame<8;frame++){
 const dry=southSwimLayers(3,false,7,5,rotation,step,frame)
 const wet=southSwimLayers(3,true,7,5,rotation,step,frame)
 a.deepEqual(dry[0].source,[16*([4,0,8,12][rotation]+2*(step%2)),640,32,48])
 a.deepEqual(dry[0].position,[112,80]);a.equal(dry.length,1)
 a.deepEqual(wet[0],{source:dry[0].source,position:[112,96]})
 a.deepEqual(wet[1],{source:[128+32*(frame%4),736,32,16],position:[112,128]})
}
console.log('North animation timing and South dry/wet frame matrix passed')
