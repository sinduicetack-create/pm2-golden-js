'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass Golden ISO')
;(async()=>{
 const quick=process.argv.includes('--quick')
 const visible=process.argv.includes('--visible'), b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}})
  const hit=id=>p.locator('#'+id)[visible?'click':'tap']()
  p.setDefaultTimeout(8000)
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.locator('#openingArt').waitFor()
  if(visible)assert(await p.evaluate(()=>screen.width*devicePixelRatio>=3000))
  const image=()=>p.evaluate(()=>{
   const c=document.getElementById('openingCanvas'),bytes=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   const colors=new Set();let hash=2166136261
   for(let i=0;i<bytes.length;i+=4){
    const px=(bytes[i]<<16)+(bytes[i+1]<<8)+bytes[i+2];colors.add(px);hash=Math.imul(hash^px,16777619)>>>0
   }
   return {width:c.width,height:c.height,colors:colors.size,hash}
  })
  await p.waitForFunction(()=>!!openingScene?.finale)
  const patternCoverage=await p.evaluate(()=>openingScene.finale.brushes?.map(rows=>
   rows.reduce((sum,row)=>sum+Array.from({length:8},(_,bit)=>1-((row>>bit)&1)).reduce((a,b)=>a+b),0)))
  assert.equal(patternCoverage?.length,20)
  assert.equal(patternCoverage[0],1)
  assert.equal(patternCoverage.at(-1),64)
  assert(patternCoverage.every((n,i)=>!i||n>=patternCoverage[i-1]))
  const title=await image()
  assert.deepEqual([title.width,title.height],[640,480]);assert(title.colors>1)
  await hit('openingMusic')
  await p.waitForFunction(()=>!music.paused&&music.currentTime>0.1&&music.src===scenePCM.G01)
  const hashes=new Set([title.hash])
  for(let i=1;i<=10;i++){
   await hit('openingNext')
   await p.waitForFunction(i=>openingIndex===i,i)
   const f=await image();assert(f.colors>1);hashes.add(f.hash)
   if(i===9)assert.deepEqual([f.width,f.height],[384,1224])
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  assert.equal(hashes.size,11)
  await hit('openingPrev');await p.waitForFunction(()=>openingIndex===9)
  await hit('openingScroll')
  await p.waitForFunction(()=>music.src===scenePCM.G02&&!music.paused&&music.currentTime>0)
  await hit('openingScroll')
  await p.waitForFunction(()=>openingIndex===0&&music.paused)
  assert.equal((await image()).hash,title.hash)
  await hit('openingScroll')
  if(!quick){
  const samples=await p.evaluate(()=>new Promise(resolve=>{
   const start=performance.now(),seen=[],pages=[]
   const check=()=>{
    if(!scrollRun){resolve([seen,performance.now()-start,pages]);return}
    if(scrollRun.page===pages.length){
     const ctx=document.querySelector('#openingCanvas').getContext('2d')
     // Dialogue box covers y=304..415. Compare the unobscured rows and the face separately.
     const page=scrollRun.page,royal=page>=16&&page<29,star=page>=30,story=page>=38,guardian=page>=43,finale=page>=58
     const dialogue=!finale&&(guardian?page>=44&&page<=55:royal?page>=17&&page<=25:page>=8&&page<=12)
     const data=ctx.getImageData(0,40,640,dialogue?264:300).data
     const asset=finale?openingScene.finale:guardian?openingScene.guardian:story?openingScene.story:star?openingScene.star:royal?openingScene.royal:page>=4?openingScene.next:openingScene
     const face=royal?(page===22||page===23?asset.minister:asset.king):asset.face
     const digits=openingScene.date.image.data
     const digit=(x,n)=>ctx.getImageData(x,210,64,50).data.every((v,i)=>v===digits[((50+Math.floor(i/256))*640+n*64)*4+(i%256)])
     const finalPixels=()=>{
      const full=ctx.getImageData(0,0,640,480).data
      return full.every((v,i)=>{
       const row=Math.floor(i/2560),x=Math.floor(i/4)%640
       if(page===81&&row>=280&&row<304&&x>=60)return true // browser font is an approximation
       const brush=asset.brushes[page-60]
       const reveal=page>=80||page>=60&&!(brush[row%8]&(1<<(7-x%8)))
       if(reveal&&row<218&&x<448&&asset.layer.data[(i&~3)+3])return v===(i%4===3?255:asset.layer.data[i])
       if(page>=59&&row>=40&&row<440)return v===asset.image.data[i-40*2560]
       return v===(i%4===3?255:0)
      })
     }
     const ok=finale?finalPixels():page===29?digit(368,1)&&digit(476,2):
       (page===27||page===28||page>=38&&page<=40||guardian&&(page<48||page>55)?data.every((v,i)=>v===(i%4===3?255:0)):data.every((v,i)=>v===asset.image.data[i]))&&
       (!dialogue||ctx.getImageData(40,308,96,face.height).data.every((v,i)=>v===face.data[i]))
     const cap=document.querySelector('#openingCaption').textContent
     pages.push([scrollRun.page,Math.floor((scrollRun.elapsed-45024)/16),ok,
      page===29?music.paused:star?music.src===scenePCM.G03&&(page===30||!music.paused):music.src===scenePCM.G02&&!music.paused,cap.length,cap.includes('�')||cap.includes('%s'),music.currentTime])
    }
    const y=scrollRun.y
    if(y>=(seen.length===0?0:seen.length===1?468:936)&&seen.length<3){
     const c=document.querySelector('#openingCanvas'),ctx=c.getContext('2d')
     const data=ctx.getImageData(128,96,384,288).data
     const ok=data.every((v,i)=>v===scrollPicture.data[y*384*4+i])
     seen.push([y,ok,c.width,c.height,music.src===scenePCM.G02])
    }
    requestAnimationFrame(check)
   }
   check()
  }))
  console.log(samples)
  assert.equal(samples[0].length,3)
  for(const [y,...actual] of samples[0]){
   assert.equal(y%2,0);assert.deepEqual(actual,[true,640,480,true])
  }
  assert.equal(samples[0][2][0],936)
  assert(samples[1]>=192864&&samples[1]<203000)
  assert.equal(samples[2].length,82)
  for(const [page,tick,ok,sound,len,broken,time] of samples[2]){
   assert(ok&&sound&&len>5&&!broken,JSON.stringify([page,tick,ok,sound,len,broken]))
   if(page>=43)assert(time>10&&time>=samples[2][page-1][6])
   assert(Math.abs(tick-[0,60,270,540,780,840,1110,1350,1380,1560,1590,1770,1800,2040,2100,2370,...[0,60,240,270,570,600,630,930,960,1260,1380,1410,1440].map(x=>2670+x),4410,...[0,60,300,360,600,660,900,960].map(x=>4530+x),...[0,10,250,310,430].map(x=>5730+x),...[0,30,270,300,600,690,930,960,1200,1230,1470,1500,1800,1920,1980].map(x=>6400+x),...[0,60,...Array.from({length:20},(_,i)=>180+i*10),380,440].map(x=>8620+x)][page])<10)
  }
  await p.waitForFunction(()=>openingIndex===0&&music.paused&&!document.querySelector('#openingNext').disabled)
  assert.equal((await image()).hash,title.hash)
  await hit('openingScroll')
  }
  const pauseAt=await p.evaluate(()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:true})
   document.dispatchEvent(new Event('visibilitychange'))
   window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))
   return scrollRun.elapsed
  })
  await new Promise(resolve=>setTimeout(resolve,500))
  assert(await p.evaluate(t=>scrollRun.elapsed===t&&music.paused&&pageAway,pauseAt))
  await p.evaluate(()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:false})
   window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))
   delete document.hidden
  })
  await p.waitForFunction(t=>scrollRun.elapsed>t+50&&!music.paused&&music.src===scenePCM.G02,pauseAt)
  assert(await p.evaluate(t=>scrollRun.elapsed<t+400,pauseAt))
  await p.evaluate(()=>{scrollRun.elapsed=94500})
  await p.waitForFunction(()=>scrollRun?.page===19)
  await hit('openingScroll')
  await p.waitForFunction(()=>!scrollRun&&music.paused)
  // A denial at the automatic source switch leaves a trusted tap to recover.
  await p.evaluate(()=>{
   const play=music.play.bind(music);let once=true
   music.play=()=>{if(once&&music.src===scenePCM.G03){once=false;return Promise.reject(new DOMException('Gesture required','NotAllowedError'))}return play()}
  })
  await hit('openingScroll')
  await p.evaluate(()=>{scrollRun.elapsed=115590;scrollRun.y=936})
  await p.waitForFunction(()=>scrollRun?.silent&&music.paused)
  await p.evaluate(()=>{scrollRun.elapsed=117510})
  await p.waitForFunction(()=>scrollRun?.needsGesture)
  await p.locator('#openingSkipBlocked').waitFor()
  await hit('openingScroll')
  await p.waitForFunction(()=>!scrollRun?.needsGesture&&!music.paused&&music.src===scenePCM.G03&&music.currentTime>0.05)
  await hit('openingScroll')
  await p.waitForFunction(()=>!scrollRun&&music.paused)
  // Refused media still lets players watch the original finale without sound.
  await p.evaluate(()=>{
   window.openingMediaAttempts=0
   window.openingNativePlay=music.play
   music.play=()=>{openingMediaAttempts++;return Promise.reject(new DOMException('Decode unavailable','NotSupportedError'))}
  })
  await hit('openingScroll');await p.locator('#openingSilent').waitFor()
  assert.equal(await p.evaluate(()=>scrollRun.elapsed),0)
  await hit('openingSilent')
  await p.waitForFunction(()=>scrollRun.elapsed>50&&music.paused)
  await p.evaluate(()=>{scrollRun.y=936;scrollRun.elapsed=45024+(8620+70)*16})
  await p.waitForFunction(()=>scrollRun?.page===59)
  const o007=await image()
  await p.evaluate(()=>{scrollRun.elapsed=45024+(8620+180)*16})
  await p.waitForFunction(()=>scrollRun?.page===60)
  const firstBrush=await image()
  assert.notEqual(firstBrush.hash,o007.hash)
  await p.evaluate(()=>{scrollRun.elapsed=45024+(8620+385)*16})
  await p.waitForFunction(()=>scrollRun?.page===80)
  const o008=await image()
  assert.notEqual(o008.hash,firstBrush.hash)
  await p.evaluate(()=>{scrollRun.elapsed=45024+(8620+445)*16})
  await p.waitForFunction(()=>scrollRun?.page===81)
  assert.notEqual((await image()).hash,o008.hash)
  assert.equal(await p.evaluate(()=>openingMediaAttempts),1)
  assert(await p.locator('#openingSilent').isHidden())
  await p.evaluate(()=>{scrollRun.elapsed=45024+9250*16;music.play=openingNativePlay})
  await p.waitForFunction(()=>!scrollRun&&openingIndex===0&&music.paused&&!document.querySelector('#openingNext').disabled)
  assert.equal((await image()).hash,title.hash)
  const originalStory=await p.evaluateHandle(()=>openingScene)
  if(await p.locator('#discTools').getAttribute('open')===null)await p.locator('#discTools summary')[visible?'click':'tap']()
  await hit('discReload')
  await p.waitForFunction(old=>openingScene!==old&&!!openingScene?.finale&&!document.querySelector('#openingScroll').hidden,originalStory)
  await originalStory.dispose()
  await hit('openingScroll')
  await hit('new');assert(await p.evaluate(()=>music.paused&&current.phase==='plan'))
  await hit('sceneAudio')
  await p.waitForFunction(()=>!music.paused&&music.currentTime>0.1&&music.src===scenePCM.G07)
  // Pretend an ISO slice containing a brush becomes unreadable. The same file
  // can still render O007, the unanimated O008, and the title card.
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await p.evaluate(()=>{
   const slice=Blob.prototype.slice
   Blob.prototype.slice=function(...args){
    const part=slice.apply(this,args)
    if(part.size===80)part.arrayBuffer=()=>Promise.reject(new DOMException('File read failed','NotFoundError'))
    return part
   }
  })
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>openingScene?.finale&&!document.querySelector('#openingScroll').hidden)
  assert.equal(await p.evaluate(()=>openingScene.finale.brushes),null)
  await hit('openingScroll')
  await p.evaluate(()=>{scrollRun.y=936;scrollRun.elapsed=45024+(8620+185)*16})
  await p.waitForFunction(()=>scrollRun?.page===60)
  assert.equal((await image()).hash,o008.hash)
  await p.evaluate(()=>{scrollRun.elapsed=45024+9050*16})
  await p.waitForFunction(()=>!scrollRun&&openingIndex===0&&music.paused)
  for(let n=0;n<20&&(await image()).hash!==title.hash;n++)await p.waitForTimeout(40)
  assert.equal((await image()).hash,title.hash)
  assert.deepEqual(bad,[])
  console.log('Edge: original title, ten distinct stills, G01, blocked OP -> silent O007/O008 -> title, new game -> G07; offline')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
