'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
if(!process.argv[2])throw Error('Pass the original ISO path')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try {
  const url=pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href
  for(const [initial,expected] of [[2,'sick'],[8,'delinquent'],[26,'standing']]){
   const ctx=await b.newContext({offline:true,hasTouch:true,viewport:{width:390,height:850}})
   const p=await ctx.newPage()
   const failures=[];p.on('pageerror',e=>failures.push(e.message))
   await p.goto(url);await p.tap('#new')
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
   await p.locator('#wardrobeArt').waitFor()
   if(expected==='sick')await p.tap('#sceneAudio')
   assert.equal(await p.locator('#outfitCanvas').getAttribute('data-body'),'medium')
   const months=initial+(expected==='standing'?0:2)
   for(let i=0;i<months;i++){
    if(await p.locator('#continue').count()){await p.tap('#continue');await p.tap('#skip')}
    const plan=i<initial?['farm','free','free']:['nursery','nursery','nursery']
    for(let k=0;k<plan.length;k++)await p.selectOption('#period'+k,plan[k])
    await p.tap('#confirm')
    assert.equal(await p.locator('#error').innerText(),'')
   }
   await p.waitForFunction(pose=>document.querySelector('#outfitCanvas').dataset.pose===pose&&
    !document.querySelector('#wardrobeArt').hidden,expected)
   if(expected==='sick')await p.waitForFunction(()=>sceneAudioStatus.textContent.endsWith('G08')&&!music.paused&&music.currentTime>0.1)
   if(expected==='standing')assert.equal(await p.locator('#outfitCanvas').getAttribute('data-body'),'heavy')
   assert.deepEqual(failures,[])
   console.log(expected,await p.locator('#outfitCaption').innerText(),(await p.locator('#info').innerText()).split('\n').at(-2))
   await ctx.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
