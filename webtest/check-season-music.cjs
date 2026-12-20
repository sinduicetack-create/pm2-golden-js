'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass Golden ISO or personal HTML')
const personal=/\.html$/i.test(process.argv[2])
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  const p=await b.newPage({offline:true,viewport:{width:390,height:850},hasTouch:true})
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.goto(pathToFileURL((personal?path.resolve(process.argv[2]):path.resolve(__dirname,'Journey-QA.html'))).href)
  await p.tap('#new')
  if(!personal)await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(isPersonal=>isPersonal?[4,6,7,8,10].includes(document.querySelector('#tracks').options.length):document.querySelector('#tracks').options.length===31,personal)
  await p.tap('#sceneAudio')
  const seen=[]
  const until=async id=>{
   await p.waitForFunction(t=>document.querySelector('#sceneAudioStatus').textContent.endsWith(t)
    &&!music.paused&&music.currentTime>0.1
    &&[...document.querySelector('#tracks').options].some(x=>x.label.endsWith(t)&&x.value===music.src),id)
   seen.push(id)
  }
  await until('G07')
  for(let month=1;month<=12;month++){
   await p.tap('#confirm')
   if(await p.locator('#continue').isVisible())await p.tap('#continue')
   if(await p.locator('#skip').isVisible()){
    assert(await p.evaluate(()=>music.paused))
    await p.tap('#skip')
   }
   console.log(month,await p.locator('#date').textContent(),await p.locator('#sceneAudioStatus').textContent(),await p.locator('#error').textContent())
   if([3,6,9,12].includes(month))await until({3:'G04',6:'G05',9:'G06',12:'G07'}[month])
  }
  await p.tap('#town')
  if(personal&&await p.locator('#tracks option').count()===4)assert(await p.evaluate(()=>music.paused))
  else await until('G10')
  await p.tap('#back')
  await until('G07')
  assert.deepEqual(bad,[])
  console.log('Edge full calendar and pause/resume:',seen.join(' -> '))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
