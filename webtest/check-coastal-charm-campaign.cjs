'use strict'
const a=require('node:assert/strict'),J=require('../rng/journey.cjs'),grown=require('../rng/guardian-trained-route.cjs')
const {chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url')
// Deterministic earlier combat replay; browser testing begins at home with the spoils.
// No inserted stats, book-kept items, seeds or flags.
function earnedCharm(){
 let s=grown(false).state
 for(const x of ['health-enable','care-enable','vacation-enable','trail-carry-enable'])s=J.act(s,x)
 for(let n=0;n<22;n++){
  if(s.phase==='announcement')s=J.act(J.act(s,'continue'),'skip')
  s=J.act(s,n%3===0?'farm':'free')
 }
 for(const x of ['expedition-south','south-special-open:11:23','south-special-choice:2','forest-hit','forest-hit',
  'forest-battle-continue','expedition-return:11'])s=J.act(s,x)
 a.deepEqual([s.phase,s.date.month,s.date.day,s.coastalCharmCount,s.bag.includes(29)],['plan',1,20,1,true])
 return s
}
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:mobile?{width:390,height:850}:{width:1600,height:850}})
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  const hit=id=>mobile?p.tap('#'+id):p.click('#'+id)
  p.setDefaultTimeout(8000)
  await p.goto(pathToFileURL(path.join(__dirname,'Journey-QA.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  const before=earnedCharm(),legacy=J.act(before,'vacation-coast')
  // Replaying a pre-opt-in save cannot retroactively use a charm.
  a.deepEqual(J.load(J.save(legacy)),legacy);a.equal(legacy.coastalCharmCount,1)
  await p.locator('#read').setInputFiles({name:'replayed-south-spoils.json',mimeType:'application/json',buffer:Buffer.from(J.save(before))})
  await p.waitForFunction(()=>current?.phase==='plan')
  await hit('coastal-charm-enable')
  await p.selectOption('#period0','vacation-coast');await hit('confirm')
  const snap=()=>p.evaluate(()=>current)
  const after=await snap()
  a.deepEqual([after.coastSpriteVisits,after.coastalCharmCount,after.bag.includes(29),after.log.at(-1).vacation.coastalCharm],
   [1,0,false,{removed:1,charm:50,sense:20}])
  a.equal(after.gold,before.gold-J.vacationFee(before.age))
  a.match(await p.locator('#notes').textContent(),/海邊奇遇/)
  await p.reload();await hit('resume');a.deepEqual(await snap(),after)
  await p.selectOption('#period0','vacation-coast');await p.selectOption('#period1','free');await p.selectOption('#period2','free');await hit('confirm')
  const feb=await snap()
  a.deepEqual([feb.date.month,feb.coastSpriteVisits,feb.log.at(-3).vacation.coastalCharm],[2,1,undefined])
  await p.reload();await hit('resume');a.deepEqual(await snap(),feb)
  a.deepEqual(bad,[])
  console.log('Edge: south reward replay -> seaside bonus -> January save/reload -> February no-repeat and save/reload.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
