'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass original Golden ISO')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  const p=await b.newPage({offline:true,viewport:{width:390,height:850},hasTouch:true})
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await p.tap('#new')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.locator('#wardrobeArt').waitFor()
  await p.check('#activityDaily')
  await p.evaluate(()=>{
   window.seenDates=[]
   const c=document.querySelector('#activityCanvas'),label=document.querySelector('#activityCaption')
   new MutationObserver(()=>{if(c.dataset.frame==='0')seenDates.push(label.textContent.split(' ')[0])}).observe(c,{attributes:true,attributeFilter:['data-frame']})
  })
  const expected=await p.evaluate(()=>{
   const result=[]
   result.allDays=true
   const s=Journey.act(current,'nursery',result)
   return {dates:result.map(q=>q.date.month+'/'+q.date.day),save:Journey.save(s)}
  })
  await p.tap('#nursery')
  await p.locator('#activitySkip').waitFor()
  await p.locator('#activitySkip').waitFor({state:'hidden',timeout:20000})
  assert.deepEqual(await p.evaluate(()=>seenDates),expected.dates)
  assert(expected.dates.length>=7)
  assert.equal(await p.evaluate(()=>localStorage.getItem('pm2-journey-v1')),expected.save)
  await p.tap('#nursery')
  await p.locator('#activitySkip').waitFor()
  await p.tap('#activitySkip')
  await p.waitForTimeout(1100)
  assert.equal(await p.locator('#activityAnimation').isVisible(),false)
  assert.equal(await p.locator('#activitySkip').isVisible(),false)
  assert.deepEqual(bad,[])
  console.log('Edge: played '+expected.dates.length+' attended days in order; skip and identical save verified')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
