'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass Golden ISO')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try {
  const p=await b.newPage({offline:true,viewport:{width:390,height:850},hasTouch:true})
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey.html')).href)
  await p.tap('#new')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>document.querySelector('#tracks').options.length===31)
  async function track(id){await p.waitForFunction(t=>sceneAudioStatus.textContent.endsWith(t)&&!music.paused&&music.currentTime>0.1,id)}
  await p.tap('#sceneAudio');await track('G07')
  await p.tap('#castle');await track('G09')
  await p.tap('#castle-guard')
  const state=await p.evaluate(()=>JSON.parse(localStorage.getItem('pm2-journey-v1')).state)
  assert.equal(state.guardRelationship,3)
  assert.equal(state.phase,'castle-guard')
  await p.tap('#back');await track('G07')
  await p.reload();await p.tap('#resume')
  assert.equal(await p.evaluate(()=>current.guardRelationship),3)
  assert.deepEqual(bad,[])
  console.log('Edge: enter castle, G09, guard +3, return G07 and read the same relationship')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
