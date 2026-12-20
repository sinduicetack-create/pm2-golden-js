'use strict'
const oracle=require('./martial-presentation-golden.json')
const entries=Object.freeze({ready:0x10a0,enemyPhysical:0x10bc,enemyMagic:0x10d8,
 playerPhysical:0x10f9,playerMagic:0x1115,playerWin:0x1136,enemyWin:0x1152})
const outcomes=Object.freeze({miss:0,hit:1,critical:2,blocked:3})
const base=Object.freeze({x:104,y:94,columns:8,tile:80})
function martialAtlases(opponent,equippedId=null){
 if(!Number.isInteger(opponent)||opponent<2||opponent>18)throw RangeError('Original martial opponent required')
 // Native selector uses item IDs in 0x7E1D; only IDs 11–15 choose B001B–F.
 const variant=Number.isInteger(equippedId)&&equippedId>=11&&equippedId<=15?equippedId-10:0
 return {1:'B001'+String.fromCharCode(65+variant),2:'B'+String(opponent).padStart(3,'0')}
}
function martialMotionFrames(key,opponent,outcome='miss'){
 if(!Object.hasOwn(entries,key)||!Object.hasOwn(outcomes,outcome))throw RangeError('Unknown martial cue')
 martialAtlases(opponent)
 const [index,sounds]=oracle.clips[entries[key].toString(16)+'/'+opponent+'/'+outcomes[outcome]]
 return oracle.frames[index].map((draws,tick)=>({
  // 30:14D4 skips negative indices; preserve the admitted draw order.
  draws:draws.filter(([, , ,frame])=>frame<32768).map(([atlas,octets,y,frame])=>[
   atlas,base.x+octets*8,base.y+y,frame
  ]),
  sounds:sounds.filter(([i])=>i===tick).map(([,id])=>id)
 }))
}
function martialRoundPresentation(stages,opponent){
 let side=null
 const result=[]
 for(const step of stages){
  if(step.type==='pChoice'||step.type==='eChoice'){
   side=step.type==='pChoice'?'player':'enemy'
   const key=side+(step[side==='player'?'pAction':'eAction']===2?'Magic':'Physical')
   side={actor:side,key}
  }else if(step.type==='drawPanel'&&side){
   const critical=step[side.actor==='player'?'criticalP':'criticalE']
   const outcome=step.hitFlag!==1?'miss':step.blocked?'blocked':critical?'critical':'hit'
   result.push({key:'ready',frames:martialMotionFrames('ready',opponent)})
   result.push({...side,outcome,frames:martialMotionFrames(side.key,opponent,outcome)})
   side=null
  }else if(step.type==='winner'&&step.winner){
   const key=step.winner===1?'playerWin':'enemyWin'
   result.push({key,frames:martialMotionFrames(key,opponent)})
  }
 }
 return result
}
const names={0x184:'SSSHOU',0x185:'SSSHOUM',0x16a:'SMOJI01',0x16b:'SMOJI01M',0x16c:'SMOJI02',0x16d:'SMOJI02M'}
function martialAwardPresentation(rank){
 if(rank!==null&&rank!==1&&rank!==2)throw RangeError('Unknown martial award')
 return {music:'G26',board:oracle.awardCards.map(([art,mask,x,y])=>({art:names[art],mask:names[mask],x,y})),
  player:rank===1?{bonus:3000,possiblePrizeSword:true}:rank===2?{bonus:1000,possiblePrizeSword:false}:null}
}
function compositeMartialTick(scene,atlases,draws){
 if(scene.width!==640||scene.height!==480||scene.rgba.length!==640*480*4)throw RangeError('Native martial scene must be 640x480')
 const out=scene.rgba.slice(),size=base.tile;
 for(const [which,left,top,frame] of draws){
  const src=atlases[which]
  if(!src||src.width!==size*base.columns||src.height%size||frame>=base.columns*(src.height/size))throw RangeError('Unknown original martial tile')
  const sx=(frame%base.columns)*size,sy=Math.trunc(frame/base.columns)*size
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   if(left+x<0||left+x>=scene.width||top+y<0||top+y>=scene.height)continue
   const i=((sy+y)*src.width+sx+x)*4
   if(src.rgba[i+3])out.set(src.rgba.subarray(i,i+4),((top+y)*scene.width+left+x)*4)
  }
 }
 return out
}
module.exports={martialAtlases,martialMotionFrames,martialRoundPresentation,martialAwardPresentation,compositeMartialTick}
