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
  const hit=k=>p.locator('[id="'+k+'"]')[mobile?'tap':'click']()
  const snap=()=>p.evaluate(()=>current)
  const plan=async(items)=>{
   for(const [i,id] of items.entries())await p.selectOption('#period'+i,id)
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await hit('new');await hit('festival-art-enable')
  await hit('festival-prizes-enable')
  for(let i=0;i<3;i++){
   if(mobile){await p.locator('#planner summary').tap();await hit('touch-shortcut')}else await p.keyboard.press('Control+z')
   await hit('town');await hit('mystery');await hit('grant10')
  }
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  for(let m=0;m<9;m++)await plan(['painting','painting','painting'])
  await hit('continue');await hit('festival-art');const before=await snap();await hit('festival-show-art')
  const result=await snap()
  a.deepEqual([result.date.month,result.date.day,result.festivalResult.kind,result.festivalResult.scores.length],[10,1,'art',7])
  a.deepEqual([result.festivalResult.place,result.festivalResult.item,result.artHidden,result.gold,result.bag.at(-1)],
   [1,35,before.artHidden+50,before.gold+4000,35])
  await p.reload();await hit('resume');a.deepEqual(await snap(),result)
  await hit('festival-return-plan')
  a.deepEqual([(await snap()).queue[0].month,(await snap()).date.day,(await snap()).phase],[11,31,'plan'])
  for(let i=0;i<3;i++)await plan(['free','free','free'])
  const final=await snap();a.deepEqual(final.date,{year:1211,month:1,day:31})
  await p.reload();await hit('resume');a.deepEqual(await snap(),final)
  a.deepEqual(bad,[])
  console.log('Edge: normal new game, first prize earned through painting classes, prize effect and judging reload, resumed November and replayed into next year.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
