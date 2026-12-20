'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:{width:mobile?390:1600,height:850}})
  p.setDefaultTimeout(6500)
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const hit=id=>{const l=p.locator('[id="'+id+'"]');return mobile?l.tap():l.click()}
  const iso=process.argv.slice(2).find(x=>!x.startsWith('--'))
  const enable=async()=>{
   if(!iso)return
   await p.locator('#discFile').setInputFiles(path.resolve(iso))
   await p.waitForFunction(()=>!!scenePCM.G26&&!!scenePCM.G06)
   await hit('sceneAudio')
  }
  const track=async id=>{
   if(!iso)return
   await p.waitForFunction(id=>wanted==='scene'&&music.src===scenePCM[id]&&!music.paused&&music.currentTime>0.1&&music.loop&&!music.error&&voice.paused,id)
   console.log((await snap()).date.year,id)
  }
  const snap=()=>p.evaluate(()=>current)
  const reload=async()=>{
   const before=await snap()
   await p.reload();await hit('resume')
   a.deepEqual(await snap(),before)
   return before
  }
  const plan=async activities=>{
   for(const [i,l] of (await p.locator('#planner select').all()).entries())await l.selectOption(activities[i]??'free')
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  await hit('new');await hit('festival-art-enable')
  if(mobile){await p.locator('#planner summary').tap();await hit('touch-shortcut')}else await p.keyboard.press('Control+z')
  for(const id of ['town','mystery','grant10','town','clothes','buy46','back','back'])await hit(id)
  for(let i=0;i<9;i++)await plan(i<4?['free','painting','free']:[])
  const kinds=['cooking','art','dance']
  for(const [i,kind] of kinds.entries()){
   const sept=await reload()
   a.deepEqual([sept.phase,sept.date.year,sept.date.month,sept.date.day],['announcement',1210+i,9,30])
   await enable()
   await hit('continue');await hit('festival-'+kind)
   if(kind==='dance')await hit('festival-dress:46')
   const pre=await snap()
   await hit({cooking:'festival-cook',art:'festival-show-art',dance:'festival-dance-perform'}[kind])
   await track('G26')
   const post=await reload(),r=post.festivalResult
   a.deepEqual([r.kind,post.date.day,post.gold], [kind,1,Math.min(99999,pre.gold+r.prize)])
   await enable();await track('G26')
   await hit('festival-return-plan');await track('G06')
   a.deepEqual([(await snap()).queue[0].month,(await snap()).queue[0].lo],kind==='art'?[11,1]:[10,2])
   while((await snap()).phase==='plan'){
    await plan([])
    const s=await snap()
    if(s.date.month===1){await reload();if(i===2)break}
   }
  }
  a.deepEqual((await snap()).date,{year:1213,month:1,day:31})
  a.deepEqual(errors,[])
  console.log('One Edge save: cooking in 1210, art in 1211, dance in 1212, with three returns and reloads through Jan 1213.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
