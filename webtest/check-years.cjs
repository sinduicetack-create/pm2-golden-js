'use strict'
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const url=require('url').pathToFileURL(require('path').resolve(__dirname,'Journey-QA.html')).href
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 const p=await b.newPage({offline:true,viewport:{width:1280,height:900}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(3500)
 await p.goto(url);await p.click('#new')
 for(let i=1;i<=97;i++){
  if(await p.locator('#continue').count()){await p.click('#continue');await p.click('#skip')}
  await p.selectOption('#period0','farm');await p.click('#confirm')
  assert.equal(await p.innerText('#error'),'')
  if(i%12===0){
   await p.reload();await p.click('#resume')
   const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('pm2-journey-v1')).state)
   assert.equal(s.months,i);assert.equal(s.annual,i/12)
   console.log(s.date.year,s.age,s.gold,s.seed)
   if(i===96)assert.deepEqual([s.age,s.gold,s.seed],[17,14993,4069355774])
  }
 }
 const pre=await p.evaluate(()=>localStorage.getItem('pm2-journey-v1'))
 await p.click('#adulthood')
 assert.match(await p.innerText('#event'),/職業代碼 63/)
 assert.equal(await p.locator('#confirm').count(),0)
 const saved=await p.evaluate(()=>localStorage.getItem('pm2-journey-v1'))
 assert.equal(JSON.parse(saved).state.gold,JSON.parse(pre).state.gold)
 const downloadPromise=p.waitForEvent('download')
 await p.click('#save')
 const download=await downloadPromise
 await p.reload();await p.click('#resume')
 assert.match(await p.innerText('#event'),/職業代碼 63/)
 await p.locator('#read').setInputFiles(await download.path())
 assert.equal(await p.innerText('#error'),'')
 assert.equal(await p.evaluate(()=>localStorage.getItem('pm2-journey-v1')),saved)
 console.log('1218/1/31 occupation 63, JSON export/import and browser resume pass')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
