'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:{width:mobile?390:1600,height:850}})
  p.setDefaultTimeout(6500)
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  const hit=k=>mobile?p.tap('#'+k):p.click('#'+k)
  const snap=()=>p.evaluate(()=>current)
  const plan=async(items)=>{
   for(const [i,id] of items.entries())await p.selectOption('#period'+i,id)
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await hit('new');await hit('work-enable')
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  for(let m=0;m<9;m++)await plan(['free','housework','free'])
  await hit('continue');await hit('festival-cooking');await hit('festival-cook')
  const result=await snap()
  a.deepEqual([result.date.month,result.date.day,result.festivalResult.kind,result.festivalResult.scores.length],[10,1,'cooking',6])
  await p.reload();await hit('resume');a.deepEqual(await snap(),result)
  await hit('festival-return-plan')
  a.deepEqual([(await snap()).queue[0].lo,(await snap()).phase],[2,'plan'])
  for(let i=0;i<4;i++)await plan(['free','free','free'])
  const final=await snap();a.deepEqual(final.date,{year:1211,month:1,day:31})
  await p.reload();await hit('resume');a.deepEqual(await snap(),final)
  a.deepEqual(bad,[])
  console.log('Edge: normal new game, cooking festival scoring and result reload, resumed Oct 2 schedule and replayed into next year.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
