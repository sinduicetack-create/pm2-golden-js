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
  a.deepEqual(errors,[])
  console.log('Three original meals across months: confirmation, cancel, price, weight/stamina, repeat gate, save and reload.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
