'use strict'
// The source words are the current in-memory rival data, not a GNX file read.
const fixed=require('./harvest-fixed-fighters.json')
const fields=Object.freeze(['9CDB','9CDD','9CD5','9CC3','9CC5','9CC7','9CD9','9CCF','9CD1','9CD3','9CD7'])
const sourceFor=id=>Array.from({length:9},(_,i)=>((id===17?0x8ae5:0x8af7)+2*i).toString(16).toUpperCase())
function initializeHarvestOpponent({date,opponentId,rivalWords,ratingAsOf=null}){
 if(!Number.isInteger(date?.year)||date.month!==10||date.day!==1)throw RangeError('harvest martial opening takes place October 1')
 if(!Number.isInteger(opponentId)||opponentId<2||opponentId>18)throw RangeError('unknown festival opponent')
 let values,source
 if(opponentId<=16){values=fixed[opponentId];source={kind:'fixed-entry'}}
 else{
  const cols=sourceFor(opponentId)
  values=cols.map(k=>{
   const x=rivalWords?.[k]
   if(!Number.isInteger(x)||x<0||x>65535)throw RangeError('missing or invalid original rival field '+k)
   return x
  })
  values.splice(6,0,opponentId===17?15:10)
  values.push(9999)
  source={kind:'current-rival-words',fields:cols,ratingAsOf}
 }
 return {date:{...date},opponentId,source,combatWords:Object.fromEntries(fields.map((k,i)=>[k,values[i]]))}
}
module.exports={initializeHarvestOpponent}
