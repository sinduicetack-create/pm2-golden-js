const J=require('../rng/journey.cjs'),C=require('../rng/career-ending.cjs'), G=require('../rng/guardian-trained-route.cjs')
function dominantRoute(kind,name=kind==='martial'?'QA':'Test'){
 let s=J.create(name,false,'O'),actions=[]
 const act=k=>{s=J.act(s,k);actions.push(k)}
 if(kind==='martial'){
  s=J.create(name,false,'A')
  for(const a of G(false).actions)act(a)
 } else act('work-enable')
 for(let i=0;(s.age<18||!s.monthClosed)&&i<360;i++){
  if(s.phase==='announcement'){act('continue');act('skip')}
  const r=C.careerInput(s).ratings,p=s.queue[0],days=p.hi-p.lo+1
  const training={martialLow:'combat',magic:'magic',magicLow:'magic',social:'etiquette',socialLow:'etiquette',household:'housework'}[kind],target={martialLow:235,magic:438,magicLow:235,social:248,socialLow:145,household:270}[kind]
  const skillRating=r[{martialLow:0,magic:1,magicLow:1,social:2,socialLow:2,household:3}[kind]]
  const a=kind==='martial'?(s.gold<50?'farm':'free'):
          s.stress>Math.max(45,s.stamina*.28)?'free':
          s.stamina<175||s.gold<days*(J.course(training,s.log)?.fee??0)+30?'farm':
          skillRating<target?training:'free'
  act(a)
 }
 const input=C.careerInput(s)
 if(s.age!==18||!s.monthClosed||s.phase!=='plan')throw Error('Expected normal adulthood')
 const before=s;act('adulthood')
 return {actions,input,before,state:s}
}
module.exports=dominantRoute
if(require.main===module){
const result=Object.fromEntries(['martial','martialLow','magic','magicLow','social','socialLow','household'].map(kind=>{
 const {actions,before:s,input,state}=dominantRoute(kind)
 return [kind,{input,ending:state.ending,actions:actions.length,stamina:s.stamina,strength:s.strength,intelligence:s.intelligence,temperament:s.temperament,charm:s.charm,moral:s.moral,faith:s.faith,sense:s.sense,sin:s.sin??0}]
}))
console.log(JSON.stringify(result))
}
