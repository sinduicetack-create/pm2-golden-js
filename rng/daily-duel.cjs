'use strict'
const {simulateMartialBattle}=require('./martial-battle.cjs')
const {fighterForNpc}=require('./martial-npc-battle.cjs')
const {next}=require('./core.cjs')
const {add16}=require('./win16-width.cjs')
// 120:2A04 and 116:0A06. Only fixed opponents are eligible for event 21.
function input(s,p,ratings,illness,opponent){
 const o=fighterForNpc(opponent,s.rivals)
 return {hp:Math.max(0,s.stamina-illness),mp:s.intelligence,will:Math.max(...ratings.slice(0,2)),
  pSkill:p.pSkill,pAtk:p.pAtk,pDef:p.pDef,pMSkill:p.pMSkill,pMAtk:p.pMAtk,pMDef:p.pMDef,
  pCritFlag:p.pCritFlag,freePlayerMagic:p.freePlayerMagic,physicalTotal:0,magicTotal:0,
  eHp:o.hp,eMp:o.mp,eWill:o.will,eSkill:o.skill,eAtk:o.attack,eDef:o.defense,
  eMSkill:o.magicSkill,eMAtk:o.magicAttack,eMDef:o.magicDefense,eCrit:o.crit}
}
// 120:0866, 21E2, 2486. Ratings are totals, while Journey stores their adjustments separately.
function ratingChange(ratings,q){
 const dominant=ratings[0]>=ratings[1]?'warrior':'magic'
 if(!q)return {field:dominant,delta:-Math.min(15,Math.max(ratings[0],ratings[1]))}
 if(q.winner!==1)return {field:null,delta:0}
 return {field:q.physicalTotal===q.magicTotal?dominant:q.physicalTotal>q.magicTotal?'warrior':'magic',delta:10}
}
function settle(s,ratings,q){
 const change=ratingChange(ratings,q)
 if(change.field)s[change.field]=add16(s[change.field],change.delta)
 const e=s.log.at(-1).dailyEvent
 e.duel={...change,winner:q?.winner??0,result:q?.result??null,moves:s.duel?.moves??[]}
 delete s.duel
 s.phase='duel-result'
 return s
}
function play(s,p,ratings,illness,move){
 const e=s.log.at(-1).dailyEvent
 if(move==='duel-refuse')return settle(s,ratings,null)
 if(move==='duel-accept')s.duel={moves:[]}
 else{
  if(!['duel-hit','duel-magic'].includes(move)||move==='duel-magic'&&s.duel.panel.mp<10)throw Error('無法使用這個招式')
  s.duel.moves.push(Number(move==='duel-magic'))
 }
 // Replay from the unchanged pre-fight seed to the next player decision.
 let seed=s.seed,i=0
 const pause={}
 try{
  const {output}=simulateMartialBattle(input(s,p,ratings,illness,e.opponent),(turn,panel)=>{
   if(i===s.duel.moves.length){
    s.phase='daily-duel'
    s.duel.panel={turn,...panel}
    throw pause
   }
   return s.duel.moves[i++]
  },()=>((seed=next(seed))>>>16)&32767)
  s.seed=seed
  return settle(s,ratings,output)
 }catch(err){if(err!==pause)throw err;return s}
}
module.exports={input,ratingChange,play}
