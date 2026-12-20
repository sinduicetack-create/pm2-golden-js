'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try {
  const p=await b.newPage({offline:true,viewport:{width:390,height:850},hasTouch:true})
  const bad=[];p.on('pageerror',e=>bad.push(e.message))
  await p.goto(pathToFileURL(path.resolve(__dirname,'Journey-QA.html')).href)
  await p.tap('#new')
  const setup=await p.evaluate(()=>{
   function click(id){const btn=document.getElementById(id);if(!btn)throw Error('Missing '+id);btn.click()}
   function ready(){if(current.phase==='announcement'){click('continue');click('skip')}}
   let months=0,worked=0
   while(!(current.age>=14&&current.conversationHidden>=40)&&months++<90){
    ready()
    const job=Journey.tavernAvailable(current)?'job43':'farm'
    if(job==='job43')worked++
    document.getElementById('period0').value=job
    click('confirm')
    if(document.getElementById('error').textContent)throw Error(document.getElementById('error').textContent)
   }
   return {age:current.age,skill:current.conversationHidden,worked,cheats:current.history.some(x=>x.includes('grant'))}
  })
  assert(setup.age>=14&&setup.skill>=40&&setup.worked>0&&!setup.cheats)
  for(let n=1;n<=3;n++){
   await p.evaluate(()=>{
    function click(id){const btn=document.getElementById(id);if(!btn)throw Error('Missing '+id);btn.click()}
    if(current.phase==='announcement'){click('continue');click('skip')}
    for(let i=0;i<7;i++){click('castle');click('castle-knight');if(current.castleVisit.result!=='talked')throw Error('Knight declined');click('back')}
   })
   await p.tap('#confirm')
   await p.locator('#jester-continue').waitFor({timeout:3500})
   assert.equal(await p.evaluate(()=>current.jesterHomeVisits),n)
   await p.tap('#jester-continue')
  }
  assert.deepEqual(await p.evaluate(()=>current.bag),[38])
  const before=await p.evaluate(()=>Journey.save(current))
  await p.reload();await p.tap('#resume')
  assert.equal(await p.evaluate(()=>Journey.save(current)),before)
  assert.deepEqual(bad,[])
  console.log('Edge: from new game without cheats to conversation 40, 21 successful audiences, 3 visits and exact reload')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
