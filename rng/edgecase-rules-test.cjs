'use strict'
// Regression tests for orig-edgecase-rules.md: 4 P0 + 7 P1 + P2 boundary rules.
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const J=require('./journey.cjs')
const {lesson,course,courseUnpaidLine}=require('./activities.cjs')
const {scienceDayWithClock}=require('./science-day.cjs')
const src=f=>fs.readFileSync(path.join(__dirname,'..','webtest',f),'utf8')
const classic=src('pm2-classic-640.js'),journeyUi=src('journey.js')

function settle(st){
 let g=0
 while(st.phase!=='plan'&&g++<16){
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

// === P0-1: Course mid-period / period-2/3 tuition shortage skips unaffordable days without throwing ===
{
 const s0=J.fresh('缺學費')
 const magicTier=course('magic',[])
 const sciTier=course('science',[])
 const poor={...s0,gold:10,work:0,wins:0,stress:0}
 a.equal(lesson(poor,magicTier,lo=>lo),null)
 a.equal(poor.gold,10);a.equal(poor.work,0);a.equal(poor.stress,0)
 const sciPoor=scienceDayWithClock(poor,lo=>lo,sciTier,1)
 a.equal(sciPoor.insufficientGold,true);a.equal(sciPoor.state.gold,10)
 a.ok(courseUnpaidLine('science','小晴').includes('無法留情'))
 a.ok(courseUnpaidLine('magic','小晴').includes('小晴小姐'))

 // Full daily itinerary with 3 expensive magic periods: runs all 3 periods without softlock!
 const scene=[];scene.allDays=true
 let st=J.act(s0,'month:magic,magic,magic',scene)
 st=settle(st)
 a.equal(st.phase,'plan')
 a.equal(st.months,1)
 a.equal(st.queue[0].month,2)
 a.ok(st.gold>=0,'tuition never drives gold negative')
 a.ok(st.log.some(p=>p.insufficientTuition),'insufficientTuition flagged on period log')
 a.deepEqual(J.load(J.save(st)),st)

 // Science course running out of gold mid-month in daily itinerary
 let sc=J.fresh('自然沒錢')
 sc=['town','clothes','buy45','back','back'].reduce(J.act,sc)
 sc=J.act(sc,'month:science,science,science')
 sc=settle(sc)
 a.equal(sc.phase,'plan')
 a.equal(sc.months,1)
 a.ok(sc.log.some(p=>p.job==='science'&&p.insufficientTuition))
}

// === P0-2: October Harvest Festival Dance & Cooking advance to Oct 31 and queue November ===
{
 let c=J.create('CookP0')
 for(let i=0;i<9;i++)c=J.act(c,'month:free,free,free')
 for(const k of ['continue','festival-cooking','festival-cook','festival-return-plan'])c=J.act(c,k)
 a.deepEqual(c.date,{year:1210,month:10,day:31})
 a.equal(c.months,10)
 a.equal(c.annual,1)
 a.equal(c.queue[0].month,11)
 a.equal(c.queue[0].lo,1)
 a.deepEqual(J.load(J.save(c)),c)

 let d=J.create('DanceP0')
 for(const k of ['town-z','mystery','grant10','town','clothes','buy46','back','back'])d=J.act(d,k)
 for(let i=0;i<9;i++)d=J.act(d,'month:free,free,free')
 for(const k of ['continue','festival-dance','festival-dress:46','festival-dance-perform','festival-return-plan'])d=J.act(d,k)
 a.deepEqual(d.date,{year:1210,month:10,day:31})
 a.equal(d.months,10)
 a.equal(d.annual,1)
 a.equal(d.queue[0].month,11)
 a.equal(d.queue[0].lo,1)
 a.deepEqual(J.load(J.save(d)),d)
}

// === P0-3 & P0-4: visibilitychange / document.hidden never locks stage; itineraryAdvancing mutex ===
{
 a.ok(journeyUi.includes('if(document.hidden){finishClassicPlayback();return}'),'P0-3 hidden tab finishes playback')
 a.ok(journeyUi.includes('onActivityStart'),'P0-4 synchronous activityState mark before onActionSettled')
 a.ok(classic.includes('let itineraryAdvancing=false'),'P0-4 single mutex prevents double itinerary-next')
 a.ok(classic.includes('if(itineraryContinueQueued||itineraryAdvancing)return'),'P0-4 mutex guard')
}

// === P1-1: Deficit (GOLD < 0) blocks class scheduling with Kip original line + visible error toast ===
{
 a.ok(classic.includes('if((s.gold??0)<0)'),'P1-1 deficit check before opening class picker')
 a.ok(classic.includes('『老爺，現在我們的帳簿上是赤字，學費付不出來。』'),'P1-1 original Kip deficit line')
 a.ok(classic.includes('s640ErrorToast'),'P1-1 visible 640 error toast')
 a.ok(journeyUi.includes('PM2Classic640?.onError?.(e.message)'),'P1-1 journey.js forwards errors to 640 toast')
}

// === P1-2: Right-click / ESC respects restaurantDebt locked slot 0 ===
{
 a.ok(classic.includes("const locked=lastState.restaurantDebt?1:0;"),'P1-2 ESC/right-click keeps debt slot locked')
 a.ok(classic.includes("else if(sched.slotIndex>locked)"),'P1-2 slotIndex checks locked')
}

// === P1-3: illness-ending dedicated screen + restart/load actions ===
{
 a.ok(classic.includes("const isIllness=s?.phase==='illness-ending'"),'P1-3 renderEndingLayer handles illness-ending')
 a.ok(classic.includes('s640EndingRestart'),'P1-3 restart button on ending layer')
 a.ok(classic.includes('s640EndingLoad'),'P1-3 load button on ending layer')
}

// === P1-4: Age 18 final month locks scheduling in engine and UI ===
{
 const {state:adult}=require('../webtest/standard-adult-route.cjs')()
 const preActions=adult.history.slice(1,-1)
 const preAdult=preActions.reduce(J.act,J.fresh(adult.daughter,adult.blood,adult.birth.month,adult.birth.day))
 a.equal(preAdult.age,18);a.equal(preAdult.monthClosed,true);a.equal(preAdult.phase,'plan')
 a.throws(()=>J.act(preAdult,'month:free,free,free'),/十八歲/)
 a.throws(()=>J.act(preAdult,'free'),/十八歲/)
 a.equal(J.act(preAdult,'adulthood').phase,'ending')
 a.ok(classic.includes("const adulthoodReady=s.phase==='plan'&&s.age>=18&&s.monthClosed"),'P1-4 UI locks schedule at age 18 final month')
 a.ok(classic.includes('進入成年結局'),'P1-4 UI adulthood entry button')
}

// === P1-5: October Harvest Festival skip forces full-month home rest -> November ===
{
 let f=J.fresh('放棄收穫祭')
 for(let m=0;m<9;m++)f=settle(J.act(f,'month:free,free,free'))
 a.deepEqual(f.date,{year:1210,month:10,day:31})
 a.equal(f.months,10)
 a.equal(f.queue[0].month,11)
 a.equal(f.log.at(-1).job,'festival-rest')
 a.ok(f.log.at(-1).message.includes('沒參加收穫季'))
 a.deepEqual(J.load(J.save(f)),f)

 let c=J.create('RestOct')
 for(let m=0;m<9;m++)c=J.act(c,'month:free,free,free')
 c=J.act(J.act(c,'continue'),'festival-rest')
 a.deepEqual(c.date,{year:1210,month:10,day:31})
 a.equal(c.queue[0].month,11)
 a.equal(c.log.at(-1).job,'festival-rest')
}

// === P1-6: mountain-closed repeated vacation-mountain never shrinks history ===
{
 const free='month:free,free,free',trip='month:vacation-mountain,free,free'
 const steps=['health-enable','care-enable','vacation-enable','wardrobe','season-enable','back',...Array(9).fill(free),'continue','skip',free,free,'season-continue','closure-enable']
 const cold=steps.reduce(J.act,J.create('Snow',false,'A'))
 const blocked=J.act(cold,trip)
 a.equal(blocked.phase,'mountain-closed')
 const lenBefore=blocked.history.length
 let cur=blocked
 for(let i=0;i<5;i++){
  cur=J.act(cur,'vacation-mountain')
  a.equal(cur.history.length,lenBefore,'history length preserved on repeated mountain click')
 }
 a.ok(classic.includes("if(s.phase==='mountain-closed')"),'P1-6 UI offers coast redirect only')
}

// === P1-7: daily-missing 5-item original menu in 640 stage ===
{
 a.ok(classic.includes("if(s.phase==='daily-missing'&&subMode==='hub'&&!activityState)"),'P1-7 daily-missing menu handler')
 for(const label of ['等女兒歸來','向守護神祈禱','查看持有物品','女兒狀況','基本資料']){
  a.ok(classic.includes(label),'P1-7 menu item: '+label)
 }
}

// === P2-1 & P2-2: unpaid vacation/care lines + empty-queue lockDebtSlot guard ===
{
 a.ok(classic.includes('想去渡假但是沒有錢‧‧‧'),'P2-1 vacation unpaid line')
 a.ok(classic.includes('沒有錢了‧‧‧'),'P2-1 sanatorium unpaid line')
 a.ok(classic.includes('結果，還是由管家負責看護‧‧‧‧‧‧'),'P2-1 care-family fallback line')
 a.ok(classic.includes('if(!sched.periods.length)return;'),'P2-2 empty queue guard')
}

console.log('PASS all 4 P0 + 7 P1 + P2 edgecase boundary checks')
