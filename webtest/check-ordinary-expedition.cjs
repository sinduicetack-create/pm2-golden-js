'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const {pathToFileURL}=require('node:url');
if(!process.argv[2])throw Error('Pass Golden ISO');
(async()=>{
 const b=await chromium.launch({channel:'msedge'});
 try{
  const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:390,height:850}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(path.join(__dirname,'Journey-QA.html')).href);
  const mixed=process.argv.includes('--mixed');
  await p.tap('#new');
  a.ok(await p.isHidden('#adventurePlan'));
  if(mixed){
   await p.selectOption('#period0','farm');
   await p.selectOption('#period1','expedition-east');
   await p.selectOption('#period2','free');
   await p.tap('#confirm');
   a.match(await p.textContent('#error'),/ISO/);
   a.deepEqual(await p.evaluate(()=>[current.phase,current.log.length,current.gold]),['plan',0,500]);
  }
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]));
  await p.waitForFunction(()=>!!outfitDisc);
  a.ok(await p.isVisible('#adventurePlan'));
  a.ok(await p.isHidden('#adventureOpen'));
  for(const id of ['adventureWest','adventureSouth','adventureNorth'])a.ok(await p.isVisible('#'+id));
  a.deepEqual(await p.evaluate(()=>[current.lab,current.warrior,current.magic,current.gold]),[false,0,0,500]);
  if(process.argv.includes('--all-regions')){
   for(const [id,region,start,direction,steps,retry] of [
    ['adventureWest','west','193,34','east',4,2],
    ['adventureSouth','south','61,6','north',6,2],
    ['adventureNorth','north','101,71','south',5,1],
    ['adventurePlan','east','4,60','west',3,2]
   ]){
    if(region!=='west'){
     await p.reload();await p.tap('#new');
     await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]));
     await p.waitForFunction(()=>!!outfitDisc);
    }
    const before=await p.evaluate(()=>Journey.save(current));
    await p.tap('#'+id);
    await p.waitForFunction(()=>!adventureLab?.busy&&adventureLab?.map);
    a.equal(await p.getAttribute('#adventureCanvas','data-position'),start);
    a.ok(await p.isHidden('#adventureClose'));
    const step=async()=>{
     await p.tap('[data-walk='+direction+']');
     await p.waitForFunction(()=>!adventureLab?.busy);
    };
    for(let i=0;i<steps;i++)await step();
    a.ok(await p.isVisible('#westExit'),region+' near exit');
    await p.tap('#westStay');
    await p.waitForFunction(()=>!adventureLab?.encounter&&!adventureLab?.busy);
    a.equal(await p.evaluate(()=>Journey.save(current)),before);
    for(let i=0;i<retry;i++)await step();
    a.ok(await p.isVisible('#westExit'),region+' retry');
    await p.tap('#westReturn');await p.tap('#resume');
    a.deepEqual(await p.evaluate(()=>{
     const s=Journey.load(localStorage.getItem('pm2-journey-v1'));
     return [s.lab,s.warrior,s.magic,s.gold,s.log.at(-1).region,s.log.at(-1).returnedDay,s.queue[0].lo,Journey.save(s)===Journey.save(current)];
    }),[false,0,0,470,region,3,13,true]);
    console.log(region+' ordinary natural exit, cancelled then confirmed, original stats and strict replay.');
   }
   a.deepEqual(errors,[]);
   return;
  }

  if(mixed){
   await p.tap('#confirm');
   a.deepEqual(await p.evaluate(()=>[current.phase,current.log.map(x=>x.job),current.itinerary]),
    ['itinerary',['farm'],['expedition-east','free']]);
   await p.tap('#resume');await p.tap('#itinerary-next');
   a.ok(await p.isVisible('#scheduled-expedition'));
   await p.tap('#resume');
  }
  const original=await p.evaluate(()=>Journey.save(current));
  await p.tap(mixed?'#scheduled-expedition':'#adventurePlan');
  await p.waitForFunction(()=>!adventureLab?.busy&&adventureLab?.map);
  await p.clock.install();
  a.ok(await p.isHidden('#adventureClose'));
  async function west(){
   await p.tap('[data-walk=west]');
   await p.waitForFunction(()=>!adventureLab?.busy);
  }
  for(let i=0;i<3;i++)await west();
  a.ok(await p.isVisible('#westExit'));
  await p.tap('#westStay');
  await p.waitForFunction(()=>!adventureLab.encounter&&!adventureLab.busy);
  a.equal(await p.getAttribute('#adventureCanvas','data-position'),'3,60');
  a.equal(await p.evaluate(()=>Journey.save(current)),original);
  await west();await west();
  a.ok(await p.isVisible('#westExit'));
  await p.tap('#westReturn');
  await p.tap('#resume');
  if(mixed){
   a.deepEqual(await p.evaluate(()=>[current.phase,current.queue[0].lo,current.log.map(x=>x.job),current.itinerary]),
    ['itinerary',23,['farm','expedition'],['free']]);
   await p.tap('#itinerary-next');
   a.deepEqual(await p.evaluate(()=>{
    const s=Journey.load(localStorage.getItem('pm2-journey-v1'));
    const {year,month,day}=s.date;
    return [s.lab,s.phase,year,month,day,s.log.map(x=>x.job),s.log[1].returnedDay,s.itinerary,
     Journey.save(current)===Journey.save(s)];
   }),[false,'plan',1210,1,31,['farm','expedition','free'],13,undefined,true]);
   a.deepEqual(errors,[]);
   console.log('Ordinary player: farm, queued East trip, native exit, rest, January close and strict browser replay.');
   return;
  }
  a.deepEqual(await p.evaluate(()=>{
   const s=Journey.load(localStorage.getItem('pm2-journey-v1'));
   return [s.lab,s.warrior,s.magic,s.gold,s.log.at(-1).region,s.log.at(-1).returnedDay,s.queue[0].lo,
     Journey.save(s)===Journey.save(current)];
  }),[false,0,0,470,'east',3,13,true]);
  a.deepEqual(errors,[]);
  console.log('Ordinary untrained game: ISO required, East entrance, natural exit, cancel/retry, dated return and strict replay.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
