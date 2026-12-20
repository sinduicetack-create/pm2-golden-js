const J=require('../rng/journey.cjs');
const {marriageCandidates}=require('../rng/butler-ending.cjs');
function candidate4Route(name='Test',{day=4,x=77,y=61,returnDay=12}={}) {
const actions=[]; let s=J.create(name,false,'O');const act=a=>{s=J.act(s,a);actions.push(a)};
for(const a of ['work-enable','festival-art-enable','festival-prizes-enable','health-enable','care-enable','vacation-enable','marriage-routes-enable'])act(a)
act('expedition-west');act('west-banquet:'+day+':'+x+':'+y+':4');act('expedition-return:'+returnDay);
function need(k,d){return (J.course(k,s.log)?.fee??0)*d+30}
const win=()=>marriageCandidates(s).primary===4
for(let ii=0;ii<340;ii++){if(win()&&s.age===18&&s.monthClosed)break
 if(s.phase==='announcement'){ act('continue');if(s.artwork){act('festival-art');act('festival-show-art');act('festival-return-plan')}else act('skip');continue}
 if(s.age>=18&&s.monthClosed)break
 const p=s.queue[0],d=p.hi-p.lo+1, yr=p.year, m=(yr-1210)*12+p.month
 let a='farm'
 if(m>14&&m<=32&&(s.artwork?.score??0)<98&&s.gold>=need('painting',d)+2000){a='painting'}
 if(m>=29&&m<61&&(s.gold>=3200||m>=53)){
  a=s.charm<75?'dance':s.temperament<235?'etiquette':'job34'
 }
 if(m>=61){
  if(s.charm<74)a='dance'
  else if(s.charm<311)a=s.age>=15?'job44':'job34'
  else if(s.temperament<204)a='etiquette'
  else a='job34'
 }
 if(s.gold<need(a,d)&&['etiquette','science','dance'].includes(a))a='farm'
 if(s.stress>Math.min(210,Math.trunc(s.stamina*0.45))&&m>=61){a=s.gold>=230?'vacation-coast':'free'}
 else if(s.stress>Math.min(110,Math.max(35,Math.trunc(s.stamina/2)))&&m<61){a='free'}
 act(a)
}
if(!win()||s.age!==18||!s.monthClosed||s.phase!=='plan')throw Error('Natural candidate 4 route no longer qualifies');
act('adulthood');return {actions,state:s};
}
module.exports={candidate4Route};
if(require.main===module){const {actions,state}=candidate4Route();console.log(actions.length,state.date,state.intelligence,state.temperament,state.charm,state.moral,state.faith,state.sin,state.familyRelation,state.gold,J.marriageOutcome(state),state.lastDemonBoon)}
