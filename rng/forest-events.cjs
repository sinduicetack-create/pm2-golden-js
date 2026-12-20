'use strict'
const {creditWallet}=require('./wallet.cjs')
const {next,scale}=require('./core.cjs')
const trailFindItems=Object.freeze({
 16:Object.freeze({name:'快癒丸',type:0}),17:Object.freeze({name:'雷火彈',type:0}),
 26:Object.freeze({name:'漆黑的鱗片',type:4000}),42:Object.freeze({name:'妖精之蜜',type:4000})
})
// The clock and the 80-count check are independent. Native branch priority matters.
function forestSignal(light,encounter,steps,sense,draw){
 if(light<0)return {code:2,steps}
 if(encounter<0){
  // 31:0D03 writes 99, but 13:0DC5 overwrites DS:7861 during 31:3982.
  const code=draw(1080)
  return {code,steps,timer:true,delay:60+code}
 }
 if(steps<80)return {code:0,steps}
 const threshold=sense<50?0:sense<150?4:sense<250?6:sense<400?10:20
 return {steps:0,code:draw(100)<=threshold?4:0}
}
function forestPickup(n){
 if(!Number.isInteger(n)||n<1||n>100)throw RangeError('pickup')
 return n>=40?0:n>=20?16:n>=10?17:n>=5?42:26
}
// Coordinates use the lower collision point, i.e. the viewport y plus two.
function forestOpponent(x,y,areaFlag,draw){
 const box=(l,t,r,b)=>x>=l&&y>=t&&x<=r&&y<=b
 if(areaFlag<0||x>=115||box(69,11,85,28)||box(99,53,115,69))return 0
 if(box(0,0,40,100))return draw(9)
 if(box(40,16,53,49)||box(40,57,69,80))return [0,1,2,4,5,7,8,9][draw(7)]
 return 1
}
// 46:1BA6. IDs belong to a separate event table, not the opponent table.
function forestPool(x,y,areaFlag){
 const ids=[],open=areaFlag>=0
 const box=(l,t,r,b)=>x>=l&&x<=r&&y>=t&&y<=b
 const far=box(162,85,200,100)
 if(x>=42)ids.push(9)
 if(open&&x>=50)ids.push(8)
 if(open&&(box(48,0,107,35)||box(48,35,79,47)||box(144,6,155,13)||box(156,0,200,61)||box(179,61,186,67)))ids.push(11)
 if(box(52,48,56,58)||box(57,46,73,62)||box(105,9,146,21)||box(97,31,126,45))ids.push(2)
 if(box(99,53,130,68)||far)ids.push(13)
 if(open&&(box(61,41,76,48)||box(163,38,186,56)||far))ids.push(12)
 if(open&&x>=118&&!far)ids.push(10)
 return ids
}
function forestBranch(code,{x,y,areaFlag,phase,blocked,secondaryBlocked},draw){
 if(code===0)return 'none'
 if(code===1)return 'terrain'
 if(code===3)return 'menu'
 if(code===4)return 'pickup'
 if(code===2||phase===3||phase===4)return 'light'
 if(!blocked&&draw(2)===1){
  const enemy=forestOpponent(x,y,areaFlag,draw)
  if(enemy)return 'enemy:'+enemy
 }
 const ids=secondaryBlocked?[]:forestPool(x,y,areaFlag)
 return ids.length?'event:'+ids[draw(ids.length)-1]:'light'
}
function forestDispatch(input,draw){
 const {light,encounter,steps,sense}=input
 const signal=forestSignal(light,encounter,steps,sense,draw)
 const branch=forestBranch(signal.code,input,draw)
 if(branch==='pickup'){
  return {...signal,branch,...forestPickupResult(draw)}
 }
 return {...signal,branch}
}
function forestPickupResult(draw){
 const item=forestPickup(draw(100))
 return {item,gold:item?0:draw(50)}
}
module.exports={trailFindItems,forestSignal,forestPickup,forestPickupResult,forestOpponent,forestPool,forestBranch,forestDispatch}
function forestTerrain(x,y){
 const boxes=[
  [5,36,5,40,'017B'],[1,60,1,64,'020B'],[106,83,108,85,'122C'],
  [119,80,122,80,'12C8'],[164,24,165,26,'134B'],[100,55,102,57,'13DC'],
  [75,25,77,26,'1479'],[53,49,54,49,'14F4'],[112,34,113,34,'1547'],[114,12,115,13,'1571']
 ]
 return boxes.find(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b)?.[4]??'1639'
}
function forestGold(wallet,gold){
 if(!Number.isInteger(wallet)||wallet< -2147483648||wallet>99999||!Number.isInteger(gold)||gold<1||gold>50)throw RangeError('forest gold')
 return creditWallet(wallet,gold)
}
module.exports.forestTerrain=forestTerrain
module.exports.forestGold=forestGold
// 46:0EA3 compares occupancy against capacity before 0FD3 adds a found item.
function forestPickupAward(wallet,bags,item,amount){
 if(!Number.isInteger(bags)||bags<0||bags>50||!Number.isInteger(item)||(item!==0&&!Object.hasOwn(trailFindItems,item))||
   (item&&amount!==0))throw RangeError('pickup award')
 return {gold:item?wallet:forestGold(wallet,amount),item:item&&bags<50?item:0}
}
module.exports.forestPickupAward=forestPickupAward

module.exports.previewDraw=function(seed){
 return max=>scale(seed=next(seed),1,max)
}
function forestChest(x,y,facing,dx,dy,opened){
 if(facing!==0&&(dx!==0||dy!==-1))return 0
 if(y===55&&x>=109&&x<=111&&!opened.includes(1))return 1
 if(y===21&&x>=72&&x<=74&&!opened.includes(2))return 2
 if(y===21&&x>=69&&x<=71&&!opened.includes(3))return 3
 return 0
}
function chestItem(count,limit){
 if(!Number.isInteger(count)||count<0||!Number.isInteger(limit)||limit<0)throw RangeError('inventory')
 return count<limit?104:0
}
module.exports.chestItem=chestItem
function chestAmount(id){
 if(id===1)return 220
 if(id===3)return 250
 throw RangeError('unknown gold chest')
}
module.exports.forestChest=forestChest
module.exports.chestAmount=chestAmount
const passages={
 '122C':[105,72,16,6], '12C8':[98,70,9,12],
 '134B':[97,45,4,9], '13DC':[153,15,11,8],
 '1479':[50,37,13,11], '14F4':[64,9,12,15],
 '1547':[110,3,13,8], '1571':[100,23,12,13]
}
function forestPassage(x,y){
 const target=passages[forestTerrain(x,y)]
 return target?[...target]:null
}
module.exports.forestPassage=forestPassage

// The exit animation itself moves the sprite twice (31:231F and 234C).
function forestLanding(x,y,incoming){
 const dest=forestPassage(x,y)
 if(!dest)return null
 const [cameraX,cameraY,column,row]=dest
 const handler=forestTerrain(x,y)
 const facing={'122C':3,'12C8':2,'134B':3,'13DC':3}[handler]??incoming
 const shift=['1479','1547','1571'].includes(handler)?0:(facing===2?-2:2)
 return {cameraX,cameraY,column:column+shift,row,facing}
}
module.exports.forestLanding=forestLanding

// Only routes reachable from the East Forest branches studied here.
function forestRoute(kind,id){
 if(!Number.isInteger(id))throw RangeError('forest route')
 if(kind==='enemy'&&id>=1&&id<=9)return [0x87+id,50,0x13e,id]
 if(kind==='event'&&id>=1&&id<=25){
  if(id===7)return [0xaa,80,0x618,null]
  return [0x90+id,51,0x207,id]
 }
 if(kind==='story'&&id===29)return [0x1a,71,0xab,null]
 if(kind==='story'&&id===31)return [0x1c,72,0xb34,null]
 throw RangeError('forest route')
}
module.exports.forestRoute=forestRoute

// Offsets only. The player supplies segment 50 and all dialogue strings.
const people=[0x22ba,0x24b8,0x2624,0x2780,0x291c,0x2b2b,0x2d61,0x2f59,0x3115]
const greetings=[0x22c6,0x24c2,0x262a,0x2788,0x2933,0x2b31,0x2d73,0x2f5f,0x312d]
function encounterChoice(id,phase,action,roll){
 if(!Number.isInteger(id)||id<1||id>9||![1,2,3,4].includes(phase)||
    ![0,1,2].includes(action)||![1,2,3].includes(roll))throw RangeError('encounter input')
 const day=phase===1||phase===4
 const reply=action===0?1+roll:id===2?5:4+roll
 return {name:people[id-1],base:greetings[id-1],intro:day?0:1,
  reply:action===2?null:reply,exit:action===2?null:0x56}
}
module.exports.encounterChoice=encounterChoice
