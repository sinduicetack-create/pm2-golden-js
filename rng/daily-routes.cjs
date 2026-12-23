'use strict'
const J=require('./journey.cjs')
const fields=['stamina','strength','intelligence','temperament','moral','faith','sense','sin']
function route(name='Test'){
 let s=J.create(name,false,'O'),actions=[]
 function act(k){s=J.act(s,k);actions.push(k)}
 for(const k of ['work-enable'])act(k)
 for(let i=0;i<320;i++){
  if(s.phase==='announcement'){act('continue');act('skip');continue}
  const h=J.healthStatus(s),dominant=fields.every(x=>(s[x]??0)<s.charm)
  if(s.age>=15&&s.charm>=230&&dominant&&h.bad&&!h.sick)break
  const days=s.queue[0].hi-s.queue[0].lo+1
  let k=s.age>=15&&s.charm>=76?'job44':s.charm<76&&s.gold>days*(J.course('dance',s.log)?.fee??0)+200?'dance':s.stamina<120?'farm':s.gold<15000?'job34':'free'
  if(s.stress>Math.max(90,s.stamina*.5))k='free'
  act(k)
 }
 for(const k of ['health-enable','care-enable','vacation-enable','work-conditions-enable'])act(k)
 return {s,actions}
}

const tail='daily-events-enable father-talk father-allowance back back surveillance job34 daily-continue daily-allow job34 job34 job34 daily-allow job34 dance science daily-continue daily-allow science daily-continue job34 care-steward daily-allow care-steward free free daily-allow vacation-coast vacation-mountain free daily-allow'.split(' ')
function challenge(){
 let s=J.create('Test',false,'O')
 for(const action of route().actions){
  if(s.age>=14)break
  s=J.act(s,action)
 }
 for(const a of ['health-enable','care-enable','vacation-enable','work-conditions-enable','daily-events-enable'])s=J.act(s,a)
 for(let i=0;i<80;i++){
  if(s.phase==='daily-event'&&s.log.at(-1).dailyEvent.id===21)return s
  const k=s.phase==='daily-event'?'daily-continue':s.phase==='announcement'?'continue':
   s.phase!=='plan'?'skip':J.healthStatus(s).sick?'care-sanatorium':
   s.stress>80?'free':s.gold>1000?'magic':'job34'
  s=J.act(s,k)
 }
 throw Error('challenge route changed')
}
function fight(s){
 s=J.act(s,'duel-accept')
 while(s.duel)s=J.act(s,s.duel.panel.mp>=10?'duel-magic':'duel-hit')
 return s
}
function rematch(){
 let s=J.act(fight(challenge()),'daily-continue')
 for(let i=0;i<70;i++){
  if(s.phase==='daily-event'&&s.log.at(-1).dailyEvent.id===21)return s
  const action=s.phase==='daily-event'?'daily-continue':s.phase==='announcement'?'continue':
   s.phase!=='plan'?'skip':J.healthStatus(s).sick?'care-sanatorium':
   s.stress>80?'free':s.gold>1000?'science':'job34'
  s=J.act(s,action)
 }
 throw Error('second challenge route changed')
}
module.exports={route,tail,challenge,rematch,fight}
