'use strict'
// Three schedule periods per month, seasonal rest choices, fees and stat changes.
const a=require('node:assert/strict'),J=require('./journey.cjs'),V=require('./vacation.cjs')
const {dateInfo}=require('./calendar.cjs')


function settle(st){
 let g=0
 while(st.phase!=='plan'&&g++<12){
  if(st.phase==='itinerary')st=J.act(st,'itinerary-next')
  else if(st.phase==='daily-event'||st.phase==='daily-intervention')st=J.act(st,'daily-continue')
  else if(st.phase==='seasonal'){
   const p=st.pendingSeason
   const wear=p&&st.bag?.includes(p.target)&&(st.outfit??43)!==p.target
   st=J.act(st,wear?'season-decline':'season-continue')
  }else if(st.phase==='announcement')st=J.act(st,'continue')
  else if(st.phase==='choice')st=J.act(st,'skip')
  else break
 }
 return st
}

// BUG 1: one month planned as three different activities runs all three periods
// (daily rules pause between periods in phase "itinerary") and rolls into next month.
let s=J.fresh('三旬')
a.equal(s.queue.length,3)
const before=s.months
s=J.act(s,'month:poetry,farm,free')
const phases=[s.phase]
s=settle(s)
a.deepEqual(s.log.slice(0,3).map(x=>[x.month,x.lo,x.hi,x.job]),[[1,3,12,'poetry'],[1,13,22,'farm'],[1,23,31,'free']])
a.equal(s.months,before+1)
a.equal(s.phase,'plan')
a.equal(s.queue[0].month,2)
a.equal(s.queue.length,3)
a.equal(s.itinerary,undefined)
a.deepEqual(J.load(J.save(s)),s)

// Mixed course / job / rest / vacation across the three periods, then next month again.
let m=J.fresh('混搭')
m=J.act(m,'month:vacation-mountain,farm,free')
m=settle(m)
a.deepEqual(m.log.slice(0,3).map(x=>x.job),['vacation-mountain','farm','free'])
a.equal(m.queue[0].month,2)
m=J.act(m,'month:farm,free,farm')
m=settle(m)
a.deepEqual(m.log.slice(3,6).map(x=>[x.month,x.job]),[[2,'farm'],[2,'free'],[2,'farm']])
a.equal(m.queue[0].month,3)

// Vacation / rest can be placed in any of the three periods.
let any=J.fresh('任一旬')
any=J.act(any,'month:free,vacation-coast,vacation-mountain')
any=settle(any)
a.deepEqual(any.log.slice(0,3).map(x=>x.job),['free','vacation-coast','vacation-mountain'])

// BUG 2: rest submenu options are available in every season when healthy.
function atMonth(month){
 let st=J.fresh('季節')
 // advance months by scheduling free until the requested month
 let g=0
 while(st.date.month!==month&&g++<24){
  st=J.act(st,'month:free,free,free')
  while(st.phase==='itinerary')st=J.act(st,'itinerary-next')
  while(st.phase!=='plan'&&st.phase!=='announcement'){
   if(st.phase==='daily-event'||st.phase==='daily-intervention')st=J.act(st,'daily-continue')
   else if(st.phase==='seasonal')st=J.act(st,st.pendingSeason&&st.bag?.includes(st.pendingSeason.target)&&st.outfit!==st.pendingSeason.target?'season-decline':'season-continue')
   else break
  }
  if(st.phase==='announcement')st=J.act(st,'continue')
  if(st.phase==='choice')st=J.act(st,'skip')
 }
 return st
}
for(const month of [1,4,7,10]){
 const st=atMonth(month)
 a.equal(st.date.month,month,'reach month '+month+' phase '+st.phase)
 const opts=J.restOptions(st)
 a.ok(opts.includes('free'),'home rest '+month)
 a.ok(opts.includes('vacation-mountain'),'mountain '+month)
 a.ok(opts.includes('vacation-coast'),'coast '+month)
}

// Fee: 100 + 10*(age-10), capped.
a.equal(V.vacationFee(10),100)
a.equal(J.vacationFee(10),100)

// Paid mountain trip charges the fee once and records vacation stats.
let trip=J.fresh('山上')
const gold0=trip.gold
trip=J.act(trip,'vacation-mountain')
const entry=trip.log[0]
a.equal(entry.job,'vacation-mountain')
a.equal(entry.vacation.paid,true)
a.equal(entry.vacation.fee,100)
a.ok(trip.gold<=gold0-100)
a.ok(entry.vacation.days>0)

let coast=J.fresh('海邊')
coast=J.act(coast,'vacation-coast')
a.equal(coast.log[0].job,'vacation-coast')
a.equal(coast.log[0].vacation.paid,true)
a.equal(coast.log[0].vacation.fee,100)

// Art index: destination x season x age band, 1..32.
a.equal(V.vacationArtIndex('vacation-mountain',1,10),1)
a.equal(V.vacationArtIndex('vacation-coast',1,10),2)
a.equal(V.vacationArtIndex('vacation-mountain',4,10),7)
a.equal(V.vacationArtIndex('vacation-coast',4,10),8)
a.equal(V.vacationArtIndex('vacation-mountain',1,12),9)
a.equal(V.vacationArtIndex('vacation-coast',2,14),20)
a.equal(V.vacationArtIndex('vacation-mountain',4,17),31)
a.equal(V.vacationArtIndex('vacation-coast',4,17),32)
a.equal(V.vacationArtIndex('free',1,10),null)
for(let age=10;age<=17;age++)for(const season of [1,2,3,4])for(const job of ['vacation-mountain','vacation-coast']){
 const idx=V.vacationArtIndex(job,season,age)
 a.ok(idx>=1&&idx<=32)
}
a.equal(dateInfo({year:1210,month:1,day:3}).season,4)
console.log('three-period schedule and seasonal rest ok')
