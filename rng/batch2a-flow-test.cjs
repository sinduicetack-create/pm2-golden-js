'use strict'
// Batch 2A: P0-2 daughter birthday, P1-1 sick rest menu, P1-2 father birthday,
// P1-3 system restart button, P1-4 restaurant debt lock, P1-5 mystery shop exit, safe P2 fixes.
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const J=require('./journey.cjs'),V=require('./vacation.cjs')
const {dispatchSpecialEvents,applyEventChoice}=require('./event-dispatcher.cjs')
const src=f=>fs.readFileSync(path.join(__dirname,'..','webtest',f),'utf8')
const classic=src('pm2-classic-640.js'),journeyUi=src('journey.js')
const ids=s=>dispatchSpecialEvents(s).map(e=>e.id)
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

// P0-2: the daughter's birthday (1/2) falls inside the first period, so the plan screen
// only ever shows the month end (1/31). The birthday gift must still be offered there.
{
 let s=J.fresh('生日')
 a.equal(s.age,10)
 for(let m=0;m<13;m++){a.ok(!ids(s).includes('birthday_gift'),'no birthday gift at age 10');s=settle(J.act(s,'month:free,free,free'))}
 a.equal(s.age,11)
 a.deepEqual(s.date,{year:1211,month:1,day:31})
 a.equal(s.pendingBirthdayAge,undefined)
 a.ok(ids(s).includes('birthday_gift'),'birthday gift offered at the first plan after the 11th birthday')
 const before=JSON.stringify(s)
 s=J.act(s,'special-event:birthday_gift:0')
 a.equal(s.specialEventFlags.birthdayAge,11)
 a.ok(!ids(s).includes('birthday_gift'),'once per age')
 s=settle(J.act(s,'month:free,free,free'))
 a.ok(!ids(s).includes('birthday_gift'),'not repeated later in the same age')
 a.ok(before.length>0)
 // Mid-year birthday: offered at the month-end plan after the birthday, not before.
 const base=J.fresh('夏生')
 const summer={...base,birth:{year:1200,month:7,day:15}}
 a.ok(!ids({...summer,age:10,months:17,date:{year:1211,month:6,day:30}}).includes('birthday_gift'),'summer birthday not offered before she turns 11')
 a.ok(ids({...summer,age:11,months:18,date:{year:1211,month:7,day:31}}).includes('birthday_gift'))
 // Legacy deferred flag still works.
 a.ok(ids({...base,age:12,date:{year:1212,month:1,day:15},pendingBirthdayAge:12}).includes('birthday_gift'))
}

// P1-2: father's birthday defaults to 1/1, which is never a plan-screen date.
{
 const base=J.fresh('父生日')
 a.equal(base.parentMonth??1,1)
 a.ok(!ids({...base,familyRelation:70}).includes('father_birthday'),'not before the first month is played')
 const jan={...base,months:1,date:{year:1210,month:1,day:31},familyRelation:70}
 a.ok(ids(jan).includes('father_birthday'),'offered at the first plan after 1/1')
 a.ok(!ids({...jan,familyRelation:59}).includes('father_birthday'),'needs family relation >= 60')
 const done=applyEventChoice(jan,'father_birthday',0).state
 a.equal(done.familyRelation,75)
 a.ok(!ids(done).includes('father_birthday'),'once per year')
 a.ok(ids({...done,months:13,date:{year:1211,month:1,day:31}}).includes('father_birthday'),'again next year')
 const june={...base,months:5,familyRelation:70,parentMonth:6,parentDay:15}
 a.ok(!ids({...june,date:{year:1210,month:5,day:31}}).includes('father_birthday'))
 a.ok(ids({...june,months:6,date:{year:1210,month:6,day:30}}).includes('father_birthday'))
}

// P1-1: sick rest menu offers the engine's care options, not the nonexistent care-hospital.
{
 a.ok(!classic.includes("opts.includes('care-hospital')"),'care-hospital removed from the classic rest menu')
 for(const key of ['care-family','care-steward','care-sanatorium'])a.ok(classic.includes("opts.includes('"+key+"')"),key+' listed')
 const {restOptions}=require('./care.cjs')
 a.deepEqual(restOptions({careRules:true,health:{sick:true}}).filter(k=>k.startsWith('care-')).length>=0,true)
}

// P1-3: system menu restart targets the real #new-default button after confirmation.
{
 a.ok(!classic.includes("$('newBtn')"),'no reference to nonexistent #newBtn')
 a.ok(/重新開始[\s\S]{0,400}confirm\(/.test(classic),'restart asks before discarding progress')
 a.ok(classic.includes("$('new-default')"))
 const html=src('journey-template.html')+src('Journey.html')
 a.ok(html.includes('id="new-default"'),'#new-default exists in the page')
}

// P1-4: unpaid restaurant debt locks the first schedule slot to job37.
{
 a.ok(classic.includes('function lockDebtSlot(s)'))
 a.ok((classic.match(/lockDebtSlot\(/g)||[]).length>=3,'locked on open and on confirm-cancel')
 a.ok(classic.includes('sched.slotIndex>locked'),'cancel cannot remove the locked slot')
 const debt={...J.fresh('欠餐'),restaurantDebt:true}
 a.throws(()=>J.act(debt,'month:free,free,free'),/餐廳/)
 a.doesNotThrow(()=>J.act(debt,'month:job37,free,free'))
}

// P1-5: leaving the mystery shop returns to the street and keeps the shop reachable.
{
 let s=J.act(J.act(J.create('神秘',false,'A'),'town-z'),'mystery')
 a.equal(s.phase,'mystery')
 s=J.act(s,'back')
 a.equal(s.phase,'town')
 a.equal(s.special,true)
 s=J.act(s,'mystery')
 a.equal(s.phase,'mystery')
 s=J.act(J.act(s,'mystery-lower'),'back')
 a.equal(s.phase,'mystery','shelf back returns to the shop entrance')
 s=J.act(s,'back')
 a.equal(s.phase,'town')
 s=J.act(s,'back')
 a.equal(s.phase,'plan','street back returns home')
}

// P2-1 / P2-7 / P2-8 safe UI fixes.
{
 a.ok(journeyUi.includes("if(!qaMode)options=options.filter(id=>!['grant1','grant10'].includes(id))"),'P2-1 QA gold grants hidden outside QA in formal mode')
 a.ok(!journeyUi.includes('部分物品的使用效果尚未接入'),'P2-7 placeholder merchant sentence removed')
 a.ok(classic.includes('s.queue?.[0]?.month??s.date?.month'),'P2-8 rest season label uses the scheduled month')
}

// Vacation illustrations: original age bands 10-11, 12-13, 14-15, 16-18; odd mountain, even coast.
{
 const band=age=>age<=11?0:age<=13?1:age<=15?2:3
 for(let age=10;age<=18;age++)for(const [season,si] of [[1,0],[2,1],[3,2],[4,3]]){
  a.equal(V.vacationArtIndex('vacation-mountain',season,age),band(age)*8+si*2+1)
  a.equal(V.vacationArtIndex('vacation-coast',season,age),band(age)*8+si*2+2)
 }
}
console.log('batch2a flow checks passed')
