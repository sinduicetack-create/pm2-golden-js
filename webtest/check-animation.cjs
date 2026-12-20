'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass original Golden PM1+2 ISO path')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  for(const reducedMotion of ['no-preference','reduce']){
   const p=await b.newPage({offline:true,reducedMotion,viewport:{width:390,height:900},hasTouch:true})
   const bad=[];p.on('pageerror',e=>bad.push(e.message))
   await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
   await p.tap('#new')
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
   await p.locator('#wardrobeArt').waitFor()
   await p.evaluate(()=>{
    const c=document.querySelector('#activityCanvas')
    window.framesSeen=[]
    new MutationObserver(()=>{
     const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
     let sig=1
     for(let i=0;i<data.length;i+=4)sig=(Math.imul(sig,31)+data[i]+3*data[i+1]+5*data[i+2])|0
     window.framesSeen.push([+c.dataset.frame,sig,performance.now()])
    }).observe(c,{attributes:true,attributeFilter:['data-frame']})
   })
   await p.tap('#science')
   assert.equal(await p.locator('#error').innerText(),'')
   if(reducedMotion==='reduce'){
    assert.equal(await p.locator('#activityAnimation').isVisible(),false)
   }else{
    await p.waitForFunction(()=>window.framesSeen.length===5)
    const f=await p.evaluate(()=>window.framesSeen)
    assert.deepEqual(f.map(x=>x[0]),[0,1,2,3,4])
    assert(new Set(f.map(x=>x[1])).size>=2)
    assert(f[4][2]-f[0][2]>=660)
    if(process.argv[3])await p.locator('#activityAnimation').screenshot({path:process.argv[3]})
    console.log('Five frames rendered:',f.map(x=>x[1]),Math.round(f[4][2]-f[0][2])+' ms')
   }
   await p.tap('#town')
   assert.equal(await p.locator('#activityAnimation').isVisible(),false)
   assert.deepEqual(bad,[])
   await p.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
