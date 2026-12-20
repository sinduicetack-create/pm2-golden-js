'use strict'
const a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const routes=[['clothes',44,70,540,231,[44]],['meal',39,80,560,181,[]],['general',20,120,490,231,[20]]]
  for(const [i,[kind,id,paid,gold,stress,bag]] of routes.entries()){
   const p=await b.newPage({offline:true,viewport:visible?null:{width:mobile?390:1400,height:850},hasTouch:mobile})
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   const hit=id=>p.locator('[id="'+id+'"]')[mobile?'tap':'click']()
   const state=()=>p.evaluate(()=>current)
   const month=async job=>{
    for(const l of await p.locator('#planner select').all())await l.selectOption(job)
    await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
   }
   const reload=async()=>{
    const prior=await state();await p.reload();await hit('resume');a.deepEqual(await state(),prior)
   }
   await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
   if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
   for(const k of ['new','health-enable','allowance-outing-enable'])await hit(k)
   await month('farm');await month('farm')
   for(const k of ['father-talk','father-allowance','back','back'])await hit(k)
   a.ok((await state()).parentalAllowanceRebel)
   // Normal shop entrances change the next decision roll, not game stats.
   for(let j=0;j<i;j++)for(const k of ['town','restaurant','back','back'])await hit(k)
   await reload()
   await month('farm')
   const r=await state(),x=r.lastAllowanceOuting
   a.deepEqual([x.kind,x.id,x.paid,r.gold,r.stress,r.bag??[],r.allowanceOutings],[kind,id,paid,gold,stress,bag,1])
   if(kind==='general')a.equal(r.intelligence,25)
   a.deepEqual([r.date.month,r.log.slice(-3).map(e=>e.job)],[3,['farm','farm','farm']])
   a.match(await p.locator('#allowanceOutingReceipt').textContent(),new RegExp(paid+'G'))
   if(mobile)a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await reload();await month('free');await reload()
   a.deepEqual([(await state()).date.month,(await state()).allowanceOutings],[4,1])
   a.deepEqual(errors,[])
   await p.close()
  }
  console.log('Edge: actual rebel allowance, three shop routes, completed March plan, April persistence without a duplicate charge.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
