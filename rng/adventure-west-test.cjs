'use strict'
const assert=require('node:assert/strict')
const {create,act,save,load}=require('./journey.cjs')
const {westExit,beginExpedition,westSign}=require('./adventure-motion.cjs')
assert.equal(act(create('QA'),'expedition-west').expedition.region,'west')
const s=act(create('QA',true),'expedition-west')
assert.equal(s.expedition.region,'west')
assert.deepEqual(load(save(s)),s)
for(const action of ['east-chest:1','east-item:2','east-chest:3','expedition-east','expedition-return:13'])assert.throws(()=>act(s,action))
for(const day of [3,4,12]){
 const back=load(save(act(s,'expedition-return:'+day)))
 assert.equal(back.log.at(-1).region,'west')
 assert.equal(back.log.at(-1).homeDays,12-day)
 assert.equal(back.queue[0].lo,13)
 assert.equal(back.gold,470)
}
const w=beginExpedition('RPGW')
assert.deepEqual([w.cameraX+w.column,w.cameraY+w.row,w.facing],[193,34,2])
for(const [x,y,id] of [[193,63,1],[197,35,2]]){
 for(let n=-1;n<=4;n++){
  assert.equal(westExit(x,y+n),n>=0&&n<=3?id:0)
  assert.equal(westExit(x-1,y+n),0)
 }
}
let trip=s
for(const id of [4,2,3]){
 const key='west-chest:'+id
 trip=act(trip,key)
 assert.throws(()=>act(trip,key))
 assert.throws(()=>act(act(create('QA',true),'expedition-east'),key))
}
const settled=load(save(act(trip,'expedition-return:4')))
assert.equal(settled.gold,2220)
assert.equal(settled.log.at(-1).delta,1750)
assert.throws(()=>act(act(settled,'expedition-west'),'west-chest:2'))
const capped=act({...s,gold:99995},'west-chest:2')
assert.equal(capped.gold,99999)
assert.equal(capped.expedition.loot,4)
const tooth='west-item:1'
const paid=act(s,'west-pay')
assert.equal(paid.gold,270)
assert.throws(()=>act(s,'west-item:1'))
assert.throws(()=>act(paid,'west-pay'))
assert.throws(()=>act({...s,gold:199},'west-pay'))
assert.equal(act({...s,gold:200},'west-pay').gold,0)
assert.equal(act(s,'west-leave').gold,s.gold)
assert.equal(act(paid,'west-out').expedition.insideRuins,undefined)
const full={...paid,bag:Array(50).fill(1)}
assert.throws(()=>act(full,tooth),/行囊已滿/)
assert.equal(full.westChests,undefined)
const last=act({...paid,bag:full.bag.slice(1)},tooth)
assert.equal(last.bag.length,50)
assert.equal(last.bag.at(-1),28)
assert.throws(()=>act(last,tooth))
assert.throws(()=>act(act(create('QA',true),'expedition-east'),tooth))
const found=load(save(act(act(paid,tooth),'expedition-return:4')))
assert.deepEqual(found.bag,[28])
assert.throws(()=>act(act(found,'expedition-west'),tooth))


// The same legal trained lab career can beat the ruins dragon, without paying.
{
 const J=require('./journey.cjs')
 const train=require('./guardian-trained-route.cjs')
 for(const [origin,expect] of [[J.create('QA',true),2],[train().state,1]]){
  let s=J.act(origin,'expedition-west')
  const lo=s.date.day,gold=s.gold
  assert.throws(()=>J.act({...s,gold:199},'west-fight:'+lo))
  s=J.act(s,'west-fight:'+lo)
  assert.equal(s.gold,gold)
  assert.throws(()=>J.act(s,'forest-pill'))
  for(let n=0;n<20&&s.phase==='expedition-combat';n++)s=J.act(s,'forest-hit')
  assert.equal(s.expedition.lastBattle.status,expect)
  s=J.act(s,'forest-battle-continue')
  if(expect===1){
   assert.equal(s.westDragonCleared,true)
   assert.deepEqual(s.bag,[16])
   s=J.act(J.act(s,'west-item:1'),'expedition-return:'+lo)
   assert.equal(s.gold,gold+200)
   const revisit=J.act(s,'expedition-west')
   assert.throws(()=>J.act(revisit,'west-fight:'+revisit.date.day))
  }else{
   assert.equal(s.gold,gold)
   assert.equal(s.butler,2)
  }
  assert.deepEqual(J.load(J.save(s)),s)
 }
}

for(const [index,x,y] of [[1,179,34],[2,136,20],[3,120,11],[4,27,48],[5,61,74],[6,105,82]]){
 const w={...beginExpedition('RPGW'),cameraX:x-4,column:4,cameraY:y-10,row:8,facing:0}
 assert.deepEqual(westSign(w,0,-1),{sign:index,state:{...w,row:9}})
 assert.equal(westSign({...w,area:3},0,-1),null)
 assert.equal(westSign({...w,facing:2},-1,0),null)
 assert.equal(westSign({...w,column:3},0,-1),null)
}

const {westElderGate,westElderVisit}=require('./adventure-motion.cjs')
for(const x of [96,97,98,99])for(const y of [27,28,29])
 assert.equal(westElderGate(x,y),[97,98].includes(x)&&y===28)
assert.deepEqual(westElderVisit(0,14),{first:true,affinity:0,texts:[0x125,0x158,0x167,0x18e,0x1d9,0x1e6,0x219,0x236]})
assert.deepEqual(westElderVisit(0,15),{first:true,affinity:1,texts:[0x125,0x158,0x167,0x18e,0x1d9,0x1e6,0x219,0x27b,0x2ac,0x2c9]})
assert.deepEqual(westElderVisit(1,14),{first:false,affinity:0,texts:[0x2f4,0x30b]})
assert.equal(westElderVisit(1,15),null)

for(const charm of [0,1,2,3,50,99])assert.deepEqual(westElderVisit(1,15,charm),
 {first:false,affinity:1,gold:Math.max(2,charm),texts:[0x2f4,0x350,0x718,0x749,0x774,0x785,0x7dc]})
assert.equal(westElderVisit(1,15,100),null)

const {westFixed16}=require('./adventure-motion.cjs')
for(let x=116;x<=120;x++)for(let y=85;y<=88;y++)for(const won of [false,true]){
 const expected=!won&&x>=117&&x<=119&&y>=86&&y<=87?{dx:118-x,dy:87-y}:null
 assert.deepEqual(westFixed16(x,y,won),expected)
}

// Fresh, opt-in trips consume the exact single resident draw. Older journeys
// (and all other regions) are not changed by the new rule.
const {westHouseGate,westHouseVisit}=require('./adventure-motion.cjs')
const J=require('./journey.cjs')
for(let x=18;x<=22;x++)for(let y=44;y<=46;y++)assert.equal(westHouseGate(x,y),x>=19&&x<=21&&y===45)
for(const [steps,present] of [[0,false],[6,true]]){
 let s=J.act(J.create('QA'),'west-house-enable')
 for(let i=0;i<steps;i++)s=['town','restaurant','back','back'].reduce(J.act,s)
 let trip=J.act(s,'expedition-west')
 assert.equal(trip.expedition.westHouseResident,present)
 assert.equal(trip.seed,s.seed)
 const roll=trip.expedition.battleSeed
 for(let i=0;i<2;i++){
  assert.deepEqual(westHouseVisit(present,trip.expedition.westHouseVisits),{text:present?(i?0x1132:0x1107):0x10f6,dy:2,facing:1})
  const past=trip;trip=J.act(trip,'west-house')
  assert.deepEqual([trip.gold,trip.date,trip.expedition.battleSeed],[past.gold,past.date,roll])
 }
 assert.equal(trip.expedition.westHouseVisits??0,present?2:0)
 trip=J.act(trip,'expedition-return:'+trip.date.day)
 assert.deepEqual(J.load(J.save(trip)),trip)
}
assert.equal(J.act(J.create('QA'),'expedition-west').expedition.westHouseResident,undefined)

const {westSpringGate}=require('./adventure-motion.cjs')
for(let x=7;x<=17;x++)for(let y=3;y<=5;y++)assert.equal(westSpringGate(x,y),8<=x&&x<=16&&y===4)
{
 const home=J.create('QA'),depart=s=>J.act(s,'expedition-west')
 const base=depart(J.act(home,'west-spring-enable'))
 const action='west-spring:'+base.date.day
 assert.throws(()=>J.act(depart(home),action))
 assert.throws(()=>J.act({...base,bag:[22]},action))
 assert.throws(()=>J.act(base,'west-spring:99'))
 let s=J.act(base,action)
 assert.deepEqual([s.sense,s.gold,s.seed,s.expedition.battleSeed],[base.sense+2,base.gold,base.seed,base.expedition.battleSeed])
 assert.throws(()=>J.act(s,action))
 s=J.act(s,'expedition-return:'+s.date.day)
 assert.deepEqual(J.load(J.save(s)),s)
}

const {westSpringRingLoss}=require('./adventure-motion.cjs')
for(const [sense,loss] of [[0,0],[1,1],[2,1],[13,6],[999,499]])assert.equal(westSpringRingLoss(sense),loss)
{
 const home=J.act(J.create('QA'),'west-spring-enable'),plain=J.act(home,'expedition-west')
 const trip={...plain,bag:[22,16,22]}
 const play=choice=>J.act(trip,'west-spring-ring:'+choice+':'+trip.date.day)
 assert.throws(()=>J.act(plain,'west-spring-ring:return:'+plain.date.day))
 assert.throws(()=>play('other'))
 for(const choice of ['return','keep']){
  const got=play(choice)
  assert.deepEqual([got.gold,got.seed,got.expedition.battleSeed],[trip.gold,trip.seed,trip.expedition.battleSeed])
  assert.deepEqual(got.bag,choice==='return'?[16,22]:[22,16,22])
  assert.equal(got.sense,trip.sense-(choice==='keep'?westSpringRingLoss(trip.sense):0))
  assert.equal(got.temperament,trip.temperament+(choice==='return'?50:0))
  assert.equal(got.westSpringRingDecision.choice,choice)
  assert.throws(()=>J.act(got,'west-spring-ring:'+choice+':'+got.date.day))
 }
}

// Original West fixed package: real replay tapes for the learned inventory,
// and each distinct choice from the same permitted test point.
{
 const R=require('./west-fixed-route.cjs'),M=require('./adventure-motion.cjs')
 const crystal=R.crystalRoute()
 for(const [choice,hd,wd] of [['grow',100,0],['shrink',-100,0],['slim',0,-100],['leave',0,0]]){
  const before=J.act(crystal,'expedition-west'),body=J.appearance(before)
  const after=J.act(before,'west-house-crystal:'+choice)
  const shown=J.appearance(after)
  assert.deepEqual([shown.height-body.height,shown.weight-body.weight,after.forestCrystalCount,after.westCrystalVisits],[hd,wd,0,1])
  assert.equal(after.bag.includes(27),false)
  assert.deepEqual(after.date,before.date)
  assert.deepEqual(J.load(J.save(after)),after)
  assert.throws(()=>J.act(after,'west-house-crystal:'+choice))
 }
 const expedition=s=>J.act(s,'expedition-west'),end=s=>J.act(s,'expedition-return:'+s.date.day)
 const t=expedition(R.ringRoute()),date=t.date
 for(const choice of ['return','keep']){
  let s=J.act(t,'west-spring-ring:'+choice+':'+date.day)
  assert.equal(M.westSpringVisit(s),null)
  const same=J.act(s,'west-elder:'+s.date.day)
  assert.equal(M.westSpringVisit(same),null,'A different scene does not clear the per-expedition lock')
  assert.equal(M.westSpringVisit(expedition(end(s))),null,'New expedition does not clear the last-event gate')
  // The keep path is converted to dry at dispatch, not as soon as the choice is made.
  s=expedition(R.nextMonth(end(same)))
  const mode=choice==='return'?'wet':'dry'
  assert.equal(M.westSpringVisit(s),mode)
  const after=J.act(s,'west-spring:'+s.date.day)
  assert.equal(after.sense,s.sense+(mode==='wet'?2:0))
 }
 let s=end(J.act(t,'west-spring-ring:return:'+date.day))
 for(let i=0;s.phase!=='west-spring-anniversary'&&i<16;i++)s=R.nextMonth(s)
 assert.equal(s.phase,'west-spring-anniversary')
 assert.equal(s.date.year*12+s.date.month-date.year*12-date.month,12)
 const previous=s
 s=J.act(s,'west-annual-continue')
 assert.deepEqual([s.gold-previous.gold,s.sense-previous.sense,s.westSpringAnnualVisits,s.westSpringReturnedOn],[2000,100,1,undefined])
 assert.equal(s.westLastFixedEvent,previous.westLastFixedEvent)
 assert.deepEqual(J.load(J.save(s)),s)
 let e=expedition(R.elderRoute())
 e=J.act(e,'west-elder:'+e.date.day)
 e=expedition(end(e))
 const before=e
 e=J.act(e,'west-elder:'+e.date.day)
 assert.equal(e.expedition.westElderGift,true)
 assert.equal(e.gold,before.gold+before.charm)
 assert.throws(()=>end(e))
 const decline=J.act(e,'west-elder-gift:decline')
 assert.equal(decline.westElderDressGift,undefined)
 assert.equal(decline.gold,e.gold)
 const accept=J.act(e,'west-elder-gift:accept')
 assert.equal(accept.bag.at(-1),53)
 assert.equal(accept.westElderDressGift,true)
 assert.equal(accept.charm,e.charm)
 assert.deepEqual(J.load(J.save(accept)),accept)
 const again=expedition(end(accept)),later=J.act(again,'west-elder:'+again.date.day)
 assert.equal(later.expedition.westElderGift,undefined)
 assert.deepEqual(later.bag,accept.bag)
 assert.equal(later.gold,again.gold+again.charm)
 for(const track of [0,1,2,3]){
  const n=M.westElderVisit(2,16,100,{gift:true,track,space:true})
  assert.equal(n.gold,track?100:0)
  assert.deepEqual(n.texts,M.westElderScenes.later[track])
 }
 const full=M.westElderVisit(2,16,100,{gift:false,track:1,space:false})
 assert.equal(full.offer,false);assert.equal(full.gold,100)
}
