'use strict'
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const url=require('url').pathToFileURL(require('path').resolve(__dirname,'Journey.html')).href
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:false,args:['--start-maximized']})
 try{
 const p=await b.newPage({offline:true,viewport:null})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(3500)
 await p.goto(url);await p.click('#new')
 console.log('physical screen',await p.evaluate(()=>[screen.width*devicePixelRatio,screen.height*devicePixelRatio]))
 const disc=async()=>{
  await p.locator('#discFile').setInputFiles(require('path').resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
 }
 for(let i=1;i<=97;i++){
  if(await p.locator('#continue').count()){await p.click('#continue');await p.click('#skip')}
  for(let k=0;k<3;k++)await p.selectOption('#period'+k,i===1&&k===0?'combat':'free');await p.click('#confirm')
  assert.equal(await p.innerText('#error'),'')
  if(i%12===0){
   await p.reload();await p.click('#resume')
   const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('pm2-journey-v1')).state)
   assert.equal(s.months,i);assert.equal(s.annual,i/12)
   console.log(s.date.year,s.age,s.gold,s.seed)
   if(i===96)assert.equal(s.age,17)
  }
 }
 const pre=await p.evaluate(()=>localStorage.getItem('pm2-journey-v1'))
 await disc();await p.click('#adulthood')
 await p.waitForSelector('#careerFace[data-asset=F031]')
 const scene=await p.innerText('#event');assert(scene.length>60&&!scene.includes('%s'))
 assert(await p.evaluate(()=>new Set(document.querySelector('#careerFace').getContext('2d').getImageData(0,0,32,32).data).size>4))
 assert.match(await p.innerText('#event'),/職業代碼 38/)
 assert.equal(await p.locator('#confirm').count(),0)
 const saved=await p.evaluate(()=>localStorage.getItem('pm2-journey-v1'))
 assert.equal(JSON.parse(saved).state.gold,JSON.parse(pre).state.gold)
 const downloadPromise=p.waitForEvent('download')
 await p.click('#save')
 const download=await downloadPromise
 await p.reload();await p.click('#resume')
 assert.match(await p.innerText('#event'),/職業代碼 38/)
 await p.locator('#read').setInputFiles(await download.path())
 assert.equal(await p.innerText('#error'),'')
 assert.equal(await p.evaluate(()=>localStorage.getItem('pm2-journey-v1')),saved)
 await disc();await p.waitForSelector('#careerFace[data-asset=F031]');assert.equal(await p.innerText('#event'),scene)
 console.log('1218/1/31 occupation 38, JSON export/import and browser resume pass')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
