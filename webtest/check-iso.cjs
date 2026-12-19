'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
if(!process.argv[2])throw Error('Read-only path to Golden PM1+2 ISO required')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  const p=await b.newPage({offline:true,viewport:{width:820,height:950},hasTouch:true})
  const url=pathToFileURL(path.resolve(__dirname,'Journey.html')).href
  const bad=[]
  p.on('pageerror',e=>bad.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  p.setDefaultTimeout(7000)
  await p.goto(url);await p.tap('#new');await p.locator('#discTools summary').tap()
  await p.evaluate(()=>{
   const raw=Blob.prototype.arrayBuffer
   window.readSizes=[]
   Blob.prototype.arrayBuffer=function(){window.readSizes.push(this.size);return raw.call(this)}
  })
  const file=p.locator('#discFile')
  await file.setInputFiles({name:'bad.iso',mimeType:'application/octet-stream',buffer:Buffer.alloc(17*2048)})
  await p.waitForFunction(()=>document.querySelector('#discStatus').textContent.includes('ISO 9660'))
  await file.setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>document.querySelector('#discStatus').textContent.includes('G07 配樂可試播'))
  assert.match(await p.locator('#discStatus').innerText(),/T001 語音不是可播放/)
  assert.deepEqual(await p.locator('#discPortrait').evaluate(c=>{
   return [c.width,c.height,c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v!==0&&v!==255)]
  }),[96,104,true])
  const reads=await p.evaluate(()=>window.readSizes)
  assert(Math.max(...reads)<=262144)
  assert(reads.reduce((a,b)=>a+b,0)<128000)
  await p.locator('#mediaTools summary').tap()
  await p.locator('#tracks').selectOption({label:'光碟 PCM · G07'})
  await p.tap('#play')
  await p.waitForFunction(()=>music.currentTime>0.1&&!music.paused)
  if(process.argv[3]){
   await p.locator('#files').setInputFiles(path.resolve(process.argv[3]))
   assert.equal(await p.locator('#tracks option').count(),1)
   await p.waitForFunction(()=>document.querySelector('#voices').length===1)
   await p.locator('#voices').selectOption({index:0})
   await p.tap('#play')
   await p.waitForFunction(()=>music.currentTime>0.1&&!music.paused)
   await p.tap('#say')
   await p.waitForFunction(()=>voice.currentTime>0&&music.paused)
   await p.waitForFunction(()=>voice.ended&&!music.paused)
  }
  await p.tap('#stop')
  assert(await p.evaluate(()=>music.paused))
  await p.tap('#sceneAudio')
  await p.waitForFunction(()=>music.currentTime>0.2&&!music.paused)
  assert.match(await p.locator('#sceneAudioStatus').innerText(),/PCM G07/)
  await p.tap('#town')
  assert(await p.evaluate(()=>music.paused))
  const pausedAt=await p.evaluate(()=>music.currentTime)
  await p.tap('#back')
  await p.waitForFunction(t=>!music.paused&&music.currentTime>=t,pausedAt)
  const a=await p.evaluate(async()=>{
   const c=new AudioContext(),sink=c.createMediaStreamDestination(),osc=c.createOscillator()
   await c.resume();osc.connect(sink);osc.start()
   const rec=new MediaRecorder(sink.stream,{mimeType:'audio/mp4;codecs=mp4a.40.2',audioBitsPerSecond:192000})
   const buffers=[]
   rec.ondataavailable=e=>buffers.push(e.data)
   await new Promise(r=>{rec.onstop=r;rec.start();setTimeout(()=>rec.stop(),650)})
   osc.stop();await c.close()
   return [...new Uint8Array(await new Blob(buffers).arrayBuffer())]
  })
  await p.locator('#sceneA').setInputFiles({name:'G07.m4a',mimeType:'audio/mp4',buffer:Buffer.from(a)})
  await p.waitForFunction(()=>document.querySelector('#sceneAudioStatus').textContent.includes('A 音色')&&music.currentTime>0.1&&!music.paused)
  await p.locator('#sceneA').setInputFiles({name:'G07.m4a',mimeType:'audio/mp4',buffer:Buffer.concat([Buffer.from('0000001866747970','hex'),Buffer.alloc(48)])})
  await p.waitForFunction(()=>document.querySelector('#sceneAStatus').textContent.includes('無法播放'))
  await p.waitForFunction(()=>document.querySelector('#sceneAudioStatus').textContent.includes('PCM G07')&&!music.paused)
  await p.tap('#sceneAudio')
  assert(await p.evaluate(()=>music.paused))
  await p.setViewportSize({width:390,height:820})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.tap('#confirm')
  assert.equal(await p.locator('#error').innerText(),'')
  assert(await p.locator('#discPortrait').isVisible())
  assert.deepEqual(bad,[])
  console.log('PASS original Golden ISO in browser: portrait 96x104, G07 playback, no network, bounded reads',reads.reduce((a,b)=>a+b,0))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
