'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const visible=process.argv.includes('--visible');
if(!process.argv[2])throw Error('Pass Golden ISO');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:!visible,args:visible?['--start-maximized']:[]});
 try{
  for(const [mode,button] of [['talk','forestGreet'],['pass','forestIgnore'],['attack','forestAttack']]){
   const p=await b.newPage({offline:true,hasTouch:!visible,viewport:visible?null:{width:390,height:850}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   await p.goto(pathToFileURL(path.join(__dirname,'Journey-QA.html')).href);
   const hit=selector=>p.locator(selector)[visible?'click':'tap']();
   const dims=await p.evaluate(()=>[screen.width,devicePixelRatio,innerWidth]);
   if(visible)a.ok(dims[0]*dims[1]>=3000&&dims[2]>=1200);
   else a.equal(dims[2],390);
   await hit('#new');
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]));
   await p.waitForFunction(()=>!!outfitDisc);
   await p.clock.install();
   await hit('#adventureNorth');
   await p.waitForFunction(()=>!adventureLab?.busy&&adventureLab?.map);
   const before=await p.evaluate(()=>Journey.save(current));
   await hit('#forestTalk');
   for(let i=0;i<350&&await p.isHidden('#forestDialog');i++)await p.clock.runFor(160);
   a.ok(await p.isVisible('#forestDialog'),'Native seeded Northern encounter did not appear');
   a.equal(await p.getAttribute('#adventureCanvas','data-position'),'101,71');
   a.ok(await p.evaluate(()=>!current.lab&&adventureLab.encounter.id>=1));
   await hit('#'+button);
   let result=0;
   if(mode!=='attack'){
    a.ok(await p.isVisible('#forestReply'));
    a.ok((await p.textContent('#forestReply')).length>0);
    await hit('#forestBack');
    a.equal(await p.evaluate(()=>Journey.save(current)),before);
   }else{
    while(await p.isVisible('#forestHit'))await hit('#forestHit');
    result=await p.evaluate(()=>adventureLab.departure.expedition.lastBattle.status);
    a.ok([1,2,3,4].includes(result));
    await hit('#forestContinue');
   }
   if(result!==2){
    await p.waitForFunction(()=>!adventureLab?.encounter&&!adventureLab?.busy);
    await hit('#forestTalk');
    for(let i=0;i<5;i++){
     await hit('[data-walk=south]');await p.waitForFunction(()=>!adventureLab?.busy);
    }
    a.ok(await p.isVisible('#westExit'));await hit('#westReturn');
   }
   await hit('#resume');
   a.ok(await p.evaluate(mode=>current.log.at(-1).region==='north'&&
     (current.attackCount??0)===Number(mode==='attack')&&Journey.save(current)===Journey.save(Journey.load(localStorage.getItem('pm2-journey-v1'))),mode));
   a.deepEqual(errors,[]);
   console.log('Ordinary North '+mode+' naturally timed encounter, original local text, return and replay; battle status '+result+'.');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
