'use strict'
const {next,scale}=require('./core.cjs')
const sword=Object.freeze({name:'恩賜之劍',attack:12,temperament:50})
const i16=n=>(n<<16)>>16
const openBracket=(seed,selector=0)=>{
 let state=seed>>>0
 const slots=Array.from({length:16},(_,i)=>i+1)
 for(let i=0;i<40;i++){
  const a=scale(state=next(state),1,16)-1
  const b=scale(state=next(state),1,16)-1
  ;[slots[a],slots[b]]=[slots[b],slots[a]]
 }
 if(selector===1||selector===2)slots[slots.indexOf(1)^1]=16+selector
 return {slots,state,draws:80}
}
const opponentEvent=id=>{
 if(!Number.isInteger(id)||id<2||id>18)throw new RangeError('unknown martial opponent')
 return 0x5c+id
}
const stagePairs=entrants=>{
 if(!Array.isArray(entrants)||![2,4,8,16].includes(entrants.length)||new Set(entrants).size!==entrants.length)throw new RangeError('invalid martial stage entrants')
 return Array.from({length:entrants.length/2},(_,i)=>entrants.slice(2*i,2*i+2))
}
const recordStage=(entrants,winners)=>{
 const pairs=stagePairs(entrants)
 if(!Array.isArray(winners)||winners.length!==pairs.length||pairs.some((pair,i)=>!pair.includes(winners[i])))throw new RangeError('invalid martial stage winners')
 return {nextEntrants:[...winners],placement:pairs.length===1?{champion:winners[0],runnerUp:pairs[0].find(id=>id!==winners[0])}:null}
}
const {creditWallet:addGold}=require('./wallet.cjs')
const {consolationButlerRelationship}=require('./butler-ending.cjs')
function matchPurse({gold,won,playerWarrior,playerMagic,opponentWarrior,opponentMagic}){
 const bonus=won ? Math.min(300,Math.max(0,...[playerWarrior,playerMagic,opponentWarrior,opponentMagic].map(i16))) : 0
 return {bonus,gold:won?addGold(gold,bonus):gold,victoriesAdded:won?1:0}
}
function ceremony({gold,champion,runnerUp,physicalDamage,magicDamage,warrior,magic,wins=0,bagSpace=false,noWinsField=0}){
 const place=champion===1 ? 1 : runnerUp===1 ? 2 : null
 const bonus=place===1?3000:place===2?1000:0
 const value=place===1?20:place===2?10:0
 const physical=i16(physicalDamage)>i16(magicDamage) || (i16(physicalDamage)===i16(magicDamage)&&i16(warrior)>=i16(magic))
 return {place,bonus,gold:place===null?gold:addGold(gold,bonus),warrior:(warrior+(physical?value:0))&65535,
  magic:(magic+(!physical?value:0))&65535,item:place===1&&bagSpace?sword:null,
  noWinsField:place===null?consolationButlerRelationship(wins,noWinsField):noWinsField}
}
module.exports={openBracket,opponentEvent,stagePairs,recordStage,matchPurse,ceremony}
