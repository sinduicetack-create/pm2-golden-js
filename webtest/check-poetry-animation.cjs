'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass the original Golden PM1+2 ISO')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const samples=[]
  for(const failure of [false,true]){
   const p=await browser.newPage({offline:true,viewport:{width:390,height:850},hasTouch:true})
   const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
   await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
   await p.tap('#new')
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
   await p.locator('#wardrobeArt').waitFor()
   if(failure){await p.tap('#farm');await p.tap('#farm')}
   await p.tap("#town");await p.tap("#back")
   await p.evaluate(()=>{
    const c=document.querySelector('#activityCanvas')
    window.poetryFrames=[]
    new MutationObserver(()=>{
     const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
     let sig=1
     for(let i=0;i<data.length;i+=4)sig=(Math.imul(sig,31)+data[i]+3*data[i+1]+5*data[i+2])|0
     window.poetryFrames.push([+c.dataset.frame,sig])
    }).observe(c,{attributes:true,attributeFilter:['data-frame']})
   })
   await p.locator('#period0').selectOption('poetry')
   await p.tap('#confirm')
   assert.equal(await p.locator('#error').innerText(),'')
   await p.waitForFunction(()=>poetryFrames.length===5)
   const f=await p.evaluate(()=>poetryFrames)
   assert.deepEqual(f.map(x=>x[0]),[0,1,2,3,4])
   assert.equal(await p.locator('#activityAnimation').getAttribute('data-activity'),'poetry')
   assert.equal(await p.locator('#activityAnimation').getAttribute('data-variant'),failure?'1':'0')
   assert.deepEqual(bad,[])
   samples.push(f.map(x=>x[1]))
   await p.close()
  }
  assert.notDeepEqual(samples[0],samples[1])
  console.log('Edge: native poetry success/failure select and render different original animation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
