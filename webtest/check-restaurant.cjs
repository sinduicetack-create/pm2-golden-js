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
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey.html')).href)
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
  a.deepEqual(errors,[])
  console.log('Three paid meals and naturally earned debt across months: 70G stays untouched, one unpaid restaurant term, gate clears, save/reload.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
