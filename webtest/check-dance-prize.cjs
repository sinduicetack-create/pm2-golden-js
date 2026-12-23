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
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  await hit('new')
  for(const id of ['festival-art-enable','work-enable','dance-prize-enable','town','clothes','buy46','back','back'])await hit(id)
  let won=false
  for(let month=0;month<90;month++){
   let state=await snap()
   if(state.phase==='announcement'){
    await hit('continue')
    if(month>25&&await p.locator('#festival-dance').count()){
     const before=await reload()
     await enable()
     for(const id of ['festival-dance','festival-dress:46','festival-dance-perform'])await hit(id)
     await track('G26')
     const after=await reload(),result=after.festivalResult
     a.equal(after.gold,Math.min(99999,before.gold+result.prize))
     if(result.winners[2]===1){
      a.match(await p.locator('body').innerText(),/貴婦人的戒指。 氣質 \+25/)
      a.deepEqual([after.date.year,result.prize,after.temperament,after.bag.at(-1)],
                  [1216,3000,before.temperament+25,33])
      await enable();await track('G26')
      await hit('festival-return-plan');await track('G06')
      a.equal((await snap()).queue[0].lo,2)
      for(let i=0;i<4;i++)await plan([])
      const january=await reload()
      a.deepEqual(january.date,{year:1217,month:1,day:31})
      a.ok(january.bag.includes(33))
      a.equal(january.temperament,after.temperament)
      won=true;break
     }
     a.equal(after.temperament,before.temperament)
     a.ok(!after.bag.includes(33))
     await hit('festival-return-plan')
    }else await hit('skip')
    state=await snap()
   }
   const art=state.artHidden??0
   const kind=art<100&&state.gold>1300?'painting':state.age>=15&&state.charm<280?'job44':art<100?'farm':'free'
   await plan([kind,kind,'free'])
  }
  a.ok(won);a.deepEqual(errors,[])
  console.log('Original festival prize: earned dance championship in 1216, 3000G and temperament +25, then exact January 1217 replay.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
