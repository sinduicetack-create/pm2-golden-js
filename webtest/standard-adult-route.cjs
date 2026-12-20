const J=require('../rng/journey.cjs')
function adultRoute(){
 let s=J.fresh('Test','O'),count={},history=[]
 const go=k=>{s=J.act(s,k);history.push(k)}
 for(let i=0;i<1500;i++){
  if(s.phase==='ending')return {state:s,count,history}
  if(s.phase==='plan'&&s.monthClosed&&s.age<18){
   go('father-talk');go('back')
   // Distinct routine town browsing adds replay length without edited state.
   if(s.date.month%2===0){go('town');go('back')}
  }
  const k=({plan:s.age===18&&s.monthClosed?'adulthood':'month:'+s.queue.map(()=>'free').join(','),itinerary:'itinerary-next',seasonal:'season-continue',
   announcement:'continue',choice:'skip','visiting-merchant':'merchant-leave','daily-event':'daily-continue','daily-offer':'daily-discourage',
   'daily-intervention':'daily-continue','daily-missing':'daily-wait','dragon-proposal':'dragon-proposal-decline'})[s.phase]
  count[s.phase]=(count[s.phase]??0)+1
  if(!k)throw Error('Unhandled standard phase '+s.phase)
  go(k)
 }
 throw Error('Failed to reach adulthood')
}
module.exports=adultRoute
