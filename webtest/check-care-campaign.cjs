'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const J=require('../rng/journey.cjs')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:mobile?{width:390,height:850}:{width:1600,height:850}})
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  const hit=id=>{const l=p.locator('[id="'+id+'"]');return mobile?l.tap():l.click()}
  const snap=()=>p.evaluate(()=>current)
  const plan=async jobs=>{
   const slots=await p.locator('#planner select').all()
   a.equal(slots.length,jobs.length)
   for(const [i,j] of jobs.entries())await slots[i].selectOption(j)
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  const options=()=>p.locator('#period0 option').evaluateAll(els=>els.map(el=>el.value))
  const importState=async state=>{
   await p.locator('#read').setInputFiles({name:'check.json',mimeType:'application/json',buffer:Buffer.from(J.save(state))})
   await p.waitForFunction(expected=>JSON.stringify(current?.history)===expected,JSON.stringify(state.history))
  }
  const routeToEnding=async()=>{
   let s=J.create('Care');for(const k of ['health-enable','care-enable'])s=J.act(s,k)
   for(let i=0;i<3;i++)s=J.act(s,'month:farm,farm,farm')
   await importState(s);a.equal((await snap()).severeIllnessMonths,1)
   await plan(['farm','farm','farm'])
   const end=await snap()
   a.deepEqual([end.phase,end.severeIllnessMonths,end.date.month],['illness-ending',2,4])
   a.match(await p.locator('#event').textContent(),/久病結局/)
   await p.reload();await hit('resume');a.deepEqual(await snap(),end)
  }
  await p.goto(pathToFileURL(path.join(__dirname,'Journey-QA.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  if(mobile)a.ok(await p.evaluate(()=>innerWidth>=document.documentElement.scrollWidth))
  await hit('new');await hit('health-enable');await hit('care-enable')
  // No money or state injections: a regular working year leads to treatment and recovery.
  for(let m=0;m<3;m++)await plan(['farm','farm','farm'])
  const ill=await snap()
  a.equal(ill.severeIllnessMonths,1)
  a.equal((await options()).includes('free'),false)
  a.ok((await options()).includes('care-sanatorium'))
  for(const [i] of (await p.locator('#planner select').all()).entries())await p.selectOption('#period'+i,'farm')
  a.match(await p.locator('#planner p').textContent(),/病情嚴重/)
  await p.selectOption('#period0','care-family')
  a.doesNotMatch(await p.locator('#planner p').textContent(),/病情嚴重/)
  const withMusic=process.argv.includes('--music')
  if(withMusic){
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
   await p.waitForFunction(()=>!!scenePCM.G10)
   await hit('sceneAudio')
   await hit('town')
   await p.waitForFunction(()=>!music.paused&&music.src===scenePCM.G10&&music.currentTime>0.3)
  }else await hit('town')
  const streetTime=withMusic?await p.evaluate(()=>music.currentTime):0
  const assertStreet=async()=>{
   if(withMusic)a.ok(await p.evaluate(t=>!music.paused&&music.src===scenePCM.G10&&music.currentTime>=t,streetTime))
  }
  await hit('hospital');await assertStreet()
  const quote=J.hospitalQuote(await snap())
  a.deepEqual([quote.cost,quote.relief],[200,101])
  await hit('back');await assertStreet()
  a.equal((await snap()).gold,ill.gold)
  await hit('hospital');await hit('hospital-treat');await assertStreet()
  const receipt=await snap()
  a.deepEqual([receipt.phase,receipt.gold,receipt.stress,receipt.date],
   ['hospital-result',ill.gold-200,ill.stress-101,ill.date])
  await p.reload();await hit('resume');a.deepEqual(await snap(),receipt)
  await hit('back');await hit('back')
  await plan(['care-family','care-sanatorium','care-steward'])
  const recovered=await snap()
  const [family,paid,steward]=recovered.log.slice(-3).map(x=>x.care)
  a.deepEqual([family.kind,family.spent,family.daysTreated],['care-family',100,10])
  a.deepEqual([paid.kind,paid.spent,paid.daysTreated],['care-sanatorium',200,10])
  a.deepEqual([steward.kind,steward.spent,steward.daysTreated],['care-steward',0,10])
  a.deepEqual([recovered.severeIllnessMonths,recovered.stress,recovered.familyRelation,recovered.butler],[0,2,10,10])
  a.deepEqual([J.healthStatus(recovered).sick,(await options()).includes('free')],[false,true])
  for(let i=0;i<9;i++){
   if((await snap()).phase==='announcement'){await hit('continue');await hit('skip')}
   await plan(['free','free','free'])
  }
  const next=await snap()
  a.deepEqual(next.date,{year:1211,month:1,day:31})
  a.equal(next.severeIllnessMonths,0)
  await p.reload();await hit('resume');a.deepEqual(await snap(),next)
  await routeToEnding()
  a.deepEqual(bad,[])
  if(withMusic)console.log('Original G10 continues through hospital quote, cancel and treatment without a restart.')
  console.log('Natural hospital refusal and treatment, family/steward/sanatorium, recovery across year, independent chronic ending replay.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
