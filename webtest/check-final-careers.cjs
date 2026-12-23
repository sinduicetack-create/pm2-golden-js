'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const Journey=require('../rng/journey.cjs'),{finalCareerRoute,routes,expected}=require('./final-career-route.cjs')
const iso=process.argv.slice(2).find(x=>!x.startsWith('--')),visible=process.argv.includes('--visible')
const only=process.argv.find(x=>x.startsWith('--only='))?.slice(7)
const url=pathToFileURL(path.join(__dirname,'Journey-QA.html')).href
if(!iso)throw Error('Pass Golden ISO')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{for(const kind of only?only.split(','):Object.keys(routes)){
  const p=await b.newPage({offline:true,acceptDownloads:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}})
  const hit=id=>p.locator('[id="'+id+'"]')[visible?'click':'tap'](),errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(10000);await p.goto(url)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  const snap=()=>p.evaluate(()=>current)
  const disk=async()=>{
   await p.locator('#discFile').setInputFiles(path.resolve(iso));await p.waitForFunction(()=>!!outfitDisc)
  }
  const reload=async()=>{
   const snapshot=await snap()
   await p.reload();await hit('resume');a.deepEqual(await snap(),snapshot)
  }
  const plan=finalCareerRoute(kind)
  await p.locator('#name').fill(plan.state.daughter)
  await p.selectOption('#blood',plan.state.blood)
  await hit('new')
  // Replay the ordinary rendered controls in bounded batches. The driver
  // never calls the engine or assigns current, attributes, RNG or saves.
  const actions=plan.actions.slice(0,-1)
  for(let offset=0;offset<actions.length;offset+=60){
   await p.evaluate(actions=>{
    for(const action of actions){
     const select=document.querySelector('#planner select')
     const button=document.getElementById(action)
     if(button&&!button.disabled&&button.getClientRects().length)button.click()
     else if(select&&[...select.options].some(x=>x.value===action)){
      select.value=action
      document.getElementById('confirm-first').click()
     }else throw Error(JSON.stringify({action,date:current.date,phase:current.phase,error:document.querySelector('#error').textContent}))
     const err=document.querySelector('#error').textContent
     if(err)throw Error(JSON.stringify({action,date:current.date,err}))
    }
   },actions.slice(offset,offset+60))
   if(offset===120)await reload()
  }
  a.deepEqual(await snap(),plan.before)
  await hit('adulthood')
  const end=await snap(),{code,variant,occupationScore}=end.ending
  a.deepEqual([code,variant,occupationScore],expected[kind])
  a.deepEqual(end,plan.state)
  a.deepEqual(Journey.load(Journey.save(end)),end)
  await disk()
  const presentationCode=Journey.careerPresentationCode(end)
  const rendered=async()=>{
   try{await p.locator('#careerFace:visible').waitFor()}catch(e){
    const outcome=await p.evaluate(async selected=>{try{await outfitDisc.occupationArt({...current,ending:{...current.ending,code:selected}});return document.querySelector('#event').textContent}catch(err){return err.stack}},presentationCode)
    throw Error(kind+': '+outcome,{cause:e})
   }
   if(presentationCode===74){
    const buttons=p.locator('#careerCueControls button')
    const compare=index=>p.evaluate(async index=>{
     const art=await outfitDisc.occupationArt({...current,ending:{...current.ending,code:74}})
     const stage=art.stages.at(index),img=stage.art??stage.pic
     const canvas=document.querySelector(stage.art?'#careerBackdrop':'#careerFace')
     const data=canvas.getContext('2d').getImageData(0,0,img.width,img.height).data
     return {original:!canvas.hidden&&data.every((x,i)=>x===img.rgba[i]),
      face:canvas.dataset.asset,title:document.querySelector('#event').dataset.occupation,
      text:document.querySelector('#event').textContent.endsWith(stage.line??art.jobName),lines:art.lines.length,total:art.stages.length,
      cardAt:art.stages.findIndex(x=>x.asset==='W017C/Z060')}
    },index)
    const initial=await compare(0)
    a.equal(initial.lines,42);a.equal(initial.total,43);a.equal(initial.original,true);a.equal(initial.text,true)
    for(let i=1;i<initial.total;i++){
     await buttons.nth(1)[visible?'click':'tap']()
     if(i===initial.cardAt){
      const card=await compare(i)
      a.equal(card.original,true);a.equal(card.face,'W017C/Z060')
     }
    }
    const final=await compare(-1)
    a.equal(final.original,true);a.equal(final.text,true);a.equal(final.face,'Z075/FRM02/F'+(187+end.planet))
    a.ok(await p.locator('#careerFace').isHidden());a.ok(await buttons.nth(1).isDisabled())
    await buttons.nth(0)[visible?'click':'tap']()
    const prev=await compare(-2)
    a.equal(prev.original,true);a.equal(prev.text,true)
    a.deepEqual(await snap(),end)
    return initial
   }
   for(const [id,asset] of [['careerTitle','Z074'],['careerBackdrop','W017A']])
    await p.locator('#'+id+'[data-asset="'+asset+'"]:visible').waitFor()
   return p.evaluate(async selected=>{
    const careers=selected===current.ending.code?current:{...current,ending:{...current.ending,code:selected}}
    const art=await outfitDisc.occupationArt(careers)
    const pixels=(id,img)=>{const c=document.getElementById(id);return c.width===img.width&&c.height===img.height&&
     c.getContext('2d').getImageData(0,0,img.width,img.height).data.every((x,i)=>x===img.rgba[i])}
    const view=document.querySelector('#event')
    return {title:view.dataset.occupation,face:art.face,lines:art.lines.length,
     text:view.textContent.endsWith('\n'+art.lines.join('\n'))&&art.lines.every(l=>l.length>0&&!/%s|\uFFFD/.test(l)),
     diagnostic:art.lines.map(l=>[l.length,l.includes('%s'),l.includes('\uFFFD')]),
     original:pixels('careerTitle',art.title)&&pixels('careerBackdrop',art.backdrop)&&pixels('careerFace',art.pic)}
   },presentationCode)
  }
  const original=await rendered()
  a.ok(original.title&&original.original&&original.text&&original.lines>=3,JSON.stringify(original))
  if(kind==='artsJester'){
   // Registry coverage is isolated media decoding, not another natural run.
   const failed=await p.evaluate(async()=>{
    const failed=[]
    for(let code=1;code<=74;code++)for(let variant=1;variant<=3;variant++){
     const art=await outfitDisc.occupationArt({...current,ending:{code,variant}})
     if(!art.pic||art.lines.length<3||art.lines.some(l=>l.length<2||/%s|�/.test(l))||
        (code===74?art.lines.length!==42||art.stages?.length!==43||art.finalBackdrop?.width!==640:
         art.title?.width!==640||art.backdrop?.width!==640))failed.push([code,variant])
    }
    return failed
   })
   a.deepEqual(failed,[])
   a.deepEqual(await snap(),end)
   console.log('222 isolated ISO occupation media paths decoded with no change to the actual save.')
  }
  const dl=p.waitForEvent('download');await hit('save');const file=await (await dl).path()
  await reload();await p.locator('#read').setInputFiles(file)
  a.equal(await p.locator('#error').textContent(),'');a.deepEqual(await snap(),end)
  await disk();a.deepEqual(await rendered(),original)
  a.deepEqual(errors,[])
  console.log(JSON.stringify({kind,code,variant,occupationScore,presentationCode,face:original.face,actions:plan.actions.length,
   originalPixelNarrativeAndReload:true}))
  await p.close()
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
