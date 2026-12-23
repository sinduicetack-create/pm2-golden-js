'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible')
 const browser=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await browser.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}})
  const hit=id=>p.locator('[id="'+id+'"]')[visible?'click':'tap']()
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  const snap=()=>p.evaluate(()=>current)
  async function plan(jobs){
   for(const [i,el] of (await p.locator('#planner select').all()).entries())await el.selectOption(jobs[i])
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  await hit('new')
  for(let i=0;i<6;i++)await plan(['farm','farm','free'])
  await hit('town');await hit('market')
  for(const [id,price,ds,dt,di] of [[18,120,5,0,0],[19,500,0,10,0],[20,120,0,0,8],[21,400,12,0,0],[16,30,0,0,0],[17,100,0,0,0]]){
   const start=await snap()
   await hit('market-offer:'+id);await hit('back')
   a.equal((await snap()).gold,start.gold)
   await hit('market-offer:'+id);await hit('market-confirm')
   const after=await snap()
   a.deepEqual([after.gold,after.sense,after.temperament,after.intelligence,after.stress,after.bag],
    [start.gold-price,start.sense+ds,start.temperament+dt,start.intelligence+di,id===18?Math.max(0,start.stress-40):start.stress,[...(start.bag??[]),id]])
  }
  await hit('back');await hit('back');await plan(['free','free','free'])
  const done=await snap();a.equal(done.date.month,7);a.equal(done.bag.length,6)
  await p.reload();await hit('resume');a.deepEqual(await snap(),done)
  a.deepEqual(bad,[])
  console.log('Six naturally funded general store goods, no effects on cancel, fatigue floor and exact cross-month replay.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
