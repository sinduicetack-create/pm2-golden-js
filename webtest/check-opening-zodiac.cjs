'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}})
  const hit=id=>p.locator('#'+id)[visible?'click':'tap']()
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  const load=async()=>{
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
   await p.waitForFunction(()=>openingScene?.guardians?.size===10&&!!openingScene?.finale)
  }
  await load()
  const cases=[[1,2,6,1],[1,20,7,2],[2,19,8,1],[3,21,2,3],[4,20,5,2],[5,21,3,2],
   [6,22,1,2],[7,23,0,1],[10,24,9,1],[11,23,4,3],[12,31,6,1]]
  const faces=new Set()
  for(const [month,day,planet,style] of cases){
   await p.selectOption('#openingMonth',String(month));await p.selectOption('#openingDay',String(day))
   await hit('openingScroll')
   a.ok(await p.locator('#openingDay').isDisabled())
   await p.evaluate(()=>{scrollRun.elapsed=115590;scrollRun.y=936})
   await p.waitForFunction(()=>scrollRun?.page===29&&music.paused)
   a.ok(await p.evaluate(([month,day])=>{
    const ctx=document.querySelector('#openingCanvas').getContext('2d'),data=openingScene.date.image.data
    function matches(x,sy,w,v){
     return ctx.getImageData(x,210,w,50).data.every((n,i)=>n===data[((sy+Math.floor(i/(w*4)))*640+v*w)*4+i%(w*4)])
    }
    function number(x,n){return n<10?matches(x,50,64,n):matches(x,100,32,Math.floor(n/10))&&matches(x+32,100,32,n%10)}
    return number(368,month)&&number(476,day)
   },[month,day]))
   await p.evaluate(()=>{scrollRun.elapsed=45024+(6400+275)*16})
   await p.waitForFunction(()=>scrollRun?.page===45&&music.src===scenePCM.G03)
   const result=await p.evaluate(async()=>{
    const {birth}=scrollRun,g=openingScene.guardian,name=await outfitDisc.fatherTalkLine({segment:124,text:birth.name})
    const c=document.querySelector('#openingCanvas'),r=c.getContext('2d').getImageData(40,308,96,140).data
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',r))
    return [birth.planet,birth.style,g.face.data.every((x,i)=>x===r[i]),openingCaption.textContent.includes(name),
     Array.from(hash).join(','),document.documentElement.scrollWidth<=innerWidth]
   })
   a.deepEqual(result.slice(0,4),[planet,style,true,true]);a.ok(result[5]);faces.add(result[4])
   if(await p.locator('#openingSkipBlocked').isVisible())await hit('openingSkipBlocked')
   else await hit('openingScroll')
   await p.waitForFunction(()=>!scrollRun&&music.paused&&openingIndex===0)
   a.ok(await p.locator('#openingDay').isEnabled())
  }
  a.equal(faces.size,10)
  await p.selectOption('#openingMonth','2');a.equal(await p.locator('#openingDay').locator('option').count(),29)
  if(await p.locator('#discTools').getAttribute('open')===null)await p.locator('#discTools summary').click()
  const prior=await p.evaluateHandle(()=>openingScene)
  await hit('discReload')
  await p.waitForFunction(o=>openingScene!==o&&openingScene?.guardians?.size===10&&!!openingScene?.finale,prior)
  await prior.dispose()
  await hit('new')
  a.deepEqual(await p.evaluate(()=>[current.birth.month,current.birth.day,current.planet]),[1,2,6])
  await hit('sceneAudio');await p.waitForFunction(()=>!music.paused&&music.src===scenePCM.G07)
  a.deepEqual(errors,[])
  console.log('Edge: 11 birthdays, 10 original portraits, 3 guardian scripts, exact O010 digits, G03, disc reload and unchanged campaign start.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
