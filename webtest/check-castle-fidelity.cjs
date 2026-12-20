'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url'),{officerPlan}=require('./officer-route.cjs')
const iso=process.argv.slice(2).find(x=>!x.startsWith('--')),visible=process.argv.includes('--visible')
if(!iso)throw Error('Pass Golden ISO')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await browser.newPage({offline:true,viewport:visible?null:{width:390,height:850},hasTouch:!visible})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(5500)
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  const click=id=>p.click('#'+id),state=()=>p.evaluate(()=>current)
  const reload=async()=>{
   const before=await state()
   await p.reload();await click('resume');a.deepEqual(await state(),before)
  }
  await click('new');await click('castle-fidelity-enable')
  for(const id of ['work-enable','health-enable','care-enable'])await click(id)
  const disc=async()=>{
   await p.locator('#discFile').setInputFiles(path.resolve(iso))
   await p.waitForFunction(()=>!!outfitDisc)
  }
  await disc();await click('castle')
  await p.waitForFunction(()=>document.querySelector('#event')?.textContent.split('\n').length>=9)
  a.equal(await p.locator('#castle-officer').count(),0)
  await click('castle-knight')
  await p.waitForFunction(()=>document.querySelector('#event')?.textContent.split('\n').length>=5)
  a.equal((await state()).castleVisit.person,'knight')
  a.equal((await state()).castleVisit.result,'refused')
  await click('back')
  a.equal(await p.locator('#castle').count(),0)
  const dates=[]
  for(let m=1;m<=97;m++){
   if(await p.locator('#continue').count()){await click('continue');await click('skip')}
   const jobs=officerPlan(await state())
   for(const [n,id] of jobs.entries())await p.selectOption('#period'+n,id)
   await click('confirm');a.equal(await p.innerText('#error'),'')
   const s=await state()
   if(s.date.month===1&&s.date.year<=1217){
    a.equal(s.date.day,31);dates.push(s.date.year)
    await click('castle');await click('castle-officer')
    if(dates.length===1){
     await disc()
     await p.waitForFunction(()=>document.querySelector('#event')?.textContent.split('\n').length>=14)
     a.ok((await p.locator('#event').textContent()).split('\n').slice(0,13).every(line=>line.length>2&&!/%[sdu]/.test(line)))
    }
    await click('officer-accept');await click('back')
    a.equal(await p.locator('#castle').count(),0)
    a.equal((await state()).officerRelation,dates.length*12)
   }
   if(m===2){
    await click('castle');a.equal(await p.locator('#castle-officer').count(),0);await click('back')
   }
   if(m%12===0)await reload()
  }
  a.deepEqual(dates,[1210,1211,1212,1213,1214,1215,1216,1217])
  const pre=await state()
  a.deepEqual([pre.officerVisits,pre.officerRelation,pre.charm,pre.temperament,pre.moral,pre.sin,pre.gold],[8,96,208,258,148,98,569])
  await disc();await click('adulthood')
  const readLine=async()=>{
   await p.waitForFunction(()=>document.querySelector('#marriage')?.textContent.split('\n').length===2)
   const copy=await p.locator('#marriage').textContent()
   a.match(copy,/青年武官（王子）（代碼 1）　婚姻分 200/);a.equal(copy.split('\n')[1].length,57)
   return copy
  }
  const original=await readLine()
  a.equal((await state()).gold,pre.gold)
  const pending=p.waitForEvent('download');await click('save');const dl=await pending
  await reload();a.match(await p.locator('#marriage').textContent(),/青年武官/)
  await p.locator('#read').setInputFiles(await dl.path())
  a.equal((await state()).officerRelation,96)
  await disc();a.equal(await readLine(),original)
  a.deepEqual(errors,[])
  console.log('Edge original castle mode: original first greeting, eight distinct January meetings, earned candidate 1, score 200, original ISO narrative, exact reload and JSON import.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
