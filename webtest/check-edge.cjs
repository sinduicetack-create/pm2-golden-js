const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs')
const root=path.resolve(__dirname,'../private-artifacts')
fs.mkdirSync(root,{recursive:true})
const url=require('url').pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,downloadsPath:root})
 try{
 console.log('Edge',browser.version())
 for(const mode of ['lab','normal','skip']){
  const touch=mode==='lab',width=touch?390:1280
  const ctx=await browser.newContext({hasTouch:touch,viewport:{width,height:820},offline:true})
  const bad=[]
  ctx.on('request',r=>{if(!r.url().startsWith('edge://')&&!r.url().startsWith('blob:')&&r.url()!==url)bad.push(r.url())})
  async function open(){
   const p=await ctx.newPage();p.setDefaultTimeout(3500);p.on('pageerror',e=>bad.push(e.message));await p.goto(url);return p
  }
  let p=await open()
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pm2-journey-v1')).state)
  async function click(id){
   await p.locator('#'+id)[touch?'tap':'click']()
   assert.equal(await p.locator('#error').innerText(),'')
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  async function checkpoint(stage){
   const pending=p.waitForEvent('download')
   await click('save')
   const bytes=fs.readFileSync(await (await pending).path())
   const expected=await state()
   await p.close();p=await open()
   await p.locator('#read').setInputFiles({name:'test.json',mimeType:'application/json',buffer:bytes})
   await p.locator('#game').waitFor()
   assert.deepEqual(await state(),expected)
   await p.locator('#read').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')})
   await p.locator('#error').waitFor();assert.deepEqual(await state(),expected)
   console.log(mode,width,stage,expected.phase,expected.gold,expected.seed)
  }
  if(touch){
   await click('new')
   await click('town');await click('clothes')
   assert.match(await p.locator('#buy44').innerText(),/70G/)
   await click('buy44');await click('buy45')
   assert.deepEqual((await state()).bag,[44,45])
   assert.equal((await state()).gold,310)
   assert.equal((await state()).outfit,undefined)
   await click('back');await click('back');await click('wardrobe')
   await click('wear44')
   assert.match(await p.innerText('#event'),/夏服/)
   await checkpoint('wardrobe')
   await click('wear45');await click('back')
   assert.match(await p.innerText('#info'),/冬服/)
   await click('wardrobe');await click('wear43');await click('season-enable');await click('back')
   for(let i=0;i<11;i++){
    if((await state()).phase==='announcement'){await click('continue');await click('skip')}
    await click('confirm')
   }
   assert.equal((await state()).pendingSeason.kind,'cold')
   assert.equal(await p.locator('#season-wear').count(),1)
   await checkpoint('seasonal choice')
   await click('season-wear')
   assert.equal((await state()).outfit,45)
   assert.equal((await state()).monthClosed,true)
   await p.close();p=await open();await click('new')
   const original=await state()
   const plan=async jobs=>{
    for(const [i,job] of jobs.entries())await p.selectOption('#period'+i,job)
    await p.tap('#confirm')
   }
   await plan(['magic','magic','magic'])
   assert.match(await p.innerText('#error'),/學費/)
   assert.deepEqual(await state(),original)
   await plan(['church','farm','poetry'])
   await checkpoint('mixed')
   assert.equal((await state()).gold,212)
   await p.reload();await click('resume')
   await p.locator('#planner summary').tap()
   await click('touch-shortcut')
   assert.equal(await p.getAttribute('#touch-shortcut','aria-pressed'),'true')
   await click('touch-shortcut');await click('town')
   assert.equal(await p.locator('#mystery').count(),0)
   await click('back')
   await p.locator('#planner summary').tap();await click('touch-shortcut')
   await click('town');await click('mystery');await click('grant1')
   assert.equal((await state()).gold,1212)
   await click('town');assert.equal(await p.locator('#mystery').count(),0)
   await click('back')
   await p.close();p=await open()
  }
  if(mode==='normal'){
   await click('new')
   await click('town')
   assert.equal(await p.locator('#mystery').count(),0)
   await click('back')
   await click('town');await click('arms');await click('buy2')
   await checkpoint('bag')
   assert.deepEqual((await state()).bag,[2])
   await p.click('#buy15');assert.equal((await state()).gold,460)
   await click('back');await click('church-visit');await click('donate');await click('back');assert.equal((await state()).gold,360)
   await click('back');await click('gear2')
   await checkpoint('equipped')
   assert.equal((await state()).weapon,2)
   await click('gear2');assert.equal((await state()).weapon,null)
   await p.close();p=await open();await click('new')
   await p.keyboard.press('Control+z')
   await click('town');await click('mystery')
   await checkpoint('hidden shop')
   await click('grant1')
   assert.equal((await state()).gold,1500)
   await click('town')
   assert.equal(await p.locator('#mystery').count(),0)
   await click('back')
   await p.keyboard.press('Control+z')
   await click('town');await click('mystery');await click('grant10')
   await p.keyboard.press('Control+z')
   await click('town');await click('mystery');await click('mystery-upper')
   await click('buy51');await click('buy52');await click('back');await click('mystery-lower')
   await click('buy53');await click('back');await click('back')
   await click('wardrobe');await click('wear53')
   await checkpoint('mystery wardrobe')
   assert.deepEqual((await state()).bag,[51,52,53])
   assert.equal((await state()).outfit,53)
   await p.close();p=await open()
  }
  await click(touch?'lab':'new')
  for(let i=0;i<27;i++)await click(['nursery','farm','science'][i]||'free')
  await checkpoint('September');await click('continue')
  if(mode==='skip'){await click('skip');for(let i=0;i<3;i++)await click('free')}
  else{
   await click('enter');await click('festival-arena');await click('festival-fight')
   if(touch)await click('hit')
   await checkpoint('combat')
   for(let i=0;(await state()).phase==='battle'&&i<45;i++)await click('hit')
   await checkpoint('paid')
   assert.equal((await state()).awards[0].wins,touch?4:0)
   await click('return')
  }
  await checkpoint('October')
  assert.equal((await state()).annual,1)
  await click('free');assert.equal((await state()).date.month,11)
  assert.deepEqual(bad,[])
  await ctx.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

