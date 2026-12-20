'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright-core')
if(!process.argv[2])throw Error('Pass the original Golden ISO')
const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pm2-scene-bgm-'))
const original=fs.writeFileSync
try {
 fs.writeFileSync=(dest,...args)=>original(path.join(dir,path.basename(dest)),...args)
 require('./build-nursery.cjs')
}finally{fs.writeFileSync=original}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const page=await browser.newPage({offline:true,hasTouch:mobile,isMobile:mobile,viewport:mobile?{width:390,height:850}:visible?null:{width:1440,height:900}})
  const problems=[]
  page.on('pageerror',err=>problems.push(err.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))problems.push(r.url())})
  await page.goto(pathToFileURL(path.join(dir,'Journey-QA.html')).href)
  const metrics=await page.evaluate(()=>[screen.width,screen.height,devicePixelRatio,innerWidth,innerHeight])
  if(mobile)assert.equal(metrics[3],390)
  else if(visible)assert.ok(metrics[0]*metrics[2]>=3000&&metrics[3]*metrics[2]>=3000&&metrics[3]>=1200)
  const click=selector=>mobile?page.tap(selector):page.click(selector)
  await page.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await page.waitForFunction(()=>!!scenePCM.G12&&!!scenePCM.G13&&!!scenePCM.G14)
  const listen=async cue=>await page.waitForFunction(cue=>music.getAttribute('src')===scenePCM[cue]&&!music.paused,cue,{timeout:30000})
  await click('#new');await click('#sceneAudio');await listen('G07')
  await click('#town');await listen('G10')
  await click('#church-visit');await listen('G11')
  await click('#back');await listen('G10')
  await click('#back');await listen('G07')
  await page.check('#activityDaily')
  await page.selectOption('#period0','farm')
  await page.selectOption('#period1','science')
  await page.selectOption('#period2','farm')
  await click('#confirm')
  await listen('G12');await listen('G13')
  await click('#activitySkip');await listen('G07')
  // Music is ephemeral; current state remains a normal replayable campaign.
  const saved=await page.evaluate(()=>Journey.load(Journey.save(current)).phase)
  assert.equal(saved,'plan')
  await page.evaluate(()=>run(()=>Journey.create('Audio',true)))
  await click('#adventureOpen');await listen('G14')
  await page.waitForFunction(()=>!!adventureLab?.readEncounter&&!adventureLab.busy)
  // Drive the real original-dialogue UI hook with a known encounter; this is
  // a routing smoke check, not evidence of the natural encounter draw rate.
  await page.evaluate(()=>showForestEncounter(adventureLab,1));await listen('G16')
  await page.keyboard.press('Escape');await listen('G14')
  await click('#adventureClose');await listen('G07')
  assert.deepEqual(problems,[])
  console.log('Offline Edge: G07 → G10 → G11 → G10 → G07, streamed activity G12 → G13, skip restored G07; map G14 → encounter G16 → map G14 → home G07. No outbound requests.')
 }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(error=>{console.error(error);process.exitCode=1})
