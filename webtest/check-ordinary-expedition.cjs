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
  await p.goto(pathToFileURL(path.join(__dirname,'Journey.html')).href);
  await p.tap('#new');
  a.ok(await p.isHidden('#adventurePlan'));
  await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]));
  await p.waitForFunction(()=>!!outfitDisc);
  a.ok(await p.isVisible('#adventurePlan'));
  for(const id of ['adventureOpen','adventureWest','adventureSouth','adventureNorth'])a.ok(await p.isHidden('#'+id));
  const original=await p.evaluate(()=>Journey.save(current));
  a.deepEqual(await p.evaluate(()=>[current.lab,current.warrior,current.magic,current.gold]),[false,0,0,500]);
  await p.tap('#adventurePlan');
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
  a.deepEqual(await p.evaluate(()=>{
   const s=Journey.load(localStorage.getItem('pm2-journey-v1'));
   return [s.lab,s.warrior,s.magic,s.gold,s.log.at(-1).region,s.log.at(-1).returnedDay,s.queue[0].lo,
     Journey.save(s)===Journey.save(current)];
  }),[false,0,0,470,'east',3,13,true]);
  a.deepEqual(errors,[]);
  console.log('Ordinary untrained game: ISO required, East entrance, natural exit, cancel/retry, dated return and strict replay.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
