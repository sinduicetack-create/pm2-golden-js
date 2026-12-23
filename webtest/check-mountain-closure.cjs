'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:{width:mobile?390:1600,height:850}})
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  const hit=id=>mobile?p.tap('#'+id):p.click('#'+id)
  const snap=()=>p.evaluate(()=>current)
  const reload=async()=>{
   const before=await snap()
   await p.reload();await hit('resume')
   a.deepEqual(await snap(),before)
  }
  const month=async(first='free')=>{
   for(const [i,id] of [first,'free','free'].entries())await p.selectOption('#period'+i,id)
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  for(const key of ['new','health-enable','care-enable','vacation-enable','wardrobe','season-enable','back','closure-enable'])await hit(key)
  for(let i=0;i<9;i++)await month()
  await hit('continue');await hit('skip');await month();await month()
  const cold=await snap()
  a.deepEqual([cold.pendingSeason.kind,cold.gold,cold.date.month],['cold',170,11])
  await hit('season-continue');await reload()
  await month('vacation-mountain')
  for(let i=0;i<2;i++){
   const blocked=await snap()
   a.deepEqual([blocked.phase,blocked.date,blocked.gold,blocked.paidTrip.fee],['mountain-closed',cold.date,40,100])
   await reload()
   if(!i)await hit('vacation-mountain')
  }
  await hit('vacation-coast')
  const dec=await snap()
  a.deepEqual([dec.gold,dec.date.month,dec.log.at(-3).job,dec.log.at(-3).delta],[40,12,'vacation-coast',-100])
  await reload();await month();await reload()
  a.equal((await snap()).usedCold,true)
  await month();await reload()
  a.equal((await snap()).usedCold,false)
  a.deepEqual(bad,[])
  console.log('Edge cold closure: 170 -> 40 -> retry 40 -> coast 40, Jan/Feb reload OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
