'use strict'
const assert=require('node:assert/strict'),J=require('./journey.cjs'),{tavernDay}=require('./tavern-day.cjs')
for(const [stamina,charm,roll,ok] of [[60,50,[1,2,0,0],1],[59,50,[2,2,0,0],0],[60,49,[2,2,0,0],0],[70,60,[1,1,11,0],0]]){
 const s={stamina,charm,intelligence:1,conversationHidden:11,cookingHidden:19,stress:8,work:3,wins:1,wage:12,rate:12}
 const seq=roll.slice()
 tavernDay(s,(a,b)=>{const v=seq.shift();assert(v>=a&&v<=b);return v})
 assert.equal(seq.length,0)
 assert.deepEqual([s.ok,s.conversationHidden,s.cookingHidden,s.intelligence,s.stress,s.work,s.wins,s.wage],[ok,10+roll[1],18+roll[0],0,13,4,1+ok,12+12*ok])
}
let s=J.create('Test')
const a=x=>{s=J.act(s,x)}
function ready(){if(s.phase==='announcement'){a('continue');a('skip')}}
const month=(job)=>{ready();a('month:'+s.queue.map((_,i)=>i===0?job:'free').join(','))}
for(let n=0;n<90&&!(s.age>=14&&s.conversationHidden>=40);n++)month(s.age>=14&&J.tavernAvailable(s)?'job43':'farm')
assert(s.age>=14&&s.conversationHidden>=40)
for(let v=1;v<=3;v++){
 ready()
 for(let i=0;i<7;i++){a('castle');a('castle-knight');assert.equal(s.castleVisit.result,'talked');a('back')}
 month('free');assert.equal(s.phase,'jester-home');assert.equal(s.jesterHomeVisits,v);a('jester-continue')
}
assert.deepEqual(s.bag,[38])
assert.equal(s.knightAudiences,21)
assert.equal(J.save(s),J.save(J.load(J.save(s))))
console.log('Unmodified startup plays to the three jester visits with no cheats or injected states')
