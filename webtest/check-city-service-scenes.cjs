'use strict'
const a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core')
const positional=process.argv.slice(2).filter(x=>!x.startsWith('--'))
const iso=positional[0],html=positional[1]??path.join(__dirname,'Journey-QA.html')
const visible=process.argv.includes('--visible'),mobile=!visible
if(!iso)throw Error('Pass Golden ISO and optional HTML path')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
 const p=await b.newPage({offline:true,acceptDownloads:true,hasTouch:mobile,viewport:visible?null:{width:390,height:850}})
 const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
 const snap=()=>p.evaluate(()=>current)
 const hit=id=>p.locator('[id="'+id+'"]')[mobile?'tap':'click']()
 await p.goto(pathToFileURL(path.resolve(html)).href)
 if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
 const disk=async()=>{await p.locator('#discFile').setInputFiles(path.resolve(iso));await p.waitForFunction(()=>!!outfitDisc)}
 const reload=async(expected=()=>snap())=>{
  const s=await expected()
  await p.reload();await hit('resume');a.deepEqual(await snap(),s)
 }
 const schedule=async key=>{
  for(const sel of await p.locator('#planner select:not(:disabled)').all())await sel.selectOption(key)
  await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
 }
 const see=async (face,plate,lines)=>{
  const s=await snap()
  await p.locator('#cityServiceFace[data-asset="'+face+'"]:visible').waitFor()
  const got=await p.evaluate(async()=>{
   const art=await outfitDisc.cityServiceArt(current)
   const pixels=(id,x,y,w,h)=>document.querySelector('#'+id).getContext('2d').getImageData(x,y,w,h).data
   const face=art.face.rgba,frame=art.frame.rgba,plate=art.plate?.rgba
   return [document.querySelector('#cityServiceFace').dataset.asset,document.querySelector('#cityServicePlate').dataset.asset??null,
    document.querySelector('#cityServiceLines').textContent===art.lines.join('\n'),art.lines.length,
    pixels('cityServiceFace',8,8,96,104).every((x,i)=>x===face[i]),
    pixels('cityServiceFace',0,0,112,8).every((x,i)=>x===frame[i]),
    !plate||pixels('cityServicePlate',0,0,200,128).every((x,i)=>x===plate[i])]
  })
  a.deepEqual(got,[face,plate,true,lines,true,true,true])
  a.deepEqual(await snap(),s);return s
 }
 await hit('new');await hit('town');await hit('restaurant')
 a.ok(await p.locator('#cityServiceScene').isHidden())
 await disk();await see('F064',null,3)
 // All three ordinary paid dishes. Fresh new games preserve independent dates and wallets.
 for(const [id,plate,count] of [[39,'E011C',4],[40,'E011B',4],[41,'E011A',5]]){
  if(id!==39){await p.reload();await hit('new');await disk();await hit('town');await hit('restaurant')}
  const before=await snap()
  await hit('restaurant-order:'+id);await see('F064',null,1)
  await hit('restaurant-confirm')
  const s=await see('F064',plate,count)
  a.equal(s.gold,before.gold-[80,120,200][id-39])
  const dl=p.waitForEvent('download');await hit('save');const file=await (await dl).path()
  await reload();await p.locator('#read').setInputFiles(file);await disk();await see('F064',plate,count)
  a.deepEqual(await snap(),s)
 }
 await p.reload();await hit('new');await disk()
 const meal=async()=>{await hit('town');await hit('restaurant');await hit('restaurant-order:41');await hit('restaurant-confirm')}
 for(let i=0;i<3;i++){
  await schedule('free');await meal()
  if(i<2){await hit('back');await hit('back')}
 }
 let s=await see('F064','E011A',1)
 a.equal(s.restaurantDebt,true);a.equal(s.unpaidMeals,1)
 await reload();await disk();a.deepEqual(await see('F064','E011A',1),s)
 await p.reload();await hit('new');await disk()
 await hit('health-enable');await hit('work-enable');await hit('care-enable')
 await hit('town');await hit('hospital');await see('F077',null,2);a.equal(await p.locator('#hospital-treat').count(),0)
 await hit('back');await hit('back')
 await schedule('farm');await schedule('farm')
 const before=await snap()
 a.ok(before.stress>before.stamina)
 await hit('town');await hit('hospital');await see('F077',null,3)
 await hit('hospital-treat');s=await see('F077',null,2)
 a.equal(s.hospitalReceipt.kind,'treated');a.equal(s.gold,before.gold-s.hospitalReceipt.cost)
 a.equal(s.stress,before.stress-s.hospitalReceipt.relief)
 await reload();await disk();a.deepEqual(await see('F077',null,2),s)
 await hit('back');a.ok(await p.locator('#cityServiceScene').isHidden())
 await p.reload();await hit('new');await disk()
 await hit('health-enable');await hit('work-enable');await hit('care-enable')
 await schedule('farm');await schedule('farm')
 await hit('town');await hit('arms');await hit('buy5');await hit('back')
 const broke=await snap();a.equal(broke.gold,50)
 await hit('hospital');await see('F077',null,3)
 await hit('hospital-treat');s=await see('F077',null,1)
 a.equal(s.hospitalReceipt.kind,'insufficient');a.equal(s.gold,broke.gold);a.equal(s.stress,broke.stress)
 await reload();await disk();a.deepEqual(await see('F077',null,1),s)
 a.deepEqual(bad,[])
 console.log(JSON.stringify({profile:visible?'4K Edge':'390px Edge touch',paidMeals:3,unpaid:1,doctorHealthyTreatedAndInsufficient:true,
  localOriginalFaceFramePlatePixels:true,originalCueRoundTrip:true}))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
