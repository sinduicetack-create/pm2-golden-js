'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const {isDeepStrictEqual}=require('node:util')
const J=require('../rng/journey.cjs'),adultRoute=require('./standard-adult-route.cjs')
const args=process.argv.slice(2),visible=args.includes('--visible')
const [html,iso]=args.filter(x=>!x.startsWith('--'))
if(!html||!iso)throw Error('Pass personal HTML and original ISO for parity checks')
const url=x=>pathToFileURL(path.resolve(x)).href
const settle=p=>p.waitForFunction(()=>outfitDisc?.campaignReview&&Object.keys(scenePCM).length===31&&openingScene?.finale,{},{timeout:60000})
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 const issues=[]
 try{
  const p=await browser.newPage({offline:true,acceptDownloads:true,viewport:visible?null:{width:390,height:840},hasTouch:!visible})
  p.on('request',request=>{if(/^https?:/.test(request.url()))issues.push(request.url())})
  p.on('pageerror',err=>issues.push(err.message))
  const hit=id=>p.locator('#'+id)[visible?'click':'tap']()
  const adult=adultRoute().state
  const initial=J.fresh('Test','O')
  let funded=J.create('Test',false,'O')
  for(let n=0;n<30&&funded.gold<5100;n++){
   if(funded.phase==='announcement')funded=['continue','skip'].reduce(J.act,funded)
   funded=J.act(funded,'month:'+funded.queue.map((_,i)=>i===1?'free':'farm').join(','))
  }
  assert.ok(funded.gold>=5100&&funded.history.every(action=>!action.startsWith('grant')))
  const cases=async p=>p.evaluate(async ({adult,initial,duels})=>{
   const media=outfitDisc,results={}
   const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
   const encode=async x=>{
    if(x===null||x===undefined||typeof x!=='object')return x
    if(x instanceof Blob)return [x.size,await hash(await x.arrayBuffer())]
    if(ArrayBuffer.isView(x))return [x.length,await hash(x)]
    if(Array.isArray(x))return Promise.all(x.map(encode))
    const keys=Object.keys(x)
    return Object.fromEntries(await Promise.all(keys.map(async k=>[k,await encode(x[k])])))
   }
   const expect=async (key,x)=>{
    const value=await x
    if(value===null||value===undefined)throw Error('Missing '+key)
    results[key]=await encode(value)
   }
   for(const code of [1,24,26,38,39,63,73,74])for(const variant of [1,2,3])
    await expect('occupation:'+code+':'+variant,media.occupationArt({...adult,ending:{...adult.ending,code,variant}}))
   for(let planet=0;planet<10;planet++)await expect('marriage:'+planet,media.marriageArt(planet))
   for(const area of ['RPGE','RPGW','RPGS','RPGN1','RPGN2','RPGN3']){
    const map=await media.adventureMap(area);await expect(area,map)
    await expect(area+':day',media.adventureView(area,0,0,{column:8,row:8,facing:2},false,map))
    await expect(area+':night',media.adventureView(area,0,0,null,true,map))
   }
   await expect('north:flags',media.adventureMap('RPGN3',{northStairsSeen:true,northBridgeGone:true}))
   for(const fn of ['forestReader','treeReader','eastDragonReader','dragonBountyReader','westSignsReader','southSignsReader','southSpecialReader']){
    const result=await media[fn]()
    await expect(fn,typeof result==='function'
     ?fn==='treeReader'?result('Test'):fn==='eastDragonReader'?[1,2,3].map(result):
       fn==='forestReader'?result(1,1,0,1):typeof result
     :result)
   }
   const opening=await media.openingFinale()
   if(opening?.brushes?.length!==20)throw Error('Missing native O008 brush frames')
   await expect('opening-finale',opening)
   for(const n of [85,86,187,196,198])await expect('openingFace:'+n,media.openingFace(n))
   for(const n of duels)await expect('duelFace:'+n,media.duelFace(n))
   for(const kind of ['stairs','bridge'])await expect('north:'+kind,media.northernSequence(kind))
   await expect('dad',media.fatherTalkLine({segment:6,text:0x1190}))
   for(const n of [1,70,170,284])await expect('voice:'+n,media.fatherTalkVoice(n))
   for(const n of [285,309,349])await expect('endingVoice:'+n,media.endingAssessmentVoice(n))
   for(const phase of ['restaurant','hospital'])await expect('city:'+phase,media.cityServiceArt({...initial,phase}))
   await expect('city:plate',media.cityServiceArt({...initial,phase:'restaurant-result',mealReceipt:{id:39,unpaid:true}}))
   for(const age of [10,13,17])for(const form of ['slim','heavy'])
    await expect('original-empty-dress-layer:'+age+':'+form,media.portraitArt(51,age,form))
   await expect('martial award: champion',media.martialAwardDialogue({place:1,wins:4,champion:1,item:true},'Test'))
   await expect('martial award: runner-up',media.martialAwardDialogue({place:2,wins:3,champion:17},'Test'))
   await expect('review',media.campaignReview(adult))
   for(const {id,blob} of await media.musicArchive())await expect(id,blob)
   return results
  },{adult,initial,duels:Object.keys(require('../rng/martial-portraits.json')).slice(0,4).map(Number)})
  try{
   await p.goto(url(path.join(__dirname,'Journey.html')))
   if(visible)assert.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
   await p.locator('#discFile').setInputFiles(path.resolve(iso));await settle(p)
   const expected=await cases(p)
   await p.goto(url(html),{timeout:60000});await settle(p)
   const packed=await cases(p)
   assert.deepEqual(Object.keys(packed),Object.keys(expected))
   for(const key of Object.keys(expected))assert.ok(isDeepStrictEqual(packed[key],expected[key]),'ISO/personal mismatch: '+key)
   console.log(Object.keys(expected).length+' ISO/personal decoder outputs match in '+(visible?'4K Edge':'390px Edge touch'))
   assert.equal(await p.locator('#new,#lab').count(),0)
   assert.equal(await p.locator('#discTools').isVisible(),false)
   assert.equal(await p.locator('#discFile').evaluate(e=>e.files.length),0)
   await p.locator('#name').fill('Test');await p.selectOption('#blood','O')
   await hit('new-default')
   await p.waitForFunction(()=>scrollRun?.startStandard)
   await hit('openingScroll')
   if(await p.evaluate(()=>!!scrollRun))await hit('openingScroll')
   await p.waitForFunction(()=>current?.history[0]==='standard-v1')
   assert.deepEqual(await p.evaluate(()=>current),initial)
   assert.equal(await p.locator('#actions button[id$="-enable"]').count(),0)
   await hit('sceneAudio')
   await p.waitForFunction(()=>music.currentTime>0.1&&music.src===scenePCM.G07&&!music.paused)
   await hit('free')
   await p.waitForFunction(()=>music.src===scenePCM.G20&&!music.paused&&music.currentTime>0.07)
   await p.waitForFunction(()=>!activityMusic&&music.src===scenePCM.G07&&!music.paused)
   const ready=await p.evaluate(()=>current)
   for(const [job,track] of [['vacation-mountain','G19'],['vacation-coast','G18']]){
    await p.selectOption('#period0',job);await hit('confirm-first')
    await p.waitForFunction(id=>music.src===scenePCM[id]&&!music.paused&&music.currentTime>0.07,track)
    await p.waitForFunction(()=>!activityMusic)
   }
   await p.locator('#read').setInputFiles({name:'January.json',mimeType:'application/json',buffer:Buffer.from(J.save(ready))})
   await p.waitForFunction(history=>JSON.stringify(current?.history)===JSON.stringify(history),ready.history)
   await hit('adventurePlan')
   await p.waitForFunction(()=>adventureLab?.map&&document.querySelector('#adventureCanvas').dataset.position&&!adventureLab.busy)
   assert.equal(await p.locator('#forestTalk').isChecked(),true)
   assert.equal(await p.locator('#southSpecial').isChecked(),true)
   assert.equal(await p.locator('#forestTalk').isVisible(),false)
   await p.locator('#read').setInputFiles({name:'adult.json',mimeType:'application/json',buffer:Buffer.from(J.save(adult))})
   await p.waitForFunction(()=>current?.phase==='ending'&&typeof outfitDisc?.campaignReview==='function')
   await p.locator('#careerFace').waitFor()
   await hit('openCampaignReview')
   await p.waitForFunction(()=>document.querySelectorAll('#campaignReviewStats li').length===16)
   await hit('campaignReviewContinue')
   await p.waitForFunction(()=>music.src===scenePCM.G31&&!music.paused&&music.currentTime>0.08)
   await hit('campaignReviewClose')
   const download=p.waitForEvent('download');await hit('save');await (await download).path()
   await p.reload({timeout:60000});await settle(p);await hit('resume')
   assert.deepEqual(await p.evaluate(()=>current),adult)
   await p.locator('#read').setInputFiles({name:'funded.json',mimeType:'application/json',buffer:Buffer.from(J.save(funded))})
   await p.waitForFunction(gold=>current?.gold===gold,funded.gold)
   const shortcut=p.locator('#touch-shortcut')
   await shortcut.locator('xpath=ancestor::details/summary')[visible?'click':'tap']()
   await hit('touch-shortcut')
   for(const id of ['town','mystery','mystery-upper','buy51','back','back','wardrobe','wear51'])await hit(id)
   await p.waitForFunction(()=>document.querySelector('#outfitCanvas').dataset.outfit==='51'&&!document.querySelector('#wardrobeArt').hidden)
   const dressed=await p.evaluate(()=>current)
   assert.equal(dressed.gold,funded.gold-5000)
   assert.ok(dressed.bag.includes(51))
   await p.reload({timeout:60000});await settle(p);await hit('resume')
   assert.deepEqual(await p.evaluate(()=>current),dressed)
   await p.waitForFunction(()=>document.querySelector('#outfitCanvas').dataset.outfit==='51'&&!document.querySelector('#wardrobeArt').hidden)
   assert.deepEqual(issues,[])
   console.log('Offline without ISO picker: OP, full new-game preset, rest / mountain / coast / home audio, live expedition, adult review + credit audio, naturally funded outfit 51, export and reload.')
  }finally{await p.close()}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
