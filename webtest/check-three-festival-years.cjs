'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {danceMotion}=require('../rng/royal-dance-motion.cjs')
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
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  await hit('new');await hit('festival-art-enable');await hit('work-enable')
  for(const id of ['town','clothes','buy46','back','back'])await hit(id)
  const nextPlan=async()=>{
   const s=await snap(),remaining=s.log.filter(x=>x.job==='painting').length<4
   return plan(remaining?(s.gold>=480?['painting','farm','free']:['farm','farm','free']):[])
  }
  const board=(id='contestTables')=>p.evaluate(id=>[...document.querySelectorAll('#'+id+' table')].map(t=>
   [...t.tBodies[0].rows].map(row=>[Number(row.dataset.entry),...[...row.cells].map(x=>x.textContent)])),id)
  for(let i=0;i<9;i++)await nextPlan()
  const venue=async kind=>{
   if(!iso)return
   await p.waitForFunction(k=>{const c=document.querySelector('#festivalArt');return !c.hidden&&c.dataset.scene===k},kind)
   const pixels=await p.locator('#festivalArt').evaluate(c=>{
    const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    let hash=1,stage=1,opaque=0
    for(let i=0;i<d.length;i+=4){
     const x=(i/4)%640,y=Math.floor(i/2560),v=d[i]+3*d[i+1]+5*d[i+2]
     opaque+=d[i+3]===255;hash=(31*hash+v)|0
     if(x>=104&&x<536&&y>=94&&y<274)stage=(31*stage+v)|0
    }
    return [c.width,c.height,opaque,stage,hash]
   })
   const hashes={cooking:[948146190,1835388258],art:[-1110921761,-13131639],dance:[-1180726181,1389480408]}
   a.deepEqual(pixels,[640,480,640*480,...hashes[kind]])
  }
  const kinds=['cooking','art','dance']
  for(const [i,kind] of kinds.entries()){
   const sept=await reload()
   a.deepEqual([sept.phase,sept.date.year,sept.date.month,sept.date.day],['announcement',1210+i,9,30])
   await enable()
   await hit('continue');await track('G06');await hit('festival-'+kind)
   await venue(kind)
   if(kind==='dance'){await hit('festival-dress:46');await venue(kind)}
   const pre=await snap()
   const stageTrack={cooking:'G25',art:'G21',dance:'G24'}[kind]
   await track(stageTrack)
   const stageTime=iso?await p.evaluate(()=>music.currentTime):0
   if(iso)await p.evaluate(()=>{
    const c=document.querySelector('#festivalArt')
    window.judgingFrames=[];window.awardSteps=[]
    new MutationObserver(()=>{
     if(!c.dataset.judgingFrame)return
     const ctx=c.getContext('2d'),pixels=ctx.getImageData(104,94,432,180).data
     let hash=0
     for(let i=0;i<pixels.length;i+=4)hash=(31*hash+pixels[i]+3*pixels[i+1]+5*pixels[i+2])|0
     const cue=document.querySelector('#festivalCue')
     judgingFrames.push([Number(c.dataset.judgingFrame),hash,cue.hidden?'':cue.textContent,Number(c.dataset.danceEntry)||0])
    }).observe(c,{attributeFilter:['data-judging-frame']})
    new MutationObserver(()=>{
     const n=Number(c.dataset.awardStep)
     if(Number.isInteger(n)&&awardSteps.at(-1)!==n)awardSteps.push(n)
    }).observe(c,{attributeFilter:['data-award-step']})
   })
   await hit({cooking:'festival-cook-original',art:'festival-art-original',dance:'festival-dance-original'}[kind])
   if(iso){
    await p.locator('#cookingReveal').waitFor()
    a.ok(await p.locator('#contestBoard').isHidden())
    a.ok(await p.locator('#festival-return-plan').isHidden())
    a.ok(await p.evaluate(([id,at])=>!music.paused&&music.src===scenePCM[id]&&music.currentTime>=at,[stageTrack,stageTime]))
    const settled=await snap(),lineup=kind==='dance'?settled.festivalResult.scores.map(x=>x.entry):[]
    const count=kind==='cooking'?86:kind==='art'?20:lineup.reduce((n,id)=>n+danceMotion(id).length,0)
    await p.waitForFunction(n=>window.judgingFrames?.length===n,count,{timeout:85000})
    const trace=await p.evaluate(()=>judgingFrames)
    a.deepEqual(trace.map(t=>t[0]),Array.from({length:count},(_,i)=>i+1))
    a.ok(new Set(trace.map(t=>t[1])).size>=6)
    if(kind==='cooking'){
     a.ok(new Set(trace.slice(41).map(t=>t[1])).size>=4)
     a.ok(trace.slice(41).every(t=>t[1]!==trace[40][1]))
     const labels=['審查員木里','審查員宮澤','審查員暮瀨']
     for(const [i,t] of trace.entries()){
      const q=i-51
      if(q>=0&&q%15<5)a.ok(t[2].startsWith(labels[Math.floor(q/15)]+' 『'))
      else a.equal(t[2],'')
     }
     a.equal(new Set(settled.festivalResult.servingOrder).size,3)
    }
    if(kind==='dance')a.deepEqual(trace.map(t=>t[3]),lineup.flatMap(id=>Array(danceMotion(id).length).fill(id)))
    await p.waitForFunction(k=>document.querySelector('#festivalArt').dataset.scene===k+'-awards',kind)
    await track('G26')
    await p.locator('#festival-return-plan').waitFor({timeout:40000})
    a.deepEqual(await p.evaluate(()=>awardSteps),kind==='cooking'?[0,1,3]:[0,1,2,3])
    a.ok(await p.locator('#contestBoard').isVisible())
    a.deepEqual(await snap(),settled)
    await p.emulateMedia({reducedMotion:'reduce'})
    console.log(kind+': '+count+' stage cues, gallery/awards/score and correct music switch')
   }
   const beforeBoard=await board()
   const post=await reload(),r=post.festivalResult
   const name=entry=>entry===1?'女兒':'參賽者 '+entry
   const expected=kind==='dance'?
    [r.winners.map((e,i)=>[e,['技術獎','藝術獎','總優勝'][i],name(e)]),
     r.scores.map(({entry,artistry,grace,total})=>[entry,name(entry),...([artistry,grace,total].map(String))])]:
    [r.rankings.map(({entry,score},i)=>[entry,String(i+1),name(entry),String(score)]),
     r.scores.map((score,i)=>[i+1,name(i+1),kind==='art'&&i===2&&score===0?'未參賽':String(score)])]
   a.deepEqual(beforeBoard,expected)
   a.deepEqual(await board(),expected)
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   a.deepEqual([r.kind,post.date.day,post.gold], [kind,1,Math.min(99999,pre.gold+r.prize)])
   const metric=kind==='cooking'?'householdFestivalBonus':'socialFestivalBonus'
   a.equal(post[metric]??0,(pre[metric]??0)+r.evaluation)
   a.deepEqual(post.bag??[],[...(pre.bag??[]),...(r.item==null?[]:[r.item])])
   await enable();await track('G26')
   if(iso){
    await p.waitForFunction(k=>document.querySelector('#festivalArt').dataset.scene===k+'-awards',kind)
    a.equal(await p.locator('#festivalArt').getAttribute('data-judging-frame'),null)
    console.log('Reduced-motion reload and unchanged settlement.')
    await p.emulateMedia({reducedMotion:'no-preference'})
   }
   await hit('festival-return-plan');await track('G06')
   a.ok(await p.locator('#contestBoard').isHidden())
   a.ok(await p.locator('#festivalArt').isHidden())
   const returned=await snap()
   a.deepEqual([returned.gold,returned.festivalResult],[post.gold,r])
   a.match(await p.locator('#festivalRecapTitle').textContent(),new RegExp(String(1210+i)))
   await p.locator('#festivalRecapTitle').click()
   a.deepEqual(await board('festivalRecapTables'),expected)
   a.deepEqual([(await snap()).queue[0].month,(await snap()).queue[0].lo],kind==='art'?[11,1]:[10,2])
   while((await snap()).phase==='plan'){
    await nextPlan()
    const s=await snap()
    if(s.date.month===1){
     const january=await reload()
     a.deepEqual(january.festivalResult,r)
     a.match(await p.locator('#festivalRecapTitle').textContent(),new RegExp(String(1210+i)))
     await p.locator('#festivalRecapTitle').click()
     a.ok(await p.locator('#festivalRecapTables table').first().isVisible())
     a.deepEqual(await board('festivalRecapTables'),expected)
     a.match(await p.locator('#festivalRecapAward').textContent(),new RegExp('賽事獎金 '+r.prize+'G'))
     if(i===2)break
    }
   }
  }
  a.deepEqual((await snap()).date,{year:1213,month:1,day:31})
  a.deepEqual(errors,[])
  console.log('One Edge save: cooking in 1210, art in 1211, dance in 1212, with three returns and reloads through Jan 1213.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
