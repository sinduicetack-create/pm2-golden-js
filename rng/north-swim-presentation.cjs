'use strict'

// Frame-level Golden evidence, separate from campaign state and the terrain mutation.
const northernSceneText=Object.freeze({
 49:[449024,10563,'c316d849a488b1545f6415fbdf304cac73fa4b8734aae493284a0e41637da6cc'],
 81:[751104,6861,'3b6f29c239b1b3e23baa8c09a3f9bc3add3e56fa97c1498f5f1eabc0fa7d5e6d']
})
const northBridgeScene=Object.freeze({
 // 49:1983. Native coordinates are on the 640?480 stage; the map view starts at (64,48).
 camera:[0,1,0,0],paint:{firstY:48,x0:272,x1:304,frames:72,ticks:3},
 terrainPatch:4,portrait:{asset:'FACE/F029.DAT',slot:3},
 captions:[{segment:49,text:0x195c,slot:3}],
 done:{bridgeGone:true,suppressRemainingEncounterChecks:true}
})
const northStairsScene=Object.freeze({
 // 81:16FB. Background, masked spirit, and restored spirit patch are separate assets.
 landing:{cameraX:3,cameraY:54,column:13,row:12,facing:0},
 spirit:{asset:'RPG/CIPBSN.DAT',mask:'RPG/CIPBSNM.DAT',x:280,y:176},
 restore:{asset:'RPG/CIPBAK.DAT',x:272,y:176},
 openingPortrait:{asset:'FACE/F167.DAT',slot:2},daughter:{asset:'FACE/F029.DAT',slot:3},
 captions:[{segment:81,text:0x15d8,slot:2},{segment:81,text:0x1623,slot:1},
  {segment:81,text:0x1694,slot:3},{segment:81,text:0x16a5,slot:1},
  {segment:81,text:0x16dc,slot:3}],
 beforePaintWait:[30,30],paint:{firstY:48,x0:288,x1:320,frames:80,ticks:3},
 terrainPatch:3,returnTrack:14
})
function northPaintRows(scene,frames){
 const {firstY,x0,x1,frames:max}=scene.paint
 if(!Number.isInteger(frames)||frames<0||frames>max)throw RangeError('invalid north scene frame')
 // Convert original screen coordinates to the web renderer's map-view coordinates.
 return {x:x0-64,y:firstY-48,width:x1-x0,height:frames*2}
}
function southSwimLayers(area,wet,column,row,facing,stride,frame){
 if(!Number.isInteger(facing)||facing<0||facing>3||!Number.isInteger(stride)||stride<0||
    !Number.isInteger(frame)||frame<0||!Number.isInteger(column)||!Number.isInteger(row))throw RangeError('invalid swim frame')
 const body=[0x284,0x280,0x288,0x28c][facing]+2*(stride%2)
 const src=[16*(body%16),16*Math.floor(body/16)]
 const water=area===3&&wet
 const layers=[{source:[...src,32,48],position:[column*16,(row+Number(water))*16]}]
 // 31:0519 uses signed -1 depth; 31:0641 clips and overlays the splash from the same masked atlas.
 if(water)layers.push({source:[128+32*(frame%4),736,32,16],position:[column*16,(row+3)*16]})
 return layers
}
module.exports={northernSceneText,northBridgeScene,northStairsScene,northPaintRows,southSwimLayers}
