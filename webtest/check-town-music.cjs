'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass Golden ISO')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  const p=await b.newPage({offline:true,viewport:{width:390,height:850},hasTouch:true})
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey.html')).href)
  await p.tap('#new')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>document.querySelector('#tracks').options.length===31)
  await p.tap('#sceneAudio')
  async function track(id){
   await p.waitForFunction(t=>sceneAudioStatus.textContent.endsWith(t)&&!music.paused&&music.currentTime>0.1,id)
   return p.evaluate(()=>music.src)
  }
  await track('G07');await p.tap('#town')
  const town=await track('G10')
  await p.tap('#arms');assert.equal(await track('G10'),town)
  await p.tap('#back')
  await p.tap('#clothes');assert.equal(await track('G10'),town)
  await p.tap('#back');await p.tap('#church-visit')
  assert.notEqual(await track('G11'),town)
  await p.tap('#donate')
  assert.match(await p.locator('#date').textContent(),/400 G/)
  await track('G11')
  await p.tap('#back');assert.equal(await track('G10'),town)
  await p.tap('#back');await track('G07')
  assert.deepEqual(bad,[])
  console.log('Edge: home -> street -> shops -> church & donation -> street -> home')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
