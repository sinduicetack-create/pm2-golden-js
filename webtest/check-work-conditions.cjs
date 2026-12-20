'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:mobile?{width:390,height:850}:{width:1600,height:850}})
  const problems=[]
  p.on('pageerror',e=>problems.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))problems.push(r.url())})
  const hit=id=>mobile?p.tap('#'+id):p.click('#'+id)
  const snap=()=>p.evaluate(()=>current)
  const schedule=async id=>{
   for(const l of await p.locator('#planner select').all())await l.selectOption(id)
   await hit('confirm')
   a.equal(await p.locator('#error').textContent(),'')
   return snap()
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey.html')).href)
  await hit('new')
  for(const id of ['health-enable','work-enable','work-conditions-enable'])await hit(id)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  let s=await schedule('farm')
  a.deepEqual([s.date.month,s.log.at(-1).workTrouble],[1,0])
  await p.reload();await hit('resume')
  a.deepEqual(await snap(),s)
  s=await schedule('farm')
  a.deepEqual([s.date.month,s.workConditions.trouble],[2,33])
  a.deepEqual(s.log.slice(-3).map(x=>[x.workTrouble,x.wins,x.delta]),[[33,0,0],[33,1,10],[33,1,10]])
  await p.reload();await hit('resume')
  a.deepEqual(await snap(),s)
  s=await schedule('free')
  a.deepEqual([s.date.month,s.workConditions.trouble],[3,100])
  a.deepEqual(problems,[])
  console.log('Edge: January ordinary farm, February status penalties, March recovery; exact cross-month reload.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
