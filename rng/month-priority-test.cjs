'use strict'
const a=require('node:assert/strict'),J=require('./journey.cjs')
const {next,scale}=require('./core.cjs')
const success=Array.from({length:100},(_,i)=>i).find(i=>scale(next(i),1,4)===4)
const fixture=(overrides={})=>({
 ...J.create('Priority'),
 date:{year:1210,month:6,day:20},queue:[{year:1210,month:6,lo:21,hi:30}],
 months:5,gold:5001,seasonalWardrobe:true,dailyVisitors:true,knightAudiences:7,
 seed:success,...overrides
})
// Directed collision fixtures. These are not imported saves or claims of the
// complete native dispatcher; the source conditions are recorded in the docs.
let s=J.act(fixture(),'free')
a.equal(s.phase,'seasonal')
a.equal(s.merchantVisits,undefined)
a.equal(s.jesterHomeVisits,undefined)
s=J.act(s,'season-continue')
a.deepEqual([s.phase,s.months,s.merchantVisits,s.jesterHomeVisits],['plan',6,undefined,undefined])

s=J.act(fixture({seed:1}),'free')
a.equal(s.phase,'visiting-merchant')
a.equal(s.jesterHomeVisits,undefined)
s=J.act(s,'merchant-leave')
a.deepEqual([s.phase,s.months,s.merchantVisits,s.jesterHomeVisits],['plan',6,1,undefined])

s=J.act(fixture({dragonBounties:true,eastDragonWon:true}),'free')
a.equal(s.phase,'dragon-bounty')
a.equal(s.seed,success)
a.equal(s.merchantVisits,undefined)
a.equal(s.jesterHomeVisits,undefined)
// Stop before claiming: whether any other event can run in this same month
// after acknowledgement is deliberately outside this test.
