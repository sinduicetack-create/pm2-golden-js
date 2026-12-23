'use strict'
const a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=!visible
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
 for(const mode of ['original','legacy','off']){
  const rules=mode!=='off'
  const p=await b.newPage({offline:true,viewport:visible?null:{width:390,height:850},hasTouch:mobile})
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const hit=id=>p.locator('[id="'+id+'"]')[mobile?'tap':'click']()
  const snap=()=>p.evaluate(()=>current)
  const month=async job=>{
   for(const l of await p.locator('#planner select').all())await l.selectOption(job)
   await hit('confirm');a.equal(await p.locator('#error').textContent(),'')
  }
  const reload=async()=>{
   const before=await snap()
   await p.reload();await hit('resume');a.deepEqual(await snap(),before)
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  for(const id of ['new','health-enable','allowance-outing-enable',...(rules?['rest-outing-enable']:[]),...(mode==='original'?['allowance-market-enable']:[])])await hit(id)
  await month('farm');await month('farm')
  for(const id of ['father-talk','father-allowance','back','back'])await hit(id)
  const before=await snap();a.deepEqual([before.date.month,before.gold,before.parentalAllowanceRebel],[2,530,true])
  await reload()
  for(const [i,date] of [10,20,31].entries()){
   await hit('free');const after=await snap(),last=after.log.at(-1)
   a.deepEqual([after.date.month,after.date.day,last.job],[3,date,'free'])
   a.equal(after.gold,rules?[430,310,310][i]:500)
   a.equal(after.stress,(mode==='original'?[98,8,2]:[98,48,2])[i])
   if(rules&&i<2){
    a.deepEqual([last.restOuting.date,last.restOuting.kind,last.restOuting.id,last.restOuting.paid],
     [after.date,i===0?'clothes':'general',i===0?44:18,i===0?70:120])
    a.equal(after.parentalAllowanceRebel,undefined)
    a.match(await p.locator('#notes').textContent(),/休息後外出/)
   }else a.equal(last.restOuting,undefined)
   await reload()
  }
  await month('free')
  const s=await snap()
  a.deepEqual([s.date.month,s.gold,s.allowanceOutings??0],[4,rules?280:470,rules?2:0])
  a.ok(s.log.slice(-3).every(x=>!x.restOuting));await reload()
  a.deepEqual(errors,[])
  await p.close()
 }
 console.log('Ordinary work → allowance → free rest: paid March 10 & 20, original doll fatigue relief, exact replay, no repeats in April and old rules unchanged.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
