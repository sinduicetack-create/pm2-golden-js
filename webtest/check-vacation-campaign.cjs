'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:{width:mobile?390:1600,height:850}})
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  const hit=id=>mobile?p.tap('#'+id):p.click('#'+id)
  const snap=()=>p.evaluate(()=>current)
  const month=async()=>{
   for(const [i,id] of ['vacation-mountain','vacation-coast','free'].entries())await p.selectOption('#period'+i,id)
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await hit('new')
  for(const key of ['health-enable','care-enable','vacation-enable'])await hit(key)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  await month();let s=await snap()
  a.deepEqual([s.date.month,s.gold,s.vacations,s.sense],[1,270,2,23])
  await p.reload();await hit('resume');a.deepEqual(await snap(),s)
  await month();await month()
  s=await snap()
  a.deepEqual([s.date.month,s.gold,s.vacations],[3,10,4])
  a.deepEqual(s.log.slice(-3,-1).map(x=>[x.vacation.paid,x.delta]),[[false,0],[false,0]])
  a.match(await p.locator('#notes').textContent(),/旅費不足/)
  await p.reload();await hit('resume');a.deepEqual(await snap(),s)
  // Shop normally until the wallet holds exactly the trip price after monthly upkeep.
  await p.reload();await hit('new')
  for(const id of ['health-enable','care-enable','vacation-enable','town','clothes','buy44','buy45','back','market'])await hit(id)
  for(const id of [18,16,16]){
   await p.locator('[id="market-offer:'+id+'"]')[mobile?'tap':'click']()
   await hit('market-confirm')
  }
  await hit('back');await hit('back')
  a.equal((await snap()).gold,130)
  for(const [i,id] of ['vacation-coast','free','free'].entries())await p.selectOption('#period'+i,id)
  await hit('confirm')
  const exact=await snap()
  a.deepEqual([exact.gold,exact.vacations,exact.log.at(-3).vacation.paid,exact.log.at(-3).delta],[0,1,true,-100])
  await p.reload();await hit('resume');a.deepEqual(await snap(),exact)
  a.deepEqual(bad,[])
  console.log('Edge: winter travel, exact fare paid, and shortfall without deduction; exact reload across months.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
