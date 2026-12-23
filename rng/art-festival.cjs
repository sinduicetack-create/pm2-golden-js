'use strict'
const {i16,add16}=require('./win16-width.cjs')
const {creditWallet}=require('./wallet.cjs')
const paintings=Object.freeze(['插有花束的陶壺','有酒瓶和蘋果的靜物畫','帶點蒼白的山脈','自畫像','降臨的天使'])
// Original painting school asks after every fourth completed course block.
function readyPainting(periods,art,prior){
 if(periods<=0||periods%4)return prior
 const grade=[51,65,79,93].filter(n=>art>=n).length
 return !prior||grade>prior.grade?{grade,score:i16(art)}:prior
}
// 23:1164–1296: original order, first occurrence wins ties.
function artContest(s,draw){
 if(!s.artwork)throw Error('沒有可參展的畫作。')
 const scores=[s.artwork.score,...[[36,49],[36,49],[21,74],[41,39],[36,49],[36,49]].map(([n,base])=>base+draw(1,n))]
 if(s.artOpponentAbsent)scores[2]=0
 const pool=scores.slice(), rankings=Array.from({length:3},()=>{
  let idx=0,score=0
  for(let i=0;i<pool.length;i++)if(pool[i]>score){idx=i;score=pool[i]}
  pool[idx]=0
  return {entry:idx+1,score}
 })
 const place=rankings.findIndex(x=>x.entry===1)+1
 return {scores,rankings,place,prize:[0,4000,1200,800][place],evaluation:[0,30,20,10][place],
  item:place===1&&(s.bag?.length??0)<50?35:null}
}
function settleArt(s,r){
 const awarded=r.item===35&&(s.bag?.length??0)<50
 const settled={...s,gold:creditWallet(s.gold,r.prize),socialFestivalBonus:add16(s.socialFestivalBonus??0,r.evaluation),
  bag:awarded?[...s.bag??[],r.item]:s.bag}
 // 23:108D -> 12:0D20 -> 13:047C. The +50 belongs to obtaining the actual prize.
 if(awarded&&s.festivalPrizeRules)settled.artHidden=Math.max(0,add16(s.artHidden??0,50))
 return settled
}
module.exports={paintings,readyPainting,artContest,settleArt}
