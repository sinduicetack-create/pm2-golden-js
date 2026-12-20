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
  const hit=k=>{const l=p.locator('[id="'+k+'"]');return mobile?l.tap():l.click()}
  const snap=()=>p.evaluate(()=>current)
  const plan=async(items)=>{
   for(const [i,id] of items.entries())await p.selectOption('#period'+i,id)
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await hit('new')
  if(mobile){await p.locator('#planner summary').tap();await hit('touch-shortcut')}else await p.keyboard.press('Control+z')
  for(const k of ['town','mystery','grant10','town','clothes','buy46','buy47','back','back'])await hit(k)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  for(let m=0;m<9;m++)await plan(['free','free','free'])
  await hit('continue');await hit('festival-dance');await hit('festival-dress:47')
  a.match(await p.locator('#error').textContent(),/13/)
  for(const k of ['festival-dress:46','festival-dance-back','festival-dress:46','festival-dance-perform'])await hit(k)
  const result=await snap()
  a.deepEqual([result.date.month,result.date.day,result.festivalResult.kind,result.festivalResult.scores.length],[10,1,'dance',8])
  await p.reload();await hit('resume');a.deepEqual(await snap(),result)
  await hit('festival-return-plan')
  a.deepEqual([(await snap()).queue[0].lo,(await snap()).phase],[2,'plan'])
  for(let i=0;i<4;i++)await plan(['free','free','free'])
  const final=await snap();a.deepEqual(final.date,{year:1211,month:1,day:31})
  await p.reload();await hit('resume');a.deepEqual(await snap(),final)
  a.deepEqual(bad,[])
  console.log('Edge: normal new game, dance outfit refusal and choice, eight contestants, three awards and result reload, resumed Oct 2 schedule and replayed into next year.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
