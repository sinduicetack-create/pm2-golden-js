'use strict'
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path')
const {pathToFileURL}=require('node:url'),{settleOutcomes}=require('../rng/settlement.cjs')
const unlock={
 10:['housework','nursery','job34','farm','church','job37'],11:['job38','hairdresser'],12:['job39','job40'],
 13:['job41'],14:['job42','job43'],15:['job44'],16:['nightclub'],17:[],18:[]
}
;(async()=>{
 const visible=process.argv.includes('--visible'),mobile=process.argv.includes('--mobile')
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]})
 try{
  const p=await b.newPage({offline:true,hasTouch:mobile,viewport:visible?null:mobile?{width:390,height:850}:{width:1600,height:850}})
  const bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url())})
  const hit=id=>mobile?p.tap('#'+id):p.click('#'+id)
  const snap=()=>p.evaluate(()=>current)
  const options=()=>p.locator('#period0 option').evaluateAll(a=>a.map(x=>x.value).filter(x=>x==='housework'||x==='farm'||x==='nursery'||x==='church'||x==='hairdresser'||x==='nightclub'||/^job\d+/.test(x)))
  const history=new Map(),ages=new Set(),all=Object.values(unlock).flat()
  let promoted=false,observedRaisedWage=false
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await hit('new');await hit('work-enable')
  if(visible)a.ok(await p.evaluate(()=>screen.width*devicePixelRatio>=3000&&innerWidth>=1200))
  for(let m=0;m<=96;m++){
   if((await snap()).phase==='announcement'){await hit('continue');await hit('skip')}
   const s=await snap()
   if(s.age===18&&s.monthClosed)break
   const available=all.filter(j=>Object.entries(unlock).some(([age,row])=>s.age>=Number(age)&&row.includes(j)))
   a.deepEqual(await options(),available)
   ages.add(s.age)
   const todo=available.filter(j=>!history.has(j)).slice(0,2)
   const jobs=todo.length?[...todo,'free','free'].slice(0,3):s.age===10&&!observedRaisedWage?['farm','free','farm']:['free','free','free']
   for(const [i,j] of jobs.entries())await p.selectOption('#period'+i,j)
   await hit('confirm')
   a.equal(await p.locator('#error').textContent(),'')
   const after=await snap()
   for(const log of after.log.slice(-3)){
    if(!all.includes(log.job))continue
    a.ok(log.work>0)
    a.equal(log.experienceAfter,log.experienceBefore+Number(log.wins>0))
    if(log.job==='housework')a.equal(log.delta,0)
    else{
     const flags=Array.from({length:log.work},(_,i)=>i<log.wins)
     a.equal(log.delta,settleOutcomes(flags,log.rate).wage)
    }
    history.set(log.job,log)
    if(log.job==='farm'&&log.rate===12&&log.experienceBefore>=10)observedRaisedWage=true
    if(log.job==='farm'&&log.experienceBefore===9&&log.experienceAfter===10&&!promoted){
     promoted=true
     a.equal(log.rate,10)
     a.match(await p.locator('#notes').textContent(),/下期 12G/)
     await p.reload();await hit('resume')
     a.deepEqual(await snap(),after)
    }
   }
  }
  a.ok(promoted&&observedRaisedWage)
  a.deepEqual([...ages],[10,11,12,13,14,15,16,17])
  const final=await snap()
  a.equal(final.age,18)
  a.deepEqual([...history.keys()].sort(),all.slice().sort())
  a.ok(await p.locator('#adulthood').isVisible())
  const farm=final.log.filter(x=>x.job==='farm'&&typeof x.rate==='number')
  console.log('Edge ordinary character 10 to 18; all 15 entries; farm XP and rate before/after promotion:',farm.filter(x=>x.experienceBefore>=9).slice(0,4).map(x=>[x.experienceBefore,x.experienceAfter,x.rate,x.delta]))
  a.deepEqual(bad,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
