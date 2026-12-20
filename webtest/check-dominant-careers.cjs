'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url'),Journey=require('../rng/journey.cjs')
const route=require('./dominant-career-route.cjs'),registry=require('../rng/dominant-career-scenes.json')
const iso=process.argv.slice(2).find(x=>!x.startsWith('--')),visible=process.argv.includes('--visible')
const only=process.argv.find(x=>x.startsWith('--only='))?.slice(7),url=pathToFileURL(path.join(__dirname,'Journey-QA.html')).href
if(!iso)throw Error('Pass Golden ISO')
const expected={martial:[40,3,300],martialLow:[44,1,80],magic:[50,1,180],magicLow:[52,3,40],
 social:[59,3,80],socialLow:[62,3,30],household:[63,3,50]}
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
 for(const kind of only?[only]:Object.keys(expected)){
  const p=await b.newPage({offline:true,acceptDownloads:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}})
  const hit=id=>p.locator('[id="'+id+'"]')[visible?'click':'tap'](),errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(8500);await p.goto(url)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  const snap=()=>p.evaluate(()=>current)
  const checkError=async()=>a.equal(await p.locator('#error').textContent(),'')
  const disk=async()=>{
   await p.locator('#discFile').setInputFiles(path.resolve(iso));await p.waitForFunction(()=>!!outfitDisc)
  }
  const reload=async()=>{
   const snapshot=await snap()
   await p.reload();await hit('resume');await checkError();a.deepEqual(await snap(),snapshot)
  }
  const plan=route(kind)
  await p.locator('#name').fill(plan.state.daughter)
  await p.selectOption('#blood',plan.state.blood)
  await hit('new')
  for(const [i,action] of plan.actions.entries()){
   if(['continue','skip','work-enable','adulthood'].includes(action))await hit(action)
   else {
    const fields=p.locator('#planner select')
    if(!await fields.count()){
     const snapshot=await snap()
     throw Error(JSON.stringify({kind,i,action,date:snapshot?.date,phase:snapshot?.phase,
      error:await p.locator('#error').textContent(),options:await p.locator('#actions').innerText()}))
    }
    await fields.first().selectOption(action);await hit('confirm-first')
   }
   await checkError()
   if(i>0&&i%120===0)await reload()
  }
  let end=await snap()
  const {code,variant,occupationScore}=end.ending
  a.deepEqual([code,variant,occupationScore],expected[kind])
  a.deepEqual(end,plan.state)
  await disk()
  const portrait='F'+String(registry[code][2][variant-1][0]).padStart(3,'0')
  const rendered=async()=>{
   await p.locator('#careerFace[data-asset="'+portrait+'"]').waitFor()
   for(const [id,asset] of [['careerTitle','Z074'],['careerBackdrop','W017A']])
    await p.locator('#'+id+'[data-asset="'+asset+'"]').waitFor()
   return p.evaluate(async()=>{
    const art=await outfitDisc.occupationArt(current)
    const pixels=(id,img)=>{const c=document.getElementById(id);return c.width===img.width&&c.height===img.height&&
     c.getContext('2d').getImageData(0,0,img.width,img.height).data.every((x,i)=>x===img.rgba[i])}
    const view=document.querySelector('#event')
    return {title:view.dataset.occupation,lines:view.textContent.split('\n').slice(1),
     original:pixels('careerTitle',art.title)&&pixels('careerBackdrop',art.backdrop)&&pixels('careerFace',art.pic)}
   })
  }
  const original=await rendered()
  a.ok(original.title&&original.original)
  a.ok(original.lines.length>=3&&original.lines.every(l=>l.length>=4&&!/[�]|%s/.test(l)))
  const dl=p.waitForEvent('download');await hit('save');const file=await (await dl).path()
  await reload();await p.locator('#read').setInputFiles(file);await checkError()
  a.deepEqual(await snap(),end)
  await disk();a.deepEqual(await rendered(),original)
  if(kind==='martial'){
   // Isolated media-coverage pass. These snapshots never enter the saved game.
   const coverage=await p.evaluate(async end=>{
    const results=[]
    for(let code=39;code<=63;code++)for(let variant=1;variant<=3;variant++){
     const art=await outfitDisc.occupationArt({...end,ending:{code,variant}})
     results.push([code,variant,art.jobName,art.face,art.lines.length,art.title?.width,art.backdrop?.width,
      !!art.pic&&art.lines.every(s=>s.length>0&&!s.includes('�')&&!s.includes('%s'))])
    }
    return results
   },end)
   for(const [code,variant,title,face,n,w1,w2,ok] of coverage){
    a.ok(title&&n>=3&&w1===640&&w2===640&&ok,JSON.stringify([code,variant,title,n,w1,w2,ok]))
    a.equal(face,'F'+String(registry[code][2][variant-1][0]).padStart(3,'0'))
   }
   a.deepEqual(await snap(),end)
   console.log(coverage.length+' isolated original title/narrative/portrait combinations rendered without changing a save.')
  }
  a.deepEqual(errors,[])
  console.log(kind+' '+code+' v'+variant+': '+original.title+', score '+occupationScore+'; normal adulthood, local visuals and exact JSON reload')
  await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
