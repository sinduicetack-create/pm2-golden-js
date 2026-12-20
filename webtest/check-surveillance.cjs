'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const iso=process.argv.slice(2).find(v=>!v.startsWith('--'))
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:mobile?{width:390,height:850}:{width:1600,height:850}})
  const problems=[]
  p.on('pageerror',e=>problems.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))problems.push(r.url())})
  const hit=id=>mobile?p.tap('#'+id):p.click('#'+id)
  const snap=()=>p.evaluate(()=>current)
  const schedule=async id=>{
   for(const l of await p.locator('#planner select').all())await l.selectOption(id)
   await hit('confirm')
   a.equal(await p.locator('#error').textContent(),'')
   return snap()
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await hit('new')
  a.equal(await p.locator('#surveillanceRecap').isVisible(),false)
  for(const id of ['health-enable','work-enable','care-enable','work-conditions-enable'])await hit(id)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  let s=await schedule('farm')
  a.deepEqual([s.date.month,s.log.at(-1).workTrouble],[1,0])
  await p.reload();await hit('resume')
  a.deepEqual(await snap(),s)
  s=await schedule('farm')
  a.deepEqual([s.date.month,s.workConditions.trouble],[2,33])
  a.deepEqual(s.log.slice(-3).map(x=>[x.workTrouble,x.wins,x.delta]),[[33,0,0],[33,1,10],[33,1,10]])
  await p.reload();await hit('resume')
  a.deepEqual(await snap(),s)
  for(const id of ['town','hospital','hospital-treat','back','back','father-talk','father-allowance','back','back'])await hit(id)
  a.ok((await snap()).parentalAllowanceRebel)
  s=await schedule('surveillance')
  a.deepEqual([s.date.month,s.workConditions.trouble,s.surveillancePeriods,s.butler],[3,28,3,5])
  a.equal(s.log.at(-3).surveillance.encountered,true)
  a.ok(s.log.slice(-3).every(x=>x.delta===0))
  const recap=p.locator('#surveillanceRecap summary')
  await recap.waitFor()
  const open=async()=>{await recap[mobile?'tap':'click']()}
  await open()
  await p.waitForFunction(()=>document.querySelector('#surveillanceMessage').textContent.includes('ISO'))
  a.deepEqual(await snap(),s)
  let lines=[]
  const read=async()=>{
   await p.locator('#discFile').setInputFiles(path.resolve(iso))
   await p.waitForFunction(()=>!!outfitDisc)
   await open()
   await p.waitForFunction(()=>document.querySelectorAll('#surveillanceLines li').length===7)
   const found=await p.locator('#surveillanceLines li').allTextContents()
   a.ok(found.every(text=>text.length>10&&!text.includes('�')))
   a.deepEqual(await snap(),s)
   return found
  }
  const scene=async(words,interrupt=false)=>{
   await hit('surveillancePlay')
   for(const [i,line] of words.entries()){
    a.equal(await p.locator('#surveillanceSpeech').textContent(),line)
    a.equal(await p.locator('#surveillanceSpeaker').textContent(),(i%2?'管家':'女兒')+'　'+(i+1)+'／7')
    a.deepEqual(await snap(),s)
    if(interrupt&&i===1){await hit('surveillanceStop');break}
    await hit('surveillanceNext')
   }
   a.ok(await p.locator('#surveillanceScene').isHidden())
   a.deepEqual(await p.locator('#surveillanceLines li').allTextContents(),words)
  }
  if(iso){lines=await read();await scene(lines);await scene(lines,true)}
  await p.reload();await hit('resume')
  a.deepEqual(await snap(),s)
  if(iso){a.deepEqual(await read(),lines);await scene(lines)}
  s=await schedule('free')
  a.equal(s.date.month,4)
  a.equal(await p.locator('#surveillanceRecap').isVisible(),false)
  a.deepEqual(problems,[])
  console.log('Edge: January ordinary farm, February status penalties, March surveillance encounter with seven original cues, skip/replay, and April recovery; exact cross-month reload.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
