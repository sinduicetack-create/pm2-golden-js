'use strict'
const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass Golden ISO')
;(async()=>{
 const useWebKit=process.argv.includes('--webkit'), visible=process.argv.includes('--visible')
 const b=useWebKit?await webkit.launch({headless:!visible}):await chromium.launch({channel:'msedge',headless:!visible,args:['--autoplay-policy=user-gesture-required',...(visible?['--start-maximized']:[])]})
 try{
  const p=await b.newPage({offline:!useWebKit,viewport:visible&&!useWebKit?null:{width:390,height:850},hasTouch:true})
  p.setDefaultTimeout(8000)
  if(useWebKit)await p.route(/^https?:/,route=>route.abort())
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.addInitScript(()=>{
   window.voiceGestureCalls=[]
   window.allowVoiceReturn=false
   const play=HTMLMediaElement.prototype.play
   HTMLMediaElement.prototype.play=function(){
    if(typeof voice!=='undefined'&&this===voice&&document.getElementById('father-voice')){
     const tapped=window.event?.type==='click'&&window.event.target.id==='father-voice'&&window.event.isTrusted
     voiceGestureCalls.push(Boolean(tapped))
     if(!tapped&&!window.allowVoiceReturn)return Promise.reject(new DOMException('Gesture required','NotAllowedError'))
    }
    return play.call(this)
   }
  })
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  if(visible&&!useWebKit)assert(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  await p.tap('#new')
  const iso=p.locator('#discFile')
  await iso.setInputFiles({name:'not-a-disc.bin',mimeType:'application/octet-stream',buffer:Buffer.alloc(2048)})
  await p.waitForFunction(()=>discStatus.textContent.includes('ISO 9660'))
  await iso.setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>document.querySelector('#tracks').options.length===31).catch(async err=>{
   const diagnostic=await p.evaluate(()=>({disc:document.querySelector('#discStatus').textContent,media:document.querySelector('#assetStatus').textContent,tracks:document.querySelector('#tracks').options.length,ready:music.readyState,error:music.error?.code}));
   throw Error(JSON.stringify({diagnostic,pageErrors:bad}),{cause:err});
  })
  await p.tap('#sceneAudio')
  await p.waitForFunction(()=>!music.paused&&music.currentTime>0.1)
  await p.tap('#father-talk');await p.tap('#father-recent')
  await p.tap('#father-voice')
  await p.waitForFunction(()=>!voice.paused&&voice.currentTime>0.05&&!voice.error)
  assert.deepEqual(await p.evaluate(()=>voiceGestureCalls),[true])
  assert.equal(await p.evaluate(()=>music.paused),true)
  const leave=()=>p.evaluate(()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:true})
   document.dispatchEvent(new Event('visibilitychange'))
   window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))
   return [music.paused,voice.paused,voiceSuspended,pageAway]
  })
  const returnToPage=allow=>p.evaluate(allow=>{
   window.allowVoiceReturn=allow
   // Safari may expose the page again before pageshow.
   Object.defineProperty(document,'hidden',{configurable:true,value:false})
   document.dispatchEvent(new Event('visibilitychange'))
   const waiting=[music.paused,voice.paused,voiceSuspended,pageAway]
   window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))
   delete document.hidden
   return waiting
  },allow)
  assert.deepEqual(await leave(),[true,true,true,true])
  assert.deepEqual(await returnToPage(true),[true,true,true,true])
  await p.waitForFunction(()=>!voice.paused&&music.paused&&!voiceSuspended&&!pageAway)
  assert.deepEqual(await p.evaluate(()=>voiceGestureCalls),[true,false])
  assert.deepEqual(await leave(),[true,true,true,true])
  assert.deepEqual(await returnToPage(false),[true,true,true,true])
  await p.waitForFunction(()=>voice.paused&&music.paused&&!voiceSuspended&&!pageAway)
  assert.deepEqual(await p.evaluate(()=>voiceGestureCalls),[true,false,false])
  // The line stays available for a new trusted tap after denied auto-resume.
  await p.tap('#father-voice')
  await p.waitForFunction(()=>!voice.paused&&music.paused)
  assert.deepEqual(await p.evaluate(()=>voiceGestureCalls),[true,false,false,true])
  await p.tap('#back');await p.tap('#back')
  await p.waitForFunction(()=>voice.paused&&!voice.getAttribute('src')&&!music.paused)
  {
   const before=await p.evaluate(()=>music.currentTime)
   assert.deepEqual(await leave(),[true,true,false,true])
   assert.deepEqual(await returnToPage(false),[true,true,false,true])
   await p.waitForFunction(t=>!music.paused&&music.src===scenePCM.G07&&music.currentTime>=t,before)
  }
  const previous=await p.evaluate(()=>scenePCM.G07)
  const playingTime=await p.evaluate(()=>music.currentTime)
  await iso.setInputFiles({name:'invalid-replacement.bin',mimeType:'application/octet-stream',buffer:Buffer.alloc(4096)})
  await p.waitForFunction(()=>discStatus.textContent.includes('ISO 9660'))
  assert.deepEqual(await p.evaluate(t=>[
   !!outfitDisc, document.querySelector('#tracks').options.length, music.src===scenePCM.G07,
   !music.paused&&music.currentTime>=t
  ],playingTime),[true,31,true,true])
  assert.equal(await p.evaluate(()=>scenePCM.G07),previous)
  await p.tap('#father-talk');await p.tap('#father-recent');await p.tap('#father-voice')
  await p.waitForFunction(()=>!voice.paused&&voice.currentTime>0.05)
  await p.tap('#back');await p.tap('#back')
  await p.waitForFunction(()=>!music.paused&&music.src===scenePCM.G07)
  await iso.setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(old=>scenePCM.G07&&scenePCM.G07!==old,previous)
  const replacement=await p.evaluate(()=>scenePCM.G07)
  if(await p.locator('#discTools').getAttribute('open')===null)await p.locator('#discTools summary')['click']()
  await p.tap('#discReload')
  await p.waitForFunction(old=>scenePCM.G07&&scenePCM.G07!==old&&document.querySelector('#tracks').options.length===31,replacement)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  assert.deepEqual(bad,[])
  console.log((useWebKit?'Playwright WebKit':'Edge')+' touch: invalid image -> ISO -> same-stack voice -> dual lifecycle and denied recovery -> back/home music -> failed replacement preserves playback -> same-file reload; no network')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
