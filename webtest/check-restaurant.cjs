'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:mobile?{width:390,height:850}:{width:1600,height:900}})
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const hit=id=>p.locator('[id="'+id+'"]')[mobile?'tap':'click']()
  const snap=()=>p.evaluate(()=>current)
  const rest=async()=>{
   for(const select of await p.locator('#planner select').all())await select.selectOption('farm')
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  const reload=async expected=>{
   await p.reload();await hit('resume');a.deepEqual(await snap(),expected)
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000))
  await hit('new');await rest()
  for(const [id,cost,relief,weight,stamina] of [[41,200,0,120,15],[40,120,30,30,0],[39,80,50,100,0]]){
   await hit('town');await hit('restaurant')
   const s=await snap()
   await hit('restaurant-order:'+id);await hit('back')
   a.deepEqual(await snap(),{...s,history:[...s.history,'restaurant-order:'+id,'back']})
   await hit('restaurant-order:'+id)
   await reload(await snap())
   await hit('restaurant-confirm')
   const r=await snap()
   a.deepEqual([r.date,r.bag,r.gold,r.stress,r.mealWeightDelta,r.stamina],
    [s.date,s.bag,s.gold-cost,Math.max(0,s.stress-relief),(s.mealWeightDelta??0)+weight,s.stamina+stamina])
   a.match(await p.locator('#event').textContent(),new RegExp(cost+'G'))
   await reload(r)
   await hit('back');await hit('restaurant')
   a.equal(await p.locator('[id^=restaurant-order]').count(),0)
   a.match(await p.locator('#event').textContent(),/今天已經用過餐/)
   await hit('back');await hit('back')
   await rest()
   await reload(await snap())
  }
  // A separate ordinary campaign, no edited money, attributes, or save data.
  await p.reload();await hit('new')
  const plan=async()=>{
   const fields=await p.locator('#planner select:not(:disabled)').all()
   for(const field of fields)await field.selectOption('free')
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  const eatChicken=async()=>{
   await hit('town');await hit('restaurant')
   const before=await snap()
   await hit('restaurant-order:41');await hit('restaurant-confirm')
   return before
  }
  await plan()
  for(let i=0;i<2;i++){
   const before=await eatChicken();a.equal((await snap()).gold,before.gold-200)
   await hit('back');await hit('back');await plan()
  }
  const before=await eatChicken(),unpaid=await snap()
  a.ok(before.gold>0&&before.gold<200)
  a.deepEqual([unpaid.gold,unpaid.stamina,unpaid.restaurantDebt,unpaid.unpaidMeals],
   [before.gold,before.stamina+15,true,1])
  a.match(await p.locator('#event').textContent(),/未扣款/)
  await reload(unpaid)
  await hit('back');await hit('restaurant')
  a.equal(await p.locator('[id^=restaurant-order]').count(),0)
  a.match(await p.locator('#event').textContent(),/先打工抵餐費/)
  await hit('back');await hit('back')
  const lock=p.locator('#period0')
  a.ok(await lock.isDisabled());a.equal(await lock.inputValue(),'job37')
  await plan()
  const done=await snap(),periods=done.log.slice(-3)
  a.equal(done.date.month,before.date.month+1)
  a.equal(done.gold,before.gold-30) // ordinary monthly living charge only
  a.deepEqual([done.restaurantDebt,done.unpaidMeals],[undefined,1])
  a.deepEqual(periods.map(x=>[x.job,x.restaurantRepayment??false]),[['job37',true],['free',false],['free',false]])
  a.equal(periods[0].experienceAfter,periods[0].experienceBefore+Number(periods[0].wins>0))
  a.match(await p.locator('#notes').textContent(),/無薪抵餐費/)
  await reload(done)
  await hit('town');await hit('restaurant')
  a.equal(await p.locator('[id^=restaurant-order]').count(),3)
  // Coexisting naturally earned sickness must not displace the debt slot.
  await p.reload();await hit('new')
  for(const id of ['health-enable','work-enable','care-enable','work-conditions-enable'])await hit(id)
  await plan()
  for(let i=0;i<2;i++){
   await eatChicken();await hit('back');await hit('back');await rest()
  }
  await eatChicken();await hit('back');await hit('back')
  const clash=await snap()
  a.deepEqual([clash.date.month,clash.gold,clash.restaurantDebt], [3,150,true])
  a.equal(await p.evaluate(()=>Journey.healthStatus(current).sick),true)
  a.ok(await lock.isDisabled());a.equal(await lock.inputValue(),'job37')
  a.equal(await p.locator('#farm').count(),0)
  a.equal(await p.locator('#free').count(),0)
  a.match(await p.locator('#job37').textContent(),/抵餐費/)
  const beforeQuick=clash.log.length
  await reload(clash);await hit('job37')
  const cleared=await snap()
  a.equal(cleared.restaurantDebt,undefined)
  a.deepEqual([cleared.gold,cleared.log[beforeQuick].restaurantRepayment],[120,true])
  a.ok(await p.locator('#period0').isEnabled())
  await reload(cleared)
  for(const field of await p.locator('#planner select').all())await field.selectOption('care-steward')
  await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  const cared=await snap()
  a.deepEqual(cared.log.slice(beforeQuick).map(x=>x.job),['job37','care-steward','care-steward'])
  a.ok(cared.stress<cleared.stress);await reload(cared)
  console.log('Debt plus illness: repayment takes first slot, two following terms are available for recuperation; exact reload.')
  a.deepEqual(errors,[])
  console.log('Three paid meals and naturally earned debt across months: 70G stays untouched, one unpaid restaurant term, gate clears, save/reload.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
