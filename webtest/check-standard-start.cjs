'use strict'
const a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core')
const J=require('../rng/journey.cjs'),adultRoute=require('./standard-adult-route.cjs')
const args=process.argv.slice(2),files=args.filter(x=>!x.startsWith('--')),iso=files[0],html=files[1]??path.join(__dirname,'Journey.html')
const visible=args.includes('--visible')
if(!iso)throw Error('Pass original Golden ISO and an optional HTML path')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
 const p=await b.newPage({offline:true,acceptDownloads:true,viewport:visible?null:{width:390,height:850},hasTouch:!visible})
 const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
 const snap=()=>p.evaluate(()=>current),hit=id=>p.locator('[id="'+id+'"]')[visible?'click':'tap']()
 const settle=async()=>{
  await p.locator('#name').fill('Test')
  await p.selectOption('#blood','O')
 }
 const exportSave=async()=>{
  const next=p.waitForEvent('download');await hit('save');return (await next).path()
 }
 const loadSave=async(file,expected)=>{await p.locator('#read').setInputFiles(file);await p.waitForFunction(h=>JSON.stringify(current?.history)===JSON.stringify(h)||document.querySelector('#error').textContent,expected.history);a.equal(await p.locator('#error').textContent(),'')}
 await p.goto(pathToFileURL(path.resolve(html)).href)
 if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
 a.equal(await p.locator('#new,#lab').count(),0)
 const legacy=J.create('Test',false,'O'),legacyWork=J.act(legacy,'farm')
 const legacyFile={name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(J.save(legacyWork))}
 await loadSave(legacyFile,legacyWork);a.deepEqual(await snap(),legacyWork)
 a.equal(await p.locator('#actions button[id$="-enable"]').count(),0)
 await p.reload();await settle();await hit('new-default')
 a.deepEqual(await snap(),J.fresh('Test','O'))
 await loadSave(legacyFile,legacyWork);a.deepEqual(await snap(),legacyWork)
 await p.reload();await hit('resume');a.deepEqual(await snap(),legacyWork)
 await p.reload();await settle();await hit('new-default')
 const standard=await snap()
 a.deepEqual(standard,J.fresh('Test','O'));a.equal(standard.seed,1)
 a.equal(await p.locator('#actions button[id$="-enable"]').count(),0)
 const {state:adult,history}=adultRoute()
 for(let i=0;i<history.length;i+=80){
  await p.evaluate(commands=>{
   for(const command of commands){
    if(command.startsWith('month:')){
      const jobs=command.slice(6).split(',')
      for(const [n,k] of jobs.entries())document.querySelectorAll('#planner select')[n].value=k
      document.getElementById('confirm').click()
    }else {
      const button=document.getElementById(command)
      if(!button||button.disabled)throw Error(JSON.stringify({command,phase:current.phase,date:current.date}))
      button.click()
    }
    const err=document.getElementById('error').textContent
    if(err)throw Error(JSON.stringify({command,phase:current.phase,date:current.date,err}))
   }
  },history.slice(i,i+80))
 }
 a.deepEqual(await snap(),adult)
 const adultFile=await exportSave()
 await p.reload();await hit('resume');a.deepEqual(await snap(),adult)
 await p.reload();await settle();await hit('new-default');a.deepEqual(await snap(),standard)
 await loadSave(adultFile,adult);a.deepEqual(await snap(),adult)
 // Real selected disc and real reading. OP remains preview-only when called
 // from its old preview button; the primary start is explicitly armed.
 await p.reload();await settle()
 await p.locator('#discFile').setInputFiles(path.resolve(iso))
 await p.waitForFunction(()=>!!scrollPicture&&!!outfitDisc&&!!scenePCM.G02)
 await hit('new-default')
 await p.waitForFunction(()=>scrollRun?.startStandard&&document.querySelector('#new-default').disabled)
 a.equal(await snap(),undefined)
 await hit('openingScroll')
 if(await p.evaluate(()=>!!scrollRun))await hit('openingScroll')
 await p.waitForFunction(()=>current?.history[0]==='standard-v1')
 a.deepEqual(await snap(),standard)
 a.deepEqual(bad,[])
 console.log(JSON.stringify({profile:visible?'4K Edge':'390px Edge touch',legacyByteReplay:true,
  standardAdultActions:adult.history.length,adultPeriods:adult.log.length,originalISOOpeningStartsStandard:true}))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
