'use strict'
const {next}=require('./core.cjs')
const {initializeHarvestOpponent}=require('./harvest-initialize.cjs')
const i16=n=>(n<<16)>>16
const u16=n=>n&65535
function fighterForNpc(id,rivalWords){
 const w=initializeHarvestOpponent({date:{year:1211,month:10,day:1},opponentId:id,rivalWords}).combatWords
 return {id,hp:w['9CDB'],mp:w['9CDD'],will:w['9CD5'],skill:w['9CC3'],attack:w['9CC5'],defense:w['9CC7'],
  magicSkill:w['9CCF'],magicAttack:w['9CD1'],magicDefense:w['9CD3'],crit:w['9CD9'],escapeChance:id===10?999:w['9CD7']}
}
function simulateNpcBout({left,right,seed,leftCritScratch,maxRounds=65536,trace=false}){
 if(!Number.isInteger(leftCritScratch))throw new TypeError('carry original DS:9CA1 into every NPC bout')
 const fighters=[{...left},{...right}], actions=[], seeds=[]
 let state=seed>>>0,count=0,result=0,rounds=0
 const rand=(lo,hi)=>{
  state=next(state);count++
  if(trace)seeds.push(state)
  const raw=(state>>>16)&32767
  return i16(lo+Math.trunc(raw*i16(hi-lo+1)/32768))
 }
 const jitter=(value,percent)=>{
  const x=i16(value)
  const spread=Math.trunc(i16(x*2*percent)/100)
  return Math.max(0,i16(rand(0,spread)-Math.trunc(spread/2)+x))
 }
 const chooseMagic=f=>{
  const denom=i16(f.hp+f.mp)
  const chance=denom===0?100:i16(Math.trunc(100*i16(f.mp)/denom))
  return chance>=rand(1,100)&&i16(f.mp)>=10
 }
 for(;rounds<maxRounds && !result;rounds++){
  for(let side=0;side<2 && !result;side++){
   const a=fighters[side],b=fighters[side^1]
   const magic=chooseMagic(a)
   if(magic)a.mp=Math.max(0,i16(a.mp-10))
   const atk=jitter(magic?a.magicSkill:a.skill,30)
   const def=jitter(magic?b.magicSkill:b.skill,30)
   const hit=atk>def
   let damage=1,crit=false
   if(hit){
    damage=i16(jitter(magic?a.magicAttack:a.attack,20)-i16(magic?b.magicDefense:b.defense))
    if(damage<0)damage=1
    crit=i16(side===0?leftCritScratch:a.crit)>=rand(1,100)
    if(crit)damage=i16(damage*3)
   }
   damage=Math.max(2,damage)
   b.hp=i16(b.hp-damage)
   if(b.hp<=0){b.hp=0;result=side===0?1:2}
   else{
    b.will=i16(b.will-damage)
    if(b.will<=0){
     b.will=0
     if(rand(1,30)<=10){
      if(side===0)result=4
      else if(i16(a.escapeChance)>=rand(1,100))result=3
     }
    }
   }
   if(trace)actions.push({side:side+1,magic,atk,def,hit,crit,damage,hp:b.hp,will:b.will,result,count})
  }
 }
 if(!result)throw new Error('NPC numeric simulation exceeded lab round limit')
 const winnerSide=(result===1||result===4)?1:2
 return {result,winnerSide,winnerId:fighters[winnerSide-1].id,seed:state,drawCount:count,rounds,
  final:fighters.map(({hp,mp,will})=>[hp,mp,will]),...(trace?{seeds,actions}:{})}
}
module.exports={fighterForNpc,simulateNpcBout}
