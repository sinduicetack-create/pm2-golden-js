'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass the original Golden ISO')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:mobile?{width:390,height:850}:{width:1600,height:850}})
  const failures=[]
  p.on('pageerror',e=>failures.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))failures.push(r.url())})
  const hit=id=>{const l=p.locator('[id="'+id+'"]');return mobile?l.tap():l.click()}
  const state=()=>p.evaluate(()=>current)

  const J=require('../rng/journey.cjs'),{route,tail,challenge}=require('../rng/daily-routes.cjs')
  p.setDefaultTimeout(9000)
  const apply=actions=>p.evaluate(actions=>{
  for(const action of actions){
   const btn=document.getElementById(action),select=document.querySelector('#planner select')
   if(btn&&!btn.disabled&&btn.getClientRects().length)btn.click()
   else if(select&&[...select.options].some(x=>x.value===action)){select.value=action;document.getElementById('confirm-first').click()}
   else throw Error(JSON.stringify({action,date:current.date,phase:current.phase}))
   const err=document.querySelector('#error').textContent
   if(err)throw Error(JSON.stringify({action,date:current.date,err}))
  }
 },actions)

  const reload=async()=>{
   const before=await state()
   await p.reload();await hit('resume')
   a.deepEqual(await state(),before)
  }
  const disc=async()=>{
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
   await p.waitForFunction(()=>!!outfitDisc)
  }
  const start=async actions=>{
   await p.goto(pathToFileURL(path.join(__dirname,'Journey.html')).href)
   await p.fill('#name','Test');await p.selectOption('#blood','O');await hit('new')
   for(let i=0;i<actions.length;i+=45)await apply(actions.slice(i,i+45))
  }
  const {actions,s}=route()
  await start(actions)
  a.deepEqual(await state(),s)
  const screenSize=await p.evaluate(()=>[screen.width*devicePixelRatio,screen.height*devicePixelRatio,innerWidth])
  if(visible)a.ok(screenSize[0]>=3840&&screenSize[1]>=2160)
  if(mobile)a.equal(screenSize[2],390)
  await disc()
  let expected=s
  for(const [i,action] of tail.entries()){
   expected=J.act(expected,action)
   if(await p.locator('#'+action).count())await hit(action)
   else {await p.selectOption('#period0',action);await hit('confirm-first')}
   a.equal(await p.textContent('#error'),'')
   a.deepEqual(await state(),expected)
   if(i===2){
    await hit('father-voice')
    await p.waitForFunction(()=>!voice.error&&voice.currentTime>0.05&&voice.duration>0.1)
   }
   if(i===6||i===7){
    await disc()
    await p.waitForFunction(n=>document.querySelector('#event').textContent.split('\n').length>=n,i===6?11:3)
   }
   if(i===13){
    await disc();await hit('father-talk');await hit('father-recent')
    a.equal((await state()).fatherReply.code,1)
    await hit('father-voice')
    await p.waitForFunction(()=>!voice.error&&voice.currentTime>0.05&&voice.duration>0.1)
    await hit('back');await hit('back')
    expected=['father-talk','father-recent','back','back'].reduce(J.act,expected)
   }
   if(i===15){
    await p.waitForFunction(()=>document.querySelector('#event').textContent.split('\n').length>=10)
    const download=p.waitForEvent('download');await hit('save')
    const file=await (await download).path()
    await hit('daily-continue')
    await p.locator('#read').setInputFiles(file)
    await p.waitForFunction(()=>current.phase==='daily-event')
    a.deepEqual(await state(),expected)
   }
   if([5,6,7,15,17,18,22,30].includes(i))await reload()
  }
  a.equal(expected.daily.since,undefined)
  await p.reload()
  await start([...actions,'daily-events-enable','free','surveillance'])
  const last=await state()
  a.ok(last.log.at(-1).surveillance.encountered)
  a.deepEqual([last.date.day,last.butler,last.phase],[31,5,'plan'])
  await reload()
  const other=challenge()
  await p.reload()
  const cutoff=other.history.indexOf('daily-continue')
  await start(other.history.slice(0,cutoff))
  a.equal((await state()).log.at(-1).dailyEvent.id,24)
  await disc()
  await p.waitForFunction(()=>document.querySelector('#event').textContent.split('\n').length>=18)
  await reload()
  await apply(other.history.slice(cutoff))
  a.deepEqual(await state(),other)
  a.equal(await p.locator('#daily-continue').count(),0)
  await reload()
  a.deepEqual(failures,[])
  console.log(screenSize,'20/23 cross-year + ISO/voice + JSON, 24 and 21 dispatch, offline OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
