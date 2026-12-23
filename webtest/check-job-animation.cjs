'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass the original Golden PM1+2 ISO')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  for(const [job,steps] of Object.entries({nursery:['0','2',null,'4'],farm:['2',null,null,'0',null,'4'],church:['0',null,'1',null,null,'2']})){
   const p=await browser.newPage({offline:true,viewport:{width:390,height:850},hasTouch:true})
   const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
   await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
   await p.tap('#new')
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
   await p.locator('#wardrobeArt').waitFor()
   const signatures=new Set()
   for(const expected of steps){
    await p.locator('#period0').selectOption(job)
    const direct=p.locator('#'+job)
    if(await direct.count())await direct.tap()
    else {
     // Church is only in the bulk scheduler. Earn and close preceding one-period
     // actions via the same game state transition, then inspect the chosen action.
     await p.evaluate(kind=>takeAction(current,kind),job)
    }
    assert.equal(await p.locator('#error').innerText(),'')
    if(expected===null)continue
    await p.waitForFunction(([id,value])=>{
     const a=document.getElementById('activityAnimation'),c=document.getElementById('activityCanvas')
     return !a.hidden&&a.dataset.activity===id&&a.dataset.variant===value&&c.dataset.frame==='4'
    },[job,expected])
    const pixels=await p.locator('#activityCanvas').evaluate(c=>{
     const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
     let hash=1
     for(const x of d)hash=(31*hash+x)|0
     return hash
    })
    signatures.add(pixels)
   }
   assert(signatures.size>=2,job)
   assert.deepEqual(bad,[])
   console.log(job,'Edge observed outcome-specific original frames',steps.filter(x=>x!==null))
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
