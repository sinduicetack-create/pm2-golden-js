'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const Journey=require('./journey.cjs')

const root=path.join(__dirname,'..','webtest')
const template=fs.readFileSync(path.join(root,'journey-template.html'),'utf8')
const html=fs.readFileSync(path.join(root,'Journey.html'),'utf8')
const ui=fs.readFileSync(path.join(root,'journey.js'),'utf8')

assert.match(template,/id="pm2SchedulePanel"[\s\S]*id="planner"/)
assert.match(html,/id="pm2SchedulePanel"[\s\S]*id="planner"/)
assert.match(template,/#pm2SchedulePanel\{inset:\.4em \.4em \.4em auto/)
assert.doesNotMatch(template,/in-game #planner/)
assert.doesNotMatch(template,/in-game #pm2SchedulePanel\{display:none/)
assert.match(ui,/paintPlannerCatalog/)
assert.match(ui,/開始本月行程/)
assert.match(ui,/Journey\.workCatalog/)
assert.match(ui,/Object\.keys\(Journey\.courseNames\)/)

const fresh=Journey.fresh('小晴','A')
assert.equal(Object.keys(Journey.courseNames).length,10)
assert.equal(Journey.workCatalog.length,15)
assert.equal(fresh.queue.length,3)
assert.ok(fresh.queue.every(period=>period.lo<=period.hi))

async function browserCheck(){
 let chromium
 try{({chromium}=require('playwright-core'))}catch{return}
 const {pathToFileURL}=require('node:url')
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']}).catch(()=>null)
 if(!browser)return
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}})
  await page.goto(pathToFileURL(path.join(root,'Journey.html')).href+'?mode=legacy')
  await page.click('#new-default')
  await page.click('#cmdSchedule')
  await page.waitForSelector('#pm2SchedulePanel:not([hidden])')
  const info=await page.evaluate(()=>{
   const panel=document.getElementById('pm2SchedulePanel')
   const catalog=document.getElementById('plannerCatalog')
   const rect=panel.getBoundingClientRect()
   const frame=document.getElementById('pm2-frame').getBoundingClientRect()
   return {
    hidden:panel.hidden,
    text:panel.innerText,
    courses:catalog?catalog.querySelectorAll('button').length:0,
    slots:document.querySelectorAll('#planner select').length,
    confirm:document.getElementById('confirm')?.textContent||'',
    rightDocked:rect.left>frame.left+frame.width*0.4,
    visible:rect.width>80&&rect.height>80&&getComputedStyle(panel).display!=='none'
   }
  })
  assert.equal(info.hidden,false)
  assert.equal(info.visible,true)
  assert.equal(info.rightDocked,true)
  assert.equal(info.slots,3)
  assert.equal(info.courses,10)
  assert.match(info.confirm,/開始本月行程/)
  assert.match(info.text,/科學/)
  await page.click('#plannerTabs button:nth-child(2)')
  const jobs=await page.locator('#plannerCatalog button').count()
  assert.equal(jobs,15)
 }finally{
  await browser.close()
 }
}

browserCheck().then(()=>{
 console.log('Schedule panel stays populated and right-docked')
}).catch(error=>{
 console.error(error)
 process.exitCode=1
})
