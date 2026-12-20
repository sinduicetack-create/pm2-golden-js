'use strict'
const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url'),J=require('../rng/journey.cjs')
const visible=process.argv.includes('--visible'),iso=process.argv[2]
if(!iso)throw Error('Pass the original Golden ISO')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await browser.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const hit=id=>p.locator('#'+id)[visible?'click':'tap']()
  const save=J.save(J.fresh('Tap','O'))
  await p.goto(pathToFileURL(path.join(__dirname,'Journey.html')).href)
  if(visible)assert.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  await p.locator('#discFile').setInputFiles(path.resolve(iso))
  await p.waitForFunction(()=>!!outfitDisc)
  await p.clock.install()
  await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1500)))
  const open=async()=>{
   await p.locator('#read').setInputFiles({name:'initial.json',mimeType:'application/json',buffer:Buffer.from(save)})
   await p.waitForFunction(()=>current?.phase==='plan')
   await hit('adventurePlan')
   await p.waitForFunction(()=>adventureLab?.paintedWalker&&!adventureLab.busy)
  }
  const foot=()=>p.evaluate(()=>Expedition.expeditionFoot(adventureLab.walker))
  const target=()=>p.evaluate(()=>{
   const s=adventureLab,w=s.paintedWalker
   for(let y=8;y<23;y++)for(let x=10;x<27;x++){
    const t={x:w.cameraX+x,y:w.cameraY+y}
    const path=Expedition.expeditionTapRoute(w,s.map.attributes,t)
    if(path?.length>=9&&s.map.attributes[t.y*s.map.width+t.x]!==7&&s.map.attributes[t.y*s.map.width+t.x+1]!==7)return t
   }
   throw Error('No ordinary visible route')
  })
  const point=async ({x,y})=>{
   const canvas=p.locator('#adventureCanvas')
   await canvas.scrollIntoViewIfNeeded()
   const box=await canvas.boundingBox()
   const at=await p.evaluate(()=>adventureLab.paintedWalker)
   const cx=box.x+(x-at.cameraX+0.5)*box.width/28,cy=box.y+(y-at.cameraY+0.5)*box.height/24
   if(visible)await p.mouse.click(cx,cy);else await p.touchscreen.tap(cx,cy)
  }
  await open()
  const first=await target()
  const timing=await p.evaluate(()=>adventureLab.clock.light)
  await point(first)
  await p.clock.runFor(4500)
  assert.deepEqual(await foot(),first)
  assert.equal(await p.locator('#tapWalkStatus').textContent(),'已到達指定地點。')
  assert.ok(await p.evaluate(t=>adventureLab.clock.light<t,timing))
  assert.equal(await p.evaluate(()=>Journey.save(current)),save)
  await open()
  const second=await target()
  await point(second)
  await p.clock.runFor(175)
  await hit('tapWalkStop')
  const stopped=await foot()
  await p.clock.runFor(1000)
  assert.deepEqual(await foot(),stopped)
  assert.notDeepEqual(stopped,second)
  await open()
  await point({x:1,y:62})
  await p.clock.runFor(1200)
  await p.locator('#westExit').waitFor()
  assert.equal(await p.evaluate(()=>adventureLab.tapWalk),null)
  assert.equal(await p.evaluate(()=>Journey.save(current)),save)
  assert.deepEqual(errors,[])
  console.log((visible?'4K mouse':'390px touch')+': tapped destination, native clock kept running, manual cancel, and original expedition exit stopped the route; no save changes.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
