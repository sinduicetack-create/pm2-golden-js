'use strict'
const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const iso=process.argv[2],visible=process.argv.includes('--visible'),custom=process.argv.find(a=>a.startsWith('--html='))
if(!iso)throw Error('Pass Golden ISO')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850},reducedMotion:'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL(custom?path.resolve(custom.slice(7)):path.join(__dirname,'Journey-QA.html')).href)
  const hit=sel=>p.locator(sel)[visible?'click':'tap']()
  const dims=await p.evaluate(()=>[screen.width,devicePixelRatio,innerWidth])
  if(visible)assert.ok(dims[0]*dims[1]>=3000&&dims[2]>=1200)
  else assert.equal(dims[2],390)
  await hit('#new')
  await p.locator('#discFile').setInputFiles(path.resolve(iso))
  await p.waitForFunction(()=>!!outfitDisc)
  await hit('#sceneAudio')
  await hit('#adventureNorth')
  await p.waitForFunction(()=>adventureLab?.map&&!adventureLab.busy)
  // Isolated fixture: start nearby with the earlier blessing flag; validate actual
  // map movement, original cutscene cues and writes, not the earlier campaign route.
  await p.evaluate(async()=>{
   const s=adventureLab
   s.departure={...s.departure,guardianCleared:true,northBlessing:'sense'}
   s.map=await s.disc.adventureMap('RPGN3')
   s.walker={region:'RPGN3',area:6,cameraX:3,cameraY:12,column:14,row:20,facing:0}
   await paintAdventureLab(s)
  })
  await hit('[data-walk=north]')
  await p.waitForFunction(()=>document.querySelector('#northScene').open&&document.querySelector('#northScene').dataset.cue==='0')
  const clockAtDoor=await p.evaluate(()=>adventureLab.clock)
  await p.waitForTimeout(160)
  assert.deepEqual(await p.evaluate(()=>adventureLab.clock),clockAtDoor)
  assert.ok(await p.evaluate(()=>adventureLab.busy&&!adventureLab.encounter))
  assert.match(await p.getAttribute('#northSceneFace','data-asset'),/F167/)
  assert.ok((await p.textContent('#northSceneLine')).length>5)
  for(let i=1;i<=4;i++){
   await hit('#northSceneNext')
   await p.waitForFunction(n=>document.querySelector('#northScene').open&&document.querySelector('#northScene').dataset.cue===String(n),i)
  }
  assert.match(await p.getAttribute('#northSceneFace','data-asset'),/F029/)
  await hit('#northSceneNext')
  await p.waitForFunction(()=>!adventureLab.busy&&adventureLab.departure.northStairsSeen)
  await p.waitForFunction(()=>!!scenePCM.G14&&wanted==='scene'&&music.src===scenePCM.G14&&!music.paused&&music.currentTime>0.05)
  assert.equal(await p.getAttribute('#adventureCanvas','data-position'),'16,66')
  const expectedCamera=await p.evaluate(async()=>{
   const s=adventureLab
   s.walker={region:'RPGN3',area:6,cameraX:3,cameraY:70,column:13,row:21,facing:1}
   await paintAdventureLab(s)
   return Expedition.expeditionTerrainStep(s.walker,'south',s.map.attributes).state.cameraY+1
  })
  await hit('[data-walk=south]')
  await p.waitForFunction(()=>document.querySelector('#adventureCanvas').dataset.northSweep==='bridge')
  await p.waitForFunction(()=>document.querySelector('#northScene').open&&document.querySelector('#northScene').dataset.kind==='bridge')
  const clockAtBridge=await p.evaluate(()=>adventureLab.clock)
  await p.waitForTimeout(160)
  assert.deepEqual(await p.evaluate(()=>adventureLab.clock),clockAtBridge)
  assert.ok(await p.evaluate(()=>adventureLab.busy&&!adventureLab.encounter&&music.src===scenePCM.G14&&!music.paused))
  assert.ok((await p.textContent('#northSceneLine')).length>5)
  assert.match(await p.getAttribute('#northSceneFace','data-asset'),/F029/)
  await hit('#northSceneNext')
  await p.waitForFunction(()=>adventureLab.departure.northBridgeGone&&!adventureLab.busy)
  assert.equal(await p.evaluate(()=>adventureLab.walker.cameraY),expectedCamera)
  // A real paired wet CHIP on the selected ISO, with exact generated atlas pixels.
  const wet=await p.evaluate(async()=>{
   const s=adventureLab,disc=s.disc,map=await disc.adventureMap('RPGS')
   for(let y=24;y<map.height-24;y++)for(let x=28;x<map.width-28;x++){
    if(Expedition.southWaterFlag(map,x,y)!==-1)continue
    const w={region:'RPGS',area:3,cameraX:x-13,cameraY:y-12,column:13,row:10,facing:1}
    s.map=map;s.walker=w
    await paintAdventureLab(s)
    const frame=(await disc.adventureView(w.region,w.cameraX,w.cameraY,{...w,waterFrame:0},false,map)).rgba
    const next=(await disc.adventureView(w.region,w.cameraX,w.cameraY,{...w,waterFrame:1},false,map)).rgba
    const bg=(await disc.adventureView(w.region,w.cameraX,w.cameraY,null,false,map)).rgba
    const diff=(a,b,y0,y1)=>{let n=0;for(let yy=y0;yy<y1;yy++)for(let xx=208;xx<240;xx++){
     const i=4*(yy*448+xx);if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++
    }return n}
    return [document.querySelector('#adventureCanvas').dataset.water,diff(frame,next,208,224),diff(frame,bg,176,208)]
   }
  })
  assert.equal(wet[0],'true');assert.ok(wet[1]>0&&wet[2]>0,JSON.stringify(wet))
  assert.deepEqual(errors,[])
  console.log((visible?'Physical Edge 4K':'Edge 390px touch')+' proximity fixtures: native walking cues, Northern stages/flags, South wet frame pixels.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
