'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass original Golden ISO')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:{width:mobile?390:1600,height:850}})
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  const hit=id=>mobile?p.tap('#'+id):p.click('#'+id)
  const snap=()=>p.evaluate(()=>current)
  const plan=async jobs=>{
   for(const [i,id] of jobs.entries())await p.selectOption('#period'+i,id)
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await hit('new');await hit('health-enable');await hit('work-enable')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.locator('#wardrobeArt').waitFor()
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  const clips=await p.evaluate(async()=>{
   const out=[]
   for(const id of Object.keys(Journey.courseNames))for(let variant=0;variant<3;variant++){
    const clip=id==='science'?await outfitDisc.scienceAnimation(variant):await outfitDisc.activityAnimation(id,variant)
    out.push([id,variant,clip?.frames?.length,clip?.frames.every(f=>f.width===320&&f.height===128)])
   }
   return out
  })
  a.equal(clips.length,30);for(const [id,variant,n,ok] of clips)a.deepEqual([n,ok],[5,true],id+'/'+variant)
  await plan(['farm','farm','farm'])
  await p.check('#activityDaily')
  await p.evaluate(()=>{
   window.seen=[]
   const c=document.querySelector('#activityCanvas'),f=document.querySelector('#activityAnimation')
   new MutationObserver(()=>{if(c.dataset.frame==='0'&&f.dataset.activity==='theology')seen.push(+f.dataset.variant)})
    .observe(c,{attributes:true,attributeFilter:['data-frame']})
  })
  await plan(['theology','free','free'])
  await p.locator('#activitySkip').waitFor()
  await p.locator('#activitySkip').waitFor({state:'hidden',timeout:24000})
  const s=await snap()
  a.deepEqual([s.date.month,s.log.at(-3).delta,s.log.at(-3).wins,s.log.at(-3).work],[2,-360,7,9])
  a.deepEqual(await p.evaluate(()=>seen),[0,0,0,2,0,0,2,0,0])
  await p.reload();await hit('resume');a.deepEqual(await snap(),s)
  await plan(['free','free','free']);a.equal((await snap()).date.month,3)
  // Revisit the entry point with a new save and earn tuition through farm work.
  await p.reload();await hit('new');await hit('work-enable')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
  for(const id of Object.keys(await p.evaluate(()=>Journey.courseNames))){
   for(let attempts=0;;attempts++){
    a.ok(attempts<24,'unable to earn tuition for '+id)
    if(await p.locator('#continue').count()){await hit('continue');await hit('skip')}
    if((await snap()).gold>=900)break
    await plan(['farm','farm','free'])
   }
   const before=await snap(),tier=await p.evaluate(id=>Journey.course(id,current.log),id)
   await plan([id,'farm','free'])
   await p.waitForFunction(id=>document.querySelector('#activityAnimation').dataset.activity===id,id)
   if(await p.locator('#activitySkip').isVisible())await hit('activitySkip')
   const after=await snap(),term=after.log[before.log.length]
   a.equal(term.job,id)
   a.ok(term.work>0&&term.wins>=0&&term.wins<=term.work)
   a.equal(term.delta,-tier.fee*term.work)
   const detail='課程 Lv '+tier.level+'，每堂 '+tier.fee+'G，成功 '+term.wins+'/'+term.work+' 堂。'
   a.ok((await p.textContent('#notes')).includes(detail))
   await p.reload();await hit('resume');a.deepEqual(await snap(),after)
   a.ok((await p.textContent('#notes')).includes(detail))
   // ISO selection is not silently persisted across files/pages.
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
   await p.waitForFunction(()=>!!outfitDisc)
  }
  console.log('Edge: all ten courses entered from a farm-funded new game; animation, tuition, month progression and replay.')
  a.deepEqual(bad,[])
  console.log('Edge: decoded 30 original clips; rendered 9 theology days, including 2 delinquency clips, and reloaded across calendar months.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
