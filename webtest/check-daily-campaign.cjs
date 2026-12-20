'use strict'
const a=require('node:assert/strict'),J=require('../rng/journey.cjs'),path=require('node:path')
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url')
if(!process.argv[2])throw Error('Pass the original Golden ISO')
function autumn(){
 let s=J.create('Olive')
 for(let i=0;i<11;i++){
  if(s.phase==='announcement')s=J.act(J.act(s,'continue'),'skip')
  s=J.act(s,'month:farm,farm,free')
 }
 return s
}
;(async()=>{
 const visible=process.argv.includes('--visible'),hasTouch=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch,viewport:visible?null:hasTouch?{width:390,height:850}:{width:1600,height:850}})
  const bad=[],hit=id=>{const l=p.locator('[id="'+id+'"]');return hasTouch?l.tap():l.click()}
  const state=()=>p.evaluate(()=>current)
  const phase=async want=>a.equal((await state()).phase,want)
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  await p.goto(pathToFileURL(path.join(__dirname,'Journey.html')).href)
  await p.locator('#read').setInputFiles({name:'autumn.json',mimeType:'application/json',buffer:Buffer.from(J.save(autumn()))})
  await phase('plan')
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  if(hasTouch)a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await hit('father-talk');await hit('father-recent');await hit('back')
  await hit('father-allowance');await hit('back');await hit('back')
  a.equal((await state()).fatherTalkCount,2)
  await hit('castle');await hit('castle-guard');const relation=(await state()).guardRelationship;await hit('back')
  await hit('town');await hit('clothes');await hit('buy45');await hit('back');await hit('back')
  // Fund this acceptance scenario using the UI's existing Mystery Shop.
  if(hasTouch){await p.locator('#planner summary').tap();await hit('touch-shortcut')}
  else await p.keyboard.press('Control+z')
  await hit('town');await hit('mystery');await hit('grant10');await phase('plan')
  await hit('wardrobe');await hit('season-enable');await hit('back');await hit('daily-visitors-enable')
  const schedule=async jobs=>{
   for(const [i,job] of jobs.entries())await p.selectOption('#period'+i,job)
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  await schedule(['farm','free','church']);await phase('visiting-merchant')
  const offered=(await state()).gold
  await hit('merchant-offer:50');await phase('visiting-merchant-offer')
  const saved=J.save(await state());await p.reload();await hit('resume')
  a.equal(J.save(await state()),saved)
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]))
  await p.waitForFunction(()=>!!outfitDisc)
  await hit('merchant-cancel');a.equal((await state()).gold,offered)
  await hit('merchant-offer:50');await hit('merchant-confirm');await phase('plan')
  a.equal((await state()).gold,offered-4000)
  await hit('wardrobe');await hit('wear50');await hit('back')
  await schedule(['free','farm','free'])
  const winter=(await state()).phase==='seasonal'
  a.equal(winter,true)
  if(winter){a.equal((await state()).pendingSeason.target,45);await hit('season-wear')}
  await phase('plan')
  const beforeParent=await state()
  a.equal(beforeParent.merchantVisits,1)
  a.equal(beforeParent.fatherAllowanceDate,12101130)
  a.equal(beforeParent.familyRelation,0)
  a.deepEqual([beforeParent.fatherRecentCount,beforeParent.fatherAllowanceCount],[1,1])
  await hit('father-talk');await hit('father-recent');await phase('father-reply')
  const originalLine=await p.evaluate(()=>outfitDisc.fatherTalkLine(current.fatherReply));a.ok(originalLine.length>3)
  await p.waitForFunction(line=>document.getElementById('event').textContent.includes(line),originalLine)
  a.equal((await state()).familyRelation,1)
  await hit('back');await hit('father-recent');a.equal((await state()).familyRelation,1)
  await hit('back');await hit('father-allowance')
  const allowanceLine=await p.evaluate(()=>outfitDisc.fatherTalkLine(current.fatherReply));a.ok(allowanceLine.length>3)
  await p.waitForFunction(line=>document.getElementById('event').textContent.includes(line),allowanceLine)
  const parent=await state()
  a.deepEqual([parent.fatherTalkCount,parent.fatherRecentCount,parent.fatherAllowanceCount],[5,3,2])
  a.equal(parent.gold,beforeParent.gold-30);a.equal(parent.stress,Math.max(0,beforeParent.stress-20))
  await hit('back');a.equal(await p.locator('#father-allowance').count(),0);await hit('back')
  const final=await state()
  a.deepEqual(final.date,{year:1211,month:1,day:31})
  a.deepEqual(final.bag,[45,50]);a.equal(final.guardRelationship,relation);a.equal(final.outfit,winter?45:50)
  await p.reload();await hit('resume');a.deepEqual(await state(),final)
  a.deepEqual(bad,[])
  console.log('Cross-year linked campaign; father/daughter, guard, shop, rest, merchant, wardrobe, exact reload; cold event:',winter)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
