'use strict'
const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url'),J=require('../rng/journey.cjs'),adult=require('./standard-adult-route.cjs')
const medium=process.argv.includes('--visible')?'4K':'390px',visible=medium==='4K',iso=process.argv[2]
if(!iso)throw Error('Pass the original Golden ISO')
function legacy(){
 let s=J.create('Review')
 for(let i=0;i<350&&!(s.age===18&&s.monthClosed);i++){
  if(s.phase==='announcement'){s=J.act(s,'continue');s=J.act(s,'skip')}
  s=J.act(s,'farm')
 }
 return J.act(s,'adulthood')
}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await browser.newPage({offline:true,hasTouch:!visible,acceptDownloads:true,viewport:visible?null:{width:390,height:850}})
  p.setDefaultTimeout(17000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL(path.join(__dirname,'Journey-QA.html')).href)
  const widths=await p.evaluate(()=>[screen.width*devicePixelRatio,innerWidth])
  if(visible)assert.ok(widths[0]>=3000&&widths[1]>=1200);else assert.equal(widths[1],390)
  const hit=id=>p.locator('#'+id)[visible?'click':'tap']()
  const waitCue=id=>p.waitForFunction(cue=>music.src===scenePCM[cue]&&!music.paused&&music.currentTime>0.06,id)
  const imported=async text=>{
   await p.locator('#read').setInputFiles({name:'adult.json',mimeType:'application/json',buffer:Buffer.from(text)})
   await p.waitForFunction(text=>current&&Journey.save(current)===text,text)
  }
  const stand=J.save(adult().state),classic=J.save(legacy())
  await p.locator('#discFile').setInputFiles(path.resolve(iso))
  await p.waitForFunction(()=>!!scenePCM.G31&&!!outfitDisc)
  await imported(stand)
  await hit('sceneAudio');await waitCue('G30')
  for(const [text,mode] of [[stand,'scroll'],[classic,'reduced']]){
   await imported(text)
   if(mode==='reduced')await p.emulateMedia({reducedMotion:'reduce'})
   await hit('openCampaignReview')
   await p.waitForFunction(()=>document.querySelectorAll('#campaignReviewStats li').length===16)
   const score=require('../rng/final-review.cjs').recapAssessment(J.load(text))
   assert.equal(await p.locator('#campaignReviewScore').getAttribute('data-total'),String(score.total))
   const assessment=await p.evaluate(async()=>(await outfitDisc.campaignReview(current)).assessment)
   assert.equal(await p.locator('#campaignReviewScore').textContent(),assessment.label+'\n'+assessment.judgment)
   assert.match(await p.locator('#campaignReviewStats').textContent(),/體力/)
   await waitCue('G30')
   const imageLooksOriginal=await p.evaluate(async()=>{
    const native=await outfitDisc.campaignReview(current),dom=document.querySelector('#campaignReviewCanvas')
    const image=dom.getContext('2d').getImageData(0,0,640,480).data
    return image.some(x=>x!==0)&&image.every((v,i)=>v===native.portrait.rgba[i])
   })
   assert.ok(imageLooksOriginal)
   await hit('campaignReviewContinue')
   await waitCue('G31')
   assert.equal(await p.locator('#campaignReviewCreditList li').count(),46)
   assert.equal(await p.evaluate(()=>Journey.save(current)),text)
   if(mode==='scroll'){
    await p.waitForFunction(()=>Number(document.querySelector('#campaignReviewCanvas').dataset.reviewOffset)>0)
    await hit('campaignReviewContinue')
   }
   assert.ok(await p.locator('#campaignReviewNames').evaluate(el=>el.open))
   await hit('campaignReviewClose');await waitCue('G30')
   assert.equal(await p.evaluate(()=>Journey.save(current)),text)
  }
  const dl=p.waitForEvent('download');await hit('save');const fs=require('node:fs')
  assert.equal(fs.readFileSync(await (await dl).path(),'utf8'),classic)
  await p.reload();await hit('resume')
  assert.equal(await p.evaluate(()=>Journey.save(current)),classic)
  assert.deepEqual(errors,[])
  console.log(medium+': original W016 pixels, total and judgment, 46 ISO credit rows, G30→G31→G30, normal + reduced motion, legacy & standard exact readonly review/save/reload')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
