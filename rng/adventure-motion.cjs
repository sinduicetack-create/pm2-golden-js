'use strict'
const {sizes}=require('./adventure-map.cjs')
// Original segment 15 departure arguments: area, camera column/row, sprite column/row, facing.
const entries=Object.freeze({
 RPGE:[1,0,50,4,10,3],RPGW:[2,172,26,21,8,2],RPGS:[3,48,0,13,6,1],RPGN1:[4,88,56,13,15,0]
})
const directions=Object.freeze({north:[0,-1,0],south:[0,1,1],west:[-1,0,2],east:[1,0,3]})
function beginExpedition(region){
 if(!Object.hasOwn(entries,region))throw Error('Unknown expedition entrance')
 const [area,cameraX,cameraY,column,row,facing]=entries[region]
 return {region,area,cameraX,cameraY,column,row,facing}
}
// This routine is only the camera update AFTER the original movement checker accepts a tile.
// It does not decide collisions, resource costs, return-to-castle, or event transitions.
function shiftExpeditionCamera(s,direction){
 if(!Object.hasOwn(directions,direction)||!Object.hasOwn(sizes,s.region))throw Error('Unknown expedition direction or map')
 return shiftOffset(s,...directions[direction])
}
function shiftOffset(s,dx,dy,facing){
 let {cameraX,cameraY,column,row}=s
 const [width,height]=sizes[s.region]
 const x=cameraX+column+dx,y=cameraY+row+dy
 if(x<0||x>=width||y<0||y>=height)throw Error('Expedition step leaves the map')
 column+=dx;row+=dy
 if(cameraX>0&&column<4){cameraX--;column++}
 if(cameraX+28<width&&column>22){cameraX++;column--}
 if(cameraY>0&&row<4){cameraY--;row++}
 if(cameraY+24<height&&row>17){cameraY++;row--}
 return {...s,cameraX,cameraY,column,row,facing}
}
function expeditionTerrainStep(s,direction,attributes){
 if(!Object.hasOwn(directions,direction)||!Object.hasOwn(sizes,s.region))throw Error('Unknown expedition direction or map')
 const [width,height]=sizes[s.region]
 if(attributes?.length!==width*height)throw Error('Incorrect expedition attribute layer size')
 const [dx,dy,heading]=directions[direction]
 const x=s.cameraX+s.column,y=s.cameraY+s.row+2
 const pair=(xx,yy)=>xx>=0&&xx+1<width&&yy>=0&&yy<height?[attributes[yy*width+xx],attributes[yy*width+xx+1]]:[0,0]
 let horizontal=s.lastHorizontal===3?3:2,vertical=s.lastVertical===1?1:0
 if(dx)horizontal=heading
 else vertical=heading
 const hx=horizontal===2?-1:1,vy=vertical===0?-1:1
 // Native tries straight, then two offsets; the order differs by axis.
 const attempts=dx?[[dx,0],[dx,vy],[dx,-vy]]:[[0,dy],[-hx,dy],[hx,dy]]
 for(const [mx,my] of attempts){
  // The footprint is two rows below the sprite origin.
  if(y+my<2)continue
  const terrain=pair(x+mx,y+my)
  if(terrain.includes(0))continue
  const code=[7,4,5].find(k=>terrain.includes(k))??null
  const state=shiftOffset({...s,lastHorizontal:horizontal,lastVertical:vertical},mx,my,heading)
  return {state,dx:mx,dy:my,code,forcedDirection:code===4?horizontal:code===5?vertical:null}
 }
 return {state:{...s,facing:heading,lastHorizontal:horizontal,lastVertical:vertical},dx:0,dy:0,
  code:pair(x,y).includes(7)?7:null,forcedDirection:null}
}
// A click names the visible left-foot tile, not the sprite's top-left origin.
// Plan only inputs, with the native movement evaluator. Scripted tiles may
// be the destination, never a shortcut through an event or region transition.
function expeditionTapTile(w,xf,yf){
 if(!w||!Number.isFinite(xf)||!Number.isFinite(yf)||xf<0||xf>=1||yf<0||yf>=1)return null
 const x=Math.floor(xf*28),y=Math.floor(yf*24)
 if(x===27&&y<6)return null // clipped column in the first six rows of the original viewport
 return {x:w.cameraX+x,y:w.cameraY+y}
}
const expeditionFoot=w=>({x:w.cameraX+w.column,y:w.cameraY+w.row+2})
const plannerDirections=Object.freeze(Object.keys(directions))
function expeditionTapRoute(walker,attributes,target){
 const dims=sizes[walker?.region]
 if(!dims||!target||!Number.isInteger(target.x)||!Number.isInteger(target.y))return null
 const [width,height]=dims
 if(attributes?.length!==width*height||target.x<0||target.x>=width-1||target.y<2||target.y>=height)return null
 const start=expeditionFoot(walker)
 if(start.x===target.x&&start.y===target.y)return []
 const minX=Math.min(walker.cameraX,start.x,target.x)-6,maxX=Math.max(walker.cameraX+27,start.x,target.x)+6
 const minY=Math.min(walker.cameraY,start.y,target.y)-6,maxY=Math.max(walker.cameraY+23,start.y,target.y)+6
 if(Math.abs(target.x-start.x)>40||Math.abs(target.y-start.y)>36)return null
 function candidate(from,dir){
  let m
  const forced=new Set()
  while(true){
   m=expeditionTerrainStep(from,dir,attributes)
   if(m.forcedDirection===null)return m
   from=m.state;dir=plannerDirections[m.forcedDirection]
   const at=expeditionFoot(from),key=at.x+':'+at.y+':'+dir
   if(forced.has(key)||forced.size>=64)return null
   forced.add(key)
  }
 }
 const key=w=>{const {x,y}=expeditionFoot(w);return x+':'+y+':'+(w.lastHorizontal===3?3:2)+':'+(w.lastVertical===1?1:0)}
 const q=[{w:walker,prev:-1,dir:null,length:0}],seen=new Set([key(walker)])
 for(let n=0;n<q.length&&n<9000;n++){
  if(q[n].length>=48)continue
  for(const dir of plannerDirections){
   const m=candidate(q[n].w,dir)
   if(!m)continue
   const {x,y}=expeditionFoot(m.state)
   if(x===target.x&&y===target.y){
    const result=[dir]
    for(let j=n;q[j].prev!==-1;j=q[j].prev)result.push(q[j].dir)
    return result.reverse()
   }
   if(m.code===7||x<minX||x>maxX||y<minY||y>maxY)continue
   const id=key(m.state)
   if(seen.has(id))continue
   seen.add(id);q.push({w:m.state,prev:n,dir,length:q[n].length+1})
  }
 }
 return null
}

module.exports={beginExpedition,shiftExpeditionCamera,expeditionTerrainStep,expeditionFoot,expeditionTapTile,expeditionTapRoute}

// 47:0163 and 01EE, using the foot row. Call only for event terrain.
module.exports.eastExit=function(x,y){
 return x===5&&y>=36&&y<=40?1:x===1&&y>=60&&y<=64?2:0
}
module.exports.westExit=function(x,y){
 return x===193&&y>=63&&y<=66?1:x===197&&y>=35&&y<=38?2:0
}

function westChest(x,y,heading,dx,dy,opened){
 if(heading!==0&&(dx!==0||dy!==-1))return 0
 const id=y===21&&x>=97&&x<=98?1:y===29&&x>=76&&x<=78?2:y===79&&x>=75&&x<=76?3:y===56&&x>=145&&x<=147?4:0
 return opened.includes(id)?0:id
}
function westGold(id){
 if(![2,3,4].includes(id))throw RangeError('west chest')
 return [800,600,350][id-2]
}
Object.assign(module.exports,{westChest,westGold})

function ruinsGate(x,y){return x===96&&y>=35&&y<=38}
// 75:0778. Status is supplied only by the isolated post-battle verifier.
function ruinsResult(gold,choice,status=0){
 if(!Number.isInteger(gold)||![0,1,2].includes(choice))throw RangeError('ruins choice')
 const offered=gold>=200,combat=offered&&choice===2
 if(combat&&![1,2,3,4].includes(status))throw RangeError('missing dragon result')
 const paid=offered&&choice===0,cleared=combat&&(status===1||status===4)
 const pass=paid||cleared,home=combat&&status===2
 return {offered,combat,gold:gold-(paid?200:0),column:home?95:pass?93:97,cleared,pass,route:home?173:87}
}
Object.assign(module.exports,{ruinsGate,ruinsResult})

// Coordinates refer to the left foot, after the shared movement check.
function regionalExit(area,x,y){
 if(area===3&&((x>=96&&x<=99&&y===8)||(x>=60&&x<=63&&y===2)))return {dy:2,facing:1}
 if(area===4&&x>=64&&x<=67&&y===76)return {dy:-2,facing:0}
 if(area===4&&x>=100&&x<=103&&y===78)return {dy:-1,facing:0}
 return null
}
function northLink(area,x,y){
 if(x===16&&area===5&&y===2)return {area:6,region:'RPGN3',cameraX:3,cameraY:80,column:13,row:21,facing:0}
 if(x===16&&area===6&&y===103)return {area:5,region:'RPGN2',cameraX:3,cameraY:0,column:13,row:0,facing:1}
 const up=area===4&&y===2,down=area===5&&y>=93&&y<=95
 if(!(up||down)||!(x===14||x===32||(x>=128&&x<=(up?131:130))))return null
 const cameraX=x<128?x-12:117
 return {area:up?5:4,region:up?'RPGN2':'RPGN1',cameraX,cameraY:up?72:0,column:x-cameraX,row:up?21:0,facing:up?0:1}
}
Object.assign(module.exports,{regionalExit,northLink})

// Initial northern expedition only. The later 8A55 event is not enabled.
function northApproach(area,x,y){
 if(area!==6||x<16||x>17)return null
 if(y===94)return 'path'
 if(y===69)return 'guardian'
 return null
}
function northRetreat(){
 return {area:5,region:'RPGN2',cameraX:3,cameraY:0,column:13,row:0,facing:1}
}
Object.assign(module.exports,{northApproach,northRetreat})

// Northern event 55: 49:192E -> return AC -> 81:16FB -> 31:28A4 / 29D9.
function northStairs(area,x,y,blessed,seen){
 if(area!==6||y!==33||![17,18].includes(x)||!blessed||seen)return null
 return {area:6,cameraX:3,cameraY:54,column:13,row:12,facing:0}
}
module.exports.northStairs=northStairs

// 48:13E6. Facing north or arriving by a pure northward step.
function southChest(x,y,facing,dx,dy){
 if(facing!==0&&(dx!==0||dy!==-1))return 0
 if(y===47&&x>=8&&x<=10)return 1
 if(y===94&&x>=106&&x<=108)return 2
 if(y===136&&x>=133&&x<=135)return 3
 return 0
}
const southAwards=Object.freeze([null,Object.freeze({gold:300}),Object.freeze({item:26}),Object.freeze({item:42})])
Object.assign(module.exports,{southChest,southAwards})

// 48:10F4 currents, then 31:224B type 7. Finish facing south.
function southCurrent(w){
 if(w.area!==3)return null
 const x=w.cameraX+w.column,y=w.cameraY+w.row+2
 const distance=y===60&&[33,75,107].includes(x)?20:x===9&&y===106?22:0
 return distance?{...w,cameraY:w.cameraY+distance,facing:1}:null
}
module.exports.southCurrent=southCurrent

// South noticeboard dispatch 48:1273; the native reading animation nudges
// the character away from the sign, not to a different world region.
function southSign(w){
 if(w.area!==3)return null
 const x=w.cameraX+w.column,y=w.cameraY+w.row+2,f=w.facing
 let sign
 if(x>=76&&x<=77&&y>=58&&y<=59&&f===3)sign=1
 else if(x>=46&&x<=47&&y===140&&[0,1,3].includes(f))sign=2
 else if(x>=58&&x<=59&&y===16)sign=3
 else if(x>=104&&x<=105&&y===150&&f===0)sign=4
 else return null
 const west=sign<=2
 return {sign,state:{...w,column:w.column-Number(west),row:w.row+Number(!west),facing:west?3:0}}
}
module.exports.southSign=southSign

// 47:1552–167E, left-foot coordinates. Facing north (or an actual
// northward step) reads the sign, then the native presentation backs off.
function westSign(w,dx,dy){
 if(w.area!==2||w.facing!==0&&(dx!==0||dy!==-1))return null
 const x=w.cameraX+w.column,y=w.cameraY+w.row+2
 const signs=[[179,181,34],[136,138,20],[120,122,11],[27,29,48],[61,63,74],[105,107,82]]
 const index=signs.findIndex(([from,to,row])=>y===row&&x>=from&&x<=to)
 return index<0?null:{sign:index+1,state:{...w,row:w.row+1,facing:0}}
}
module.exports.westSign=westSign
// 47:1157–117C and 129F. Native aligns the contact to (118,87) before dispatch.
function westFixed16(x,y,won=false){
 return !won&&x>=117&&x<=119&&(y===86||y===87)?{dx:118-x,dy:87-y}:null
}
module.exports.westFixed16=westFixed16

// 47:11A6 and 134D: the chamber always claims this tile, once per outing.
function westElderGate(x,y){return (x===97||x===98)&&y===28}
const westElderScenes=require('./western-fixed-scenes.json').elder
const westDragonProposalScenes=require('./western-fixed-scenes.json').proposal
function westElderVisit(visits,age,charm,opts=null){
 const first=(visits??0)===0
 if(!first&&age>=15){
  // 73:06BA → 07F7 at low charm, 0FF0/1947 at high charm.
  if(!Number.isInteger(charm))return null
  if(charm>=100){
   if(!opts)return null // Legacy standalone helper and older tapes outside the new opt-in.
   const track=[1,2,3].includes(opts.track)?opts.track:0
   if(opts.gift)return {first:false,affinity:1,gold:track?charm:0,texts:westElderScenes.later[track]}
   const offer=opts.space!==false
   return {first:false,affinity:1,gold:charm,offer,texts:offer?westElderScenes.intro:[...westElderScenes.intro,...westElderScenes.decline]}
  }
  return {first:false,affinity:1,gold:Math.max(2,charm),texts:[0x2f4,0x350,0x718,0x749,0x774,0x785,0x7dc]}
 }
 return {first,affinity:Number(first&&age>=15),texts:first?
  [0x125,0x158,0x167,0x18e,0x1d9,0x1e6,0x219,...(age<15?[0x236]:[0x27b,0x2ac,0x2c9])]:[0x2f4,0x30b]}
}
Object.assign(module.exports,{westElderGate,westElderVisit,westElderScenes,westDragonProposalScenes})
// 47:1201–1273. The resident roll is made once on departure (15:0278).
function westHouseGate(x,y){return x>=19&&x<=21&&y===45}
function westHouseVisit(resident,visits){
 return {text:!resident?0x10f6:visits?0x1132:0x1107,dy:2,facing:1}
}
// 76:0000 consumes all crystals after one body choice, including declining.
const westHouseCrystalChoices=Object.freeze(['grow','shrink','slim','leave'])
function westHouseCrystalChoice(choice,height,weight){
 if(!westHouseCrystalChoices.includes(choice))throw RangeError('West hut choice')
 return {height:choice==='grow'?height+100:choice==='shrink'?Math.max(0,height-100):height,
  weight:choice==='slim'?Math.max(0,weight-100):weight}
}
const westHouseCrystalScenes=require('./western-fixed-scenes.json').hut.scenes
Object.assign(module.exports,{westHouseGate,westHouseVisit,westHouseCrystalChoice,westHouseCrystalChoices,westHouseCrystalScenes})

// First visit without the branch-specific item or previous special-event marker.
function westSpringGate(x,y){return x>=8&&x<=16&&y===4}
module.exports.westSpringGate=westSpringGate
// 47:11DF–11FB, 1368: a different fixed encounter releases 8ACB;
// 8B51 is separate and clears only when starting another expedition.
function westSpringVisit(s){
 if(!s.westFixedRules)return s.westSpringSeen?null:'wet'
 if(s.expedition?.westSpringSeen||s.westLastFixedEvent===0x1c||(!s.westSpringDry&&s.westSpringKeptMonth))return null
 return s.westSpringDry?'dry':'wet'
}
function westSpringAnniversary(now,since){
 if(!since)return false
 const {sub16,i16}=require('./win16-width.cjs')
 return sub16(i16(now.year*12+now.month),i16(since.year*12+since.month))>=12
}
const westSpringSceneLines=require('./western-fixed-scenes.json').annual.lines
// 31:35EA → 2BA3(1), only the chip layer; the source map is untouched.
const dryPatch=[[10,2,[501,502,505,506]],[7,3,[416,417,418,423,425,423,425,480,481,482,483]],
 [7,4,[432,433,434,439,426,426,426,496,497,498,499]]]
function dryWestSpringMap(map){
 if(map.region!=='RPGW')return map
 const tiles=map.tiles.slice()
 for(const [x,y,ids] of dryPatch)tiles.set(ids,y*map.width+x)
 return {...map,tiles}
}
Object.assign(module.exports,{westSpringVisit,westSpringAnniversary,westSpringSceneLines,dryWestSpringMap})

const westSpringRingLines=Object.freeze({
 intro:[0x149,0x178,0x185,0x1b8,0x1c9,0x1e4,0x1ef,0x244,0x253,0x29a,0x2e1,0x2f4,0x345,0x360],
 return:[0x3af,0x3d2,0x3f5,0x414,0x447,0x47b],
 keep:[0x490,0x4cb,0x506,0x521,0x53a,0x583,0x5ad]
})
function westSpringRingLoss(sense){return sense===1?1:Math.trunc(sense/2)}
Object.assign(module.exports,{westSpringRingLines,westSpringRingLoss})
