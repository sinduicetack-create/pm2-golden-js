'use strict'
function word(v){
 if(!Number.isInteger(v)||v<-32768||v>65535)throw RangeError('invalid 16-bit word')
 return v&65535
}
const signed=v=>(word(v)<<16)>>16
// Proven battle-status-to-result arithmetic only. The status comes from combat, not from this helper.
function resolveMartialResult({status,playerHP,opponentHP,previousResult}){
 switch(word(status)){
  case 0:return signed(playerHP)>=signed(opponentHP)?1:2
  case 1:case 4:return 1
  case 2:case 3:return 2
  default:return word(previousResult)
 }
}
function recordMartialWin(winsWord,result,battleType){
 const w=word(winsWord)
 return word(battleType)===1&&word(result)===1?(w+1)&65535:w
}
function resetMartialWinsAtAcceptedFestival(winsWord,category){
 const w=word(winsWord)
 return word(category)===0?0:w
}
function hasMartialWinAtConsolation(winsWord){return signed(winsWord)>0}
module.exports={resolveMartialResult,recordMartialWin,resetMartialWinsAtAcceptedFestival,hasMartialWinAtConsolation}
