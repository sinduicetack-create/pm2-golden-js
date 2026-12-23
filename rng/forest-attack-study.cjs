'use strict'
// Isolated rehearsal only. No Journey mutations or save operations.
// 50:0E3E uses low - 1 + draw(0..high-low+1). For 4,7,9 the
// lowest thresholds are 99,299,139. Only 4 can vary across the 1..100 gate.
function attackGate(id,roll,morality,faith,sin,count,thresholdDraw=0){
 const ranges=[null,[200],[100],[40],[100,150],[50],[55],[300,400],[180],[140,200]]
 const range=ranges[id]
 if(!Number.isInteger(id)||!range||!Number.isInteger(roll)||roll<1||roll>100)throw RangeError('attack gate')
 const [low,high]=range
 if(!Number.isInteger(thresholdDraw)||thresholdDraw<0||thresholdDraw>(high?high-low+1:0))throw RangeError('threshold draw')
 const bound=high?low-1+thresholdDraw:low
 return {branch:roll<=bound?'fight':'flee',morality:Math.max(0,morality-15),faith:Math.max(0,faith-10),
  sin:(sin+20)&65535,count:(count+1)&65535}
}
module.exports={attackGate}
const {creditWallet}=require('./wallet.cjs')
// Inputs are captured draws, never sampled here. The caller must distinguish
// the initial retreat from result 4 (retreat during combat or the turn limit).
const amounts=[[50,100],[150,250],[20,50],[20,100],[500,1500],[50,100],[50,100],[50,100],[50,100]]
function spoils(id,route,gold,bags,amountDraw,itemDraw){
 if(!Number.isInteger(id)||id<1||id>9||!['win','retreat'].includes(route)||
   !Number.isInteger(bags)||bags<0||bags>50)throw RangeError('spoils input')
 const [low,high]=amounts[id-1]
 if(!Number.isInteger(amountDraw)||amountDraw<0||amountDraw>high-low+1)throw RangeError('gold draw')
 const amount=low-1+amountDraw
 const item=id===5?19:id===9?17:0
 if(item&&(!Number.isInteger(itemDraw)||itemDraw<1||itemDraw>100))throw RangeError('item draw')
 return {amount,gold:creditWallet(gold,amount),draws:item?1:0,item:itemDraw<=25&&bags<50?item:0}
}
function hitResult(side,hp,resolve,damage,escape,draw){
 if(!['player','opponent'].includes(side)||![hp,resolve,damage,escape].every(v=>Number.isInteger(v)&&v>=0&&v<=32767))throw RangeError('hit input')
 hp=Math.max(0,hp-damage)
 if(!hp)return {hp,resolve,status:side==='player'?2:1,draws:0}
 resolve=Math.max(0,resolve-damage)
 if(resolve)return {hp,resolve,status:0,draws:0}
 if(draw(30)>10)return {hp,resolve,status:0,draws:1}
 if(side==='opponent')return {hp,resolve,status:4,draws:1}
 return {hp,resolve,status:draw(100)<=escape?3:0,draws:2}
}
module.exports.spoils=spoils
module.exports.hitResult=hitResult
// Segment 50 only: skill, attack, armour, magic skill, magic defence,
// resolve, escape, critical, HP. Ranged values take the low-minus-one path.
const profiles=[
 [[55,65],[50,60],45,0,5,200,50,10,[240,350]],
 [45,30,40,0,15,100,100,0,[240,300]],
 [30,30,10,0,25,40,100,0,[40,120]],
 [40,45,25,0,5,[100,150],100,0,[90,250]],
 [40,40,40,0,5,50,100,0,[75,190]],
 [40,30,15,30,30,55,100,10,[40,150]],
 [[55,65],75,30,0,0,[300,400],100,0,[350,400]],
 [40,[45,60],25,0,10,180,100,0,[180,280]],
 [80,[55,65],35,0,40,[140,200],60,15,[200,250]]
]
function opponent(id,draw){
 if(!Number.isInteger(id)||!profiles[id-1])throw RangeError('opponent')
 const values=profiles[id-1].map(v=>Array.isArray(v)?v[0]-2+draw(v[1]-v[0]+2):v)
 const [skill,attack,defence,magic,ward,resolve,escape,critical,hp]=values
 const [low,high]=amounts[id-1]
 // The original profile writes the reward word before the attack/retreat draw.
 const amount=low-2+draw(high-low+2)
 return {skill,attack,defence,magic,ward,resolve,escape,critical,hp,amount}
}
function strike(attacker,target,spell,draw){
 function vary(stat,pct){
  const span=Math.trunc(stat*2*pct/100)
  return stat+draw(span+1)-1-Math.trunc(span/2)
 }
 const hit=vary(spell?attacker.magic:attacker.skill,30)>vary(spell?target.magic:target.skill,30)
 const critical=draw(100)<=attacker.critical
 if(!hit)return {damage:0,hit:false,critical:false}
 const raw=vary(spell?attacker.power:attacker.attack,20)-(spell?target.ward:target.defence)
 return {damage:(raw<0?1:raw)*(critical?3:1),hit:true,critical}
}
function prepareTrial(id,stats,source,draw){
 const foe=opponent(id,draw)
 const thresholdDraw=Array.isArray(profiles[id-1][5])?foe.resolve-profiles[id-1][5][0]+1:0
 const cost=attackGate(id,draw(100),source.moral,source.faith,source.sin??0,source.attackCount??0,thresholdDraw)
 const hero={hp:stats.hp,maxHp:stats.maxHp??stats.hp,mp:stats.mp,resolve:stats.will,skill:stats.pSkill,attack:stats.pAtk,
  defence:stats.pDef,magic:stats.pMSkill,power:stats.pMAtk,ward:stats.pMDef,critical:stats.critical??3}
 const trial={id,hero,foe,cost,turn:0,status:cost.branch==='fight'?0:4,gold:source.gold,bags:source.bag?.length??0,log:[]}
 return trial
}
function startTrial(id,stats,source,draw){return settle(prepareTrial(id,stats,source,draw),draw)}
function settle(t,draw){
 if(t.status===1||t.status===4){
  const [lo]=amounts[t.id-1]
  t.reward=spoils(t.id,t.status===1?'win':'retreat',t.gold,t.bags,t.foe.amount-lo+1,[5,9].includes(t.id)?draw(100):null)
 }
 return t
}
function runTrialRound(state,action,draw){
 if(state.status||!['attack','spell','pill','bomb'].includes(action))throw Error('Invalid turn')
 const t=structuredClone(state)
 const spell=action==='spell'
 if(spell&&t.hero.mp<10)throw Error('MP')
 // The original checks MP >= 10 even when expenditure is waived.
 if(spell&&!t.hero.freeMagic)t.hero.mp-=10
 t.log=[]
 function hit(side,target,damage){
  const {hp,resolve,status}=hitResult(side,target.hp,target.resolve,damage,t.foe.escape,draw)
  Object.assign(target,{hp,resolve})
  if(status)t.status=status
 }
 if(action==='pill'){
  const gained=Math.min(t.hero.maxHp-t.hero.hp,19+draw(41))
  t.hero.hp+=gained
  t.log.push({item:16,gained})
 }else if(action==='bomb'){
  const damage=draw(80)
  t.foe.hp=Math.max(0,t.foe.hp-damage)
  t.log.push({item:17,damage})
  // 50:1F4F subtracts the bomb roll directly, then 1FA2 calls the ordinary
  // post-hit routine, still reading the previous successful strike's scratch word.
  hit('opponent',t.foe,t.lastDamage??0)
 }else{
  const result=strike(t.hero,t.foe,spell,draw)
  t.log.push({side:'opponent',...result})
  if(result.hit){t.lastDamage=result.damage;hit('opponent',t.foe,result.damage)}
 }
 if(t.status)return t
 const choice=draw(100)
 // Unlike ordinary forest encounters and the guardian, the ruins dragon
 // starts with MP and chooses magic from its current MP/(HP+MP) ratio.
 const enemySpell=!!(t.dragon||t.secondary)&&t.foe.mp>=10&&choice<=Math.trunc(100*t.foe.mp/(t.foe.hp+t.foe.mp))
 if(enemySpell)t.foe.mp-=10
 const result=strike(t.foe,t.hero,enemySpell,draw)
 t.log.push({side:'player',...result})
 if(result.hit)hit('player',t.hero,result.damage)
 if(!t.status){
  t.turn++
  if(t.guardian){if(t.turn>=60)t.status=3}
  else if(t.turn>=20)t.status=4
 }
 return t
}
// 51:3FED profile 7 is separate from ordinary opponent 7 in segment 50.
function guardianTrial(v,gear,magic,power){
 return {guardian:true,turn:0,status:0,log:[],
  hero:{hp:v.hp,maxHp:v.maxHp,mp:v.mp,resolve:v.resolve,skill:gear.pSkill,attack:gear.pAtk,defence:gear.pDef,magic,power,critical:gear.critical},
  foe:{hp:780,skill:120,attack:120,defence:80,magic:0,ward:65,resolve:999,escape:100,critical:10}}
}
module.exports.guardianTrial=guardianTrial
function dragonTrial(v,gear,magic,power){
 const t=guardianTrial(v,gear,magic,power)
 return {...t,guardian:false,dragon:true,hero:{...t.hero,ward:gear.pMDef},
  foe:{hp:245,mp:69,skill:64,attack:68,defence:45,magic:38,power:27,ward:45,resolve:200,escape:0,critical:5}}
}
function dragonReward(status,butler,bags,gold,draw){
 if(status!==1)return {gold,item:0,butler:status===2?Math.min(100,butler+2):butler}
 const obtained=draw(100)<=100
 return {gold:creditWallet(gold,200),item:obtained&&bags<50?16:0,butler}
}
Object.assign(module.exports,{dragonTrial,dragonReward})
function trialTurn(state,action,draw){return settle(runTrialRound(state,action,draw),draw)}
Object.assign(module.exports,{opponent,strike,startTrial,trialTurn,runTrialRound,prepareTrial})


// Result 2 passes out and uses the regional return script; result 3 retreats
// without spoils. All other terminal results resume exploration.
function aftermath(area,id,status,butler,bags,amount,gold,draw){
 if(![0,1,2,3].includes(area)||![1,2,3,4].includes(status)||
    !Number.isInteger(id)||id<1||id>9||!Number.isInteger(bags)||bags<0||bags>50||
    !Number.isInteger(butler)||butler<0||butler>100||
    !Number.isInteger(amount)||amount<=0)throw RangeError('aftermath')
 const hasSpoils=status===1||status===4
 const item=id===5?19:id===9?17:0
 const itemHit=hasSpoils&&item&&draw(100)<=25
 return {eventCode:status===2?0xad:0x56+area,butler:status===2?Math.min(100,butler+2):butler,
  gold:hasSpoils?creditWallet(gold,amount):gold,item:itemHit&&bags<50?item:0}
}
module.exports.aftermath=aftermath


const {i16,add16}=require('./win16-width.cjs')
// Temporary expedition meters set at departure (15:0409), never career stats.
function expeditionVitals(stamina,bodyBurden,intelligence,warrior,magic){
 const maxHp=Math.max(0,i16(stamina-bodyBurden)),maxMp=i16(intelligence)
 const resolve=Math.max(i16(warrior),i16(magic))
 return {maxHp,maxMp,hp:maxHp,mp:maxMp,resolve}
}
// The original medicine-use routine (14:0CB1), not a dawn/fatigue bonus.
function expeditionMedicine(vitals,draw){
 const gained=Math.min(i16(vitals.maxHp-vitals.hp),draw(50))
 return {hp:add16(vitals.hp,gained),gained}
}
Object.assign(module.exports,{expeditionVitals,expeditionMedicine})
