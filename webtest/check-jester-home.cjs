'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try {
  const p=await b.newPage({offline:true,viewport:{width:390,height:850},hasTouch:true})
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await p.tap('#new');await p.tap('#confirm')
  // Controlled test only: the existing player does not yet provide a natural
  // conversation-skill route to create 21 successful knight audiences.
  for(let n=1;n<=3;n++){
   await p.evaluate(v=>{current.knightAudiences=v*7},n)
   await p.tap('#confirm')
   assert(await p.locator('#jester-continue').isVisible())
   assert.equal(await p.evaluate(()=>current.jesterHomeVisits),n)
   await p.tap('#jester-continue')
  }
  assert.deepEqual(await p.evaluate(()=>current.bag),[38])
  await p.tap('#castle')
  assert.equal(await p.locator('#castle-jester').count(),0)
  console.log('Edge controlled monthly thresholds: three events, royal harp and roster removal verified')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
