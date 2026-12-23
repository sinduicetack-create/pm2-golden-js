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
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  await hit('new');await hit('festival-art-enable')
  await hit('work-enable');await hit('egg-enable')
  for(let i=0;i<21;i++){
   const k=(await snap()).cookingHidden<100?'job37':'nursery'
   await plan([k,k])
   if((await snap()).phase==='announcement'){
    for(const id of ['continue','festival-cooking','festival-cook'])await hit(id)
    const r=(await reload()).festivalResult
    a.equal(r.item,i===8?null:34)
    if(i===20)a.equal(r.scores[0],225)
    await hit('festival-return-plan')
   }
  }
  await plan([])
  const choice=await reload()
  a.equal(choice.phase,'egg-choice')
  const eat=process.argv.includes('--eat')
  await hit(eat?'egg-eat':'egg-keep')
  const oct=await reload()
  a.deepEqual([oct.stamina,oct.bag,oct.gold],[eat?75:25,eat?[]:[34],4353])
  await plan([])
  if(!eat){a.equal((await reload()).phase,'egg-hatch');await hit('egg-continue')}
  const nov=await reload()
  a.deepEqual([nov.sense,nov.bag,nov.gold],[eat?183:283,[],4323])
  console.log('October / November',nov.stamina,nov.sense,nov.gold)
  for(const id of ['town','clothes','buy46','back','back'])await hit(id)
  for(const kind of ['art','dance']){
   let n=0
   while((await snap()).phase==='plan'&&n++<13)await plan(kind==='art'&&n<=4?['free','painting']:[])
   await hit('continue');await hit('festival-'+kind)
   if(kind==='dance')await hit('festival-dress:46')
   await hit(kind==='art'?'festival-show-art':'festival-dance-perform')
   a.equal((await reload()).festivalResult.kind,kind)
   await hit('festival-return-plan')
  }
  a.equal((await reload()).date.year,1213)
  a.deepEqual(errors,[])
  console.log('Offline cooking, art, dance, reload OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
