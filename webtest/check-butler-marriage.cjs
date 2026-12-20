'use strict'
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const url=require('url').pathToFileURL(require('path').resolve(__dirname,'Journey-QA.html')).href
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:false,args:['--start-maximized']})
 try{
 const p=await b.newPage({offline:true,viewport:null})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(3500)
 await p.goto(url);await p.click('#new')
 console.log('physical screen',await p.evaluate(()=>[screen.width*devicePixelRatio,screen.height*devicePixelRatio]))
 const disc=async()=>{
  await p.locator('#discFile').setInputFiles(require('path').resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
 }
 for(const key of ['work-enable','health-enable','care-enable'])await p.click('#'+key)
 for(let i=1;i<=97;i++){
  if(await p.locator('#continue').count()){await p.click('#continue');await p.click('#skip')}
  const k=await p.evaluate(()=>{
   const s=current
   return Journey.healthStatus(s).sick?'care-steward':s.sense<250?'nursery':s.age>=15&&s.charm<200?'job44':s.sin>0?'church':'free'
  })
  for(let n=0;n<3;n++)await p.selectOption('#period'+n,k==='job44'&&n>0?'free':k)
  await p.click('#confirm')
  assert.equal(await p.innerText('#error'),'')
  if(i%12===0){await p.reload();await p.click('#resume')}
 }
 const pre=await p.evaluate(()=>current)
 assert.deepEqual([pre.butler,pre.charm,pre.sense,pre.temperament,pre.gold],[100,202,271,15,970])
 await disc();await p.click('#adulthood')
 const line=async()=>{
  await p.waitForFunction(()=>document.querySelector('#marriage')?.textContent.includes('結婚'))
  assert.equal(await p.locator('#marriage').count(),1)
  return p.innerText('#marriage')
 }
 const scene=await line()
 assert.match(scene,/婚姻分 0/)
 const saved=await p.evaluate(()=>localStorage.getItem('pm2-journey-v1'))
 assert.equal(JSON.parse(saved).state.gold,pre.gold)
 const downloadPromise=p.waitForEvent('download')
 await p.click('#save')
 const download=await downloadPromise
 await p.reload();await p.click('#resume')
 assert.match(await p.innerText('#marriage'),/管家/)
 await p.locator('#read').setInputFiles(await download.path())
 assert.equal(await p.evaluate(()=>localStorage.getItem('pm2-journey-v1')),saved)
 await disc();assert.equal(await line(),scene)
 console.log('Butler marriage: 97 months, ISO narrative, JSON and browser reload')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
