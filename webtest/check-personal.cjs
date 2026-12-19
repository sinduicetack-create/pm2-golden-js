'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
if(!process.argv[2])throw Error('Pass the generated personal HTML path')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 let p
 try{
  p=await b.newPage({offline:true,viewport:{width:390,height:840},hasTouch:true})
  const bad=[];p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())});p.on('pageerror',e=>bad.push(e.message))
  await p.goto(pathToFileURL(path.resolve(process.argv[2])).href)
  await p.tap('#new')
  await p.locator('#wardrobeArt').waitFor()
  assert.equal(await p.locator('#outfitCanvas').getAttribute('data-outfit'),'43')
  await p.tap('#sceneAudio')
  await p.waitForFunction(()=>music.currentTime>0.1&&!music.paused)
  await p.tap('#farm')
  await p.waitForFunction(()=>document.querySelector('#activityCanvas').dataset.frame==='4')
  assert.equal(await p.locator('#activityAnimation').getAttribute('data-activity'),'farm')
  await p.tap('#town');await p.tap('#clothes');await p.tap('#buy44');await p.tap('#back');await p.tap('#back')
  await p.tap('#wardrobe');await p.tap('#wear44')
  await p.waitForFunction(()=>document.querySelector('#outfitCanvas').dataset.outfit==='44'&&!document.querySelector('#wardrobeArt').hidden)
  const pending=p.waitForEvent('download')
  await p.tap('#save');await (await pending).path()
  const before=await p.evaluate(()=>localStorage.getItem('pm2-journey-v1'))
  await p.reload();await p.tap('#resume')
  await p.waitForFunction(()=>document.querySelector('#outfitCanvas').dataset.outfit==='44'&&!document.querySelector('#wardrobeArt').hidden)
  assert.equal(await p.evaluate(()=>localStorage.getItem('pm2-journey-v1')),before)
  const checked=await p.evaluate(async()=>{
   const media=DiscMedia.openGoldenPack(JSON.parse(document.querySelector('#privateGoldenPack').textContent))
   const keys=[...document.querySelector('#activityPick').options].map(x=>x.value)
   const canvas=document.createElement('canvas')
   canvas.width=320;canvas.height=128
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   for(const key of keys){
    const clip=await media.activityAnimation(key)
    if(clip?.frames.length!==5)throw Error('Missing frames '+key)
    const sigs=new Set()
    for(const f of clip.frames){
     ctx.putImageData(new ImageData(f.rgba,320,128),0,0)
     let sum=1
     for(const x of ctx.getImageData(0,0,320,128).data)sum=(Math.imul(sum,31)+x)|0
     sigs.add(sum)
    }
    if(sigs.size<2)throw Error('No visible movement '+key)
   }
   return keys.length
  })
  assert.equal(checked,25)
  assert.deepEqual(bad,[])
  console.log('Personal HTML offline, no ISO chooser: music, animation, wardrobe, save and reload verified')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
