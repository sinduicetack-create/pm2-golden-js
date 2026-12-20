'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url')
const fs=require('node:fs')
const J=require('../rng/journey.cjs')
const {openGoldenISO,waveOK}=require('../rng/iso-media.cjs')
const iso=process.argv[2],visible=process.argv.includes('--visible'),html=process.argv.find(x=>x.startsWith('--html='))
if(!iso)throw Error('Pass local Golden ISO')
;(async()=>{
 // All indexed evaluation voices really exist on this pressed-disc archive.
 const media=await openGoldenISO(await fs.openAsBlob(iso))
 for(let n=285;n<=349;n++)a.ok(await waveOK(await media.endingAssessmentVoice(n)),n)
 // Generate a terminal JSON entirely from ordinary campaign actions; no stat edits.
 let s=J.create('ReviewQA')
 for(let i=0;i<330&&!(s.age===18&&s.monthClosed);i++){
  if(s.phase==='announcement'){s=J.act(s,'continue');s=J.act(s,'skip')}
  s=J.act(s,'farm')
 }
 s=J.act(s,'adulthood')
 a.equal(s.ending.code,63)
 const saved=J.save(s), expected=[287,294,296,306]
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const url=pathToFileURL(html?path.resolve(html.slice(7)):path.resolve(__dirname,'Journey-QA.html')).href
  await p.goto(url)
  const dims=await p.evaluate(()=>[screen.width,devicePixelRatio,innerWidth])
  if(visible)a.ok(dims[0]*dims[1]>=3000&&dims[2]>=1200)
  else a.equal(dims[2],390)
  const read=async()=>{
   await p.locator('#discFile').setInputFiles(path.resolve(iso))
   await p.waitForFunction(()=>!!outfitDisc)
   await p.locator('#read').setInputFiles({name:'earned-ending.json',mimeType:'application/json',buffer:Buffer.from(saved)})
   await p.waitForFunction(()=>current?.phase==='ending'&&!document.querySelector('#endingAssessmentAudio')?.disabled)
  }
  await read()
  a.deepEqual(await p.evaluate(()=>endingReview.ids),expected)
  const press=sel=>p.locator(sel)[visible?'click':'tap']()
  await press('#sceneAudio')
  await p.waitForFunction(()=>wanted==='scene'&&music.src===scenePCM.G30&&!music.paused&&music.currentTime>0.04)
  await p.evaluate(()=>{
   voice.defaultPlaybackRate=4
   voice.playbackRate=4
   window.reviewCues=[]
   const btn=document.querySelector('#endingAssessmentAudio')
   new MutationObserver(records=>{
    for(const {type,attributeName} of records)if(type==='attributes'&&attributeName==='data-cue')
     window.reviewCues.push(Number(btn.dataset.cue))
   }).observe(btn,{attributes:true})
  })
  const button=p.locator('#endingAssessmentAudio')
  if(visible)await button.click();else await button.tap()
  await p.waitForFunction(()=>document.querySelector('#endingAssessmentAudio').dataset.cue==='287'&&!voice.paused&&voice.currentTime>0.04)
  a.ok(await p.evaluate(()=>music.paused))
  await press('#endingAssessmentAudio')
  await p.waitForFunction(()=>!endingReview.playing&&voice.paused&&!music.paused)
  await press('#endingAssessmentAudio')
  await p.waitForFunction(()=>endingReview.playing&&!voice.paused&&music.paused)
  await p.waitForFunction(()=>!!endingReview&&window.reviewCues.length===4&&!endingReview.playing,{}, {timeout:45000})
  a.deepEqual(await p.evaluate(()=>window.reviewCues),expected)
  await p.waitForFunction(()=>voice.paused&&!music.paused&&music.src===scenePCM.G30)
  a.equal(await p.evaluate(()=>Journey.save(current)),saved)
  await p.reload()
  await read()
  a.deepEqual(await p.evaluate(()=>endingReview.ids),expected)
  a.deepEqual(errors,[])
  console.log('65 locally read WAVs, '+(visible?'physical Edge 4K':'Edge 390px touch')+' earned assessment plays 4 in order, pauses/restores G30 and reloads unchanged')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
