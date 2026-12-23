'use strict'
// Trace-equivalent presentation from original segment 26, not scoring.
const still=(x,n)=>Array(n).fill(x)
const span=(start,end,step=-1)=>Array.from({length:Math.floor((end-start)/step)+1},(_,i)=>start+step*i)
const ranges={
  6:[...still(38,9),...span(36,10,-2),...span(10,22,2),...still(22,8)],
  7:[...still(38,7),...span(36,10,-2),...span(10,22,2),...still(22,6)],
  9:[...still(38,8),...span(37,26),...still(26,3),...span(25,15),...still(15,3),...span(14,4),...still(4,10)],
  10:[...still(38,8),37,35,34,33,32,...still(31,4),29,28,27,26,...still(25,4),23,22,21,20,...still(19,4),17,16,15,14,...still(13,4),11,10,9,8,...still(7,11)]
}
const poses={
  6:'44455544232323232323232010101044455544',
  7:'6666660120120120120123453453666666',
  9:'6667776601010101012345010101010123450101010101234566677766',
  10:'44455544101012321010123210101232101012321010123244455544'
}
const regular=[...still(38,8),...span(37,6),...still(6,8)]
function danceMotion(entry){
 if(!Number.isInteger(entry)||entry<1||entry>11)throw new RangeError('unknown dance entrant')
 const ticks=(entry===6||entry===7)?8:5, coords=ranges[entry]??regular
 const bow=entry===3?'44444444':'44455544'
 const sequence=poses[entry]??(bow+'1230'.repeat(8)+bow)
 if(coords.length!==sequence.length)throw Error('dance frame count mismatch')
 const result=coords.map((x,i)=>({column:x,y:89,pose:Number(sequence[i]),ticks}))
 return entry===1?[{...result[0],ticks:0},...result]:result
}
module.exports={danceMotion}
