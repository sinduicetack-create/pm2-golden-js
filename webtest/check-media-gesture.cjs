'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass Golden ISO')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!process.argv.includes('--visible'),args:['--autoplay-policy=user-gesture-required']})
 try{
  const p=await b.newPage({offline:true,viewport:{width:390,height:850},hasTouch:true})
  p.setDefaultTimeout(8000)
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.addInitScript(()=>{
   window.voiceGestureCalls=[]
   const play=HTMLMediaElement.prototype.play
   HTMLMediaElement.prototype.play=function(){
    if(typeof voice!=='undefined'&&this===voice&&document.getElementById('father-voice')){
     const tapped=window.event?.type==='click'&&window.event.target.id==='father-voice'&&window.event.isTrusted
     voiceGestureCalls.push(Boolean(tapped))
     if(!tapped)return Promise.reject(new DOMException('Gesture required','NotAllowedError'))
    }
    return play.call(this)
   }
  })
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey.html')).href)
  await p.tap('#new')
  const iso=p.locator('#discFile')
  await iso.setInputFiles({name:'not-a-disc.bin',mimeType:'application/octet-stream',buffer:Buffer.alloc(2048)})
  await p.waitForFunction(()=>discStatus.textContent.includes('ISO 9660'))
  await iso.setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>document.querySelector('#tracks').options.length===31)
  await p.tap('#sceneAudio')
  await p.waitForFunction(()=>!music.paused&&music.currentTime>0.1)
  await p.tap('#father-talk');await p.tap('#father-recent')
  await p.tap('#father-voice')
  await p.waitForFunction(()=>!voice.paused&&voice.currentTime>0.05&&!voice.error)
  assert.deepEqual(await p.evaluate(()=>voiceGestureCalls),[true])
  assert.equal(await p.evaluate(()=>music.paused),true)
  await p.tap('#back');await p.tap('#back')
  await p.waitForFunction(()=>voice.paused&&!voice.getAttribute('src')&&!music.paused)
  await iso.setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>document.querySelector('#tracks').options.length===31)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  assert.deepEqual(bad,[])
  console.log('Edge touch: invalid image -> ISO -> same-stack voice -> back/home music -> same-file reselection; offline')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
