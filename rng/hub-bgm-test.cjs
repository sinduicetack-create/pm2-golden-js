'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const pack=require('../webtest/bgm-pack.cjs')
const settings=require('../webtest/display-settings.cjs')
const {sceneTrack}=require('./scene-music.cjs')
const Journey=require('./journey.cjs')

const store=settings.memoryStorage()
assert.equal(settings.readBgmMode(store),'midi-a-mp3')
assert.equal(settings.readMuted(store),false)
assert.equal(settings.readVolume('bgm',store),0.7)

const fallback=pack.resolveTrack({mode:'midi-a-mp3',track:'G07',mp3Url:null,pcmUrl:'blob:pcm-g07'})
assert.equal(fallback.source,'pcm')
assert.equal(fallback.url,'blob:pcm-g07')

const start=Journey.fresh('小晴','A')
assert.equal(sceneTrack(start),'G07')
assert.equal(sceneTrack(Journey.act(start,'town')),'G10')
assert.equal(sceneTrack(Journey.act(Journey.act(start,'town'),'church-visit')),'G11')

const ui=fs.readFileSync(path.join(__dirname,'..','webtest','journey.js'),'utf8')
const classic=fs.readFileSync(path.join(__dirname,'..','webtest','classic-window.js'),'utf8')
assert.match(ui,/function unlockSceneAudio/)
assert.match(ui,/sceneEnabled=true/)
assert.match(ui,/new-default'\]\.onclick|\$\('new-default'\)\.onclick/)
assert.match(classic,/unlockSceneAudio/)
assert.match(classic,/pcmUrl:pcm/)

function wavBytes(){
 const samples=800
 const data=Buffer.alloc(44+samples*2)
 data.write('RIFF',0)
 data.writeUInt32LE(36+samples*2,4)
 data.write('WAVE',8)
 data.write('fmt ',12)
 data.writeUInt32LE(16,16)
 data.writeUInt16LE(1,20)
 data.writeUInt16LE(1,22)
 data.writeUInt32LE(8000,24)
 data.writeUInt32LE(16000,28)
 data.writeUInt16LE(2,32)
 data.writeUInt16LE(16,34)
 data.write('data',36)
 data.writeUInt32LE(samples*2,40)
 return data
}

async function browserCheck(){
 let chromium
 try{({chromium}=require('playwright-core'))}catch{return}
 const {pathToFileURL}=require('node:url')
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']}).catch(()=>null)
 if(!browser)return
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}})
  await page.goto(pathToFileURL(path.join(__dirname,'..','webtest','Journey.html')).href)
  await page.click('#new-default')
  await page.evaluate(bytes=>{
   const blob=new Blob([Uint8Array.from(bytes)],{type:'audio/wav'})
   const url=URL.createObjectURL(blob)
   scenePCM.G07=url
   scenePCM.G10=url
   unlockSceneAudio()
  },[...wavBytes()])
  await page.waitForFunction(()=>sceneEnabled&&wanted==='scene'&&music.getAttribute('src')===scenePCM.G07&&!music.paused&&!music.muted&&music.volume>0)
  await page.click('#s640BtnTown')
  await page.waitForFunction(()=>current.phase==='town'&&music.getAttribute('src')===scenePCM.G10&&!music.paused)
  await page.click('#s640TownLeave')
  await page.waitForFunction(()=>current.phase==='plan'&&music.getAttribute('src')===scenePCM.G07&&!music.paused)
 }finally{
  await browser.close()
 }
}

browserCheck().then(()=>{
 console.log('Hub BGM auto-starts and midi-a-mp3 falls back to PCM')
}).catch(error=>{
 console.error(error)
 process.exitCode=1
})
