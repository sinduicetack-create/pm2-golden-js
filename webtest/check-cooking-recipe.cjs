'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const visible=process.argv.includes('--visible'), original=process.argv.includes('--original'), iso=process.argv[2]
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
 const p=await b.newPage({offline:true,viewport:visible?null:{width:390,height:850},hasTouch:!visible})
 const hit=id=>p.locator('[id="'+id+'"]')[visible?'click':'tap'](), snap=()=>p.evaluate(()=>current)
 const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
 const reload=async()=>{const s=await snap();await p.reload();await hit('resume');a.deepEqual(await snap(),s)}
 await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
 if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
 for(const id of ['new','work-enable','recipe-enable'])await hit(id)
 let finish;const stages=[]
 const count=s=>(s.houseworkExp??0)+(s.restaurantExp??0)+(s.tavernExp??0)
 for(let n=0;n<96;n++){
  const s=await snap(), work=finish?'free':s.bag?.includes(32)?'housework':(s.serviceHidden??0)<100||(s.cleaningHidden??0)<100?'housework':s.sense<175?'nursery':count(s)<120?'job37':'free'
  for(const [i,l] of (await p.locator('#planner select').all()).entries())await l.selectOption(i<2?work:'free')
  await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  let after=await snap()
  if(after.phase==='recipe-visit'){
   await reload()
   const tier=(after.recipeStage??0)+1; a.ok(count(after)>=[15,30,60,120][tier-1])
   a.match(await p.locator('#event').textContent(),new RegExp(tier+'／4'));stages.push([tier,after.date.year,after.date.month,count(after)])
   await hit('recipe-continue');await reload();after=await snap()
   a.equal(after.recipeStage,tier);a.equal(after.bag?.filter(x=>x===32).length??0,Number(tier===4))
  }
  if(after.phase==='announcement'){
   if(after.bag?.includes(32)){
    await p.locator('#discFile').setInputFiles(path.resolve(iso))
    await p.waitForFunction(()=>!!scenePCM.G26);await hit('sceneAudio')
   }
   for(const id of ['continue','festival-cooking',original?'festival-cook-original':'festival-cook'])await hit(id)
   const rated=await snap(),r=rated.festivalResult
   if(after.bag?.includes(32)&&!finish){
    if(original){
     await p.locator('#cookingReveal').waitFor()
     await hit('cookingReveal')
     await p.waitForFunction(()=>document.querySelector('#festivalArt').dataset.scene==='cooking-awards')
     a.equal(new Set(r.servingOrder).size,3)
    }
    await p.waitForFunction(()=>music.src===scenePCM.G26&&!music.paused&&music.currentTime>0.1)
    const high=Math.max(...r.scores);a.ok(r.scores[0]<high,'initial judging must not already win')
    a.equal(r.rankings[0].entry,1);a.ok(r.rankings[0].score-high>=11&&r.rankings[0].score-high<=100)
    a.deepEqual([r.prize,r.evaluation,rated.gold-after.gold,r.item,rated.bag?.includes(34)],[3000,40,3000,34,true])
    a.match(await p.locator('#event').textContent(),/正式首獎得分/)
    finish={year:rated.date.year,result:r};await reload()
   }
   await hit('festival-return-plan')
  }
  if(finish&&(await snap()).date.year>finish.year){
   await reload();a.deepEqual((await snap()).festivalResult,finish.result)
   a.match(await p.locator('#festivalRecapTitle').textContent(),new RegExp(String(finish.year)))
   break
  }
 }
 a.ok(finish);a.deepEqual(stages.map(x=>x[0]),[1,2,3,4]);a.deepEqual(bad,[])
 console.log(stages,finish.year,finish.result.scores[0],finish.result.rankings[0].score,'January save/reload')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
