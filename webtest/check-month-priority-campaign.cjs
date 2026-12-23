'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:mobile?{width:390,height:850}:{width:1600,height:850}})
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  const hit=id=>mobile?p.tap('#'+id):p.click('#'+id)
  const state=()=>p.evaluate(()=>current)
  const plan=async row=>{
   for(const [i,job] of row.split(',').entries())await p.selectOption('#period'+i,job)
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  p.setDefaultTimeout(6000)
  await p.goto(pathToFileURL(path.join(__dirname,'Journey-QA.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  await hit('new');await hit('wardrobe');await hit('season-enable');await hit('back')
  for(const row of ['farm,farm,farm','farm,free,farm','farm,free,free','farm,farm,free','farm,farm,farm']){
   await plan(row)
   if((await state()).phase==='seasonal')await hit('season-continue')
  }
  await hit('daily-visitors-enable');await plan('farm,farm,farm')
  const heat=await state()
  a.deepEqual([heat.date.month,heat.phase,heat.pendingSeason.kind,heat.merchantVisits],[6,'seasonal','heat',undefined])
  a.ok(heat.gold>1000)
  await p.reload();await hit('resume');a.deepEqual(await state(),heat)
  await hit('season-continue');a.equal((await state()).phase,'plan')
  await plan('farm,farm,farm')
  const merchant=await state()
  a.deepEqual([merchant.date.month,merchant.phase,merchant.merchantVisits],[7,'visiting-merchant',1])
  a.equal(merchant.usedHeat,true)
  await p.reload();await hit('resume');a.deepEqual(await state(),merchant)
  await hit('merchant-leave');a.equal((await state()).phase,'plan')
  a.deepEqual(bad,[])
  console.log('Edge: naturally funded June heat takes precedence over merchant; July visit; exact reload at each prompt.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
