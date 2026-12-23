'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const {pathToFileURL}=require('node:url'),J=require('../rng/journey.cjs');
if(!process.argv[2])throw Error('Pass Golden ISO');
function trained(n,rotation){
 let s=J.create('QA');
 for(let i=0;i<n;i++){
  if(s.phase==='announcement')s=J.act(J.act(s,'continue'),'skip');
  s=J.act(s,rotation[i%rotation.length]);
 }
 return s;
}
(async()=>{
 const b=await chromium.launch({channel:'msedge'});
 try{
  for(const [n,rotation,wantsItem] of [
    [20,['nursery','free','farm','nursery'],true],
    [45,['nursery','nursery','free'],false]
   ]){
   const source=trained(n,rotation),p=await b.newPage({offline:true,hasTouch:true,viewport:{width:390,height:850}}),bad=[];
   p.on('pageerror',e=>bad.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))bad.push(r.url());});
   await p.goto(pathToFileURL(path.join(__dirname,'Journey-QA.html')).href);
   await p.locator('#read').setInputFiles({name:'ordinary-trained.json',mimeType:'application/json',buffer:Buffer.from(J.save(source))});
   await p.waitForFunction(()=>current?.phase==='plan');
   await p.locator('#discFile').setInputFiles(path.resolve(process.argv[2]));
   await p.waitForFunction(()=>!!outfitDisc);
   await p.clock.install();
   await p.tap('#adventureNorth');
   await p.waitForFunction(()=>!adventureLab?.busy&&adventureLab?.map);
   await p.tap('#forestTalk');
   await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1000)));
   const start=await p.evaluate(()=>[adventureLab.departure.gold,Journey.save(current)]);
   const step=async key=>{
    await p.keyboard.press(key);
    await p.waitForFunction(()=>!adventureLab?.busy);
   };
   await p.locator('[data-walk=north]').focus();
   for(let i=0;i<79;i++)await step(i%2?'ArrowDown':'ArrowUp');
   await p.clock.runFor(64);
   a.equal(await p.evaluate(()=>adventureLab.departure.history.filter(a=>a.startsWith('north-find:')).length),0);
   await step('ArrowDown');
   await p.clock.runFor(64);
   const found=await p.evaluate(()=>[adventureLab.departure.history.at(-1),adventureLab.departure.gold,adventureLab.departure.bag??[],Journey.save(current)]);
   a.match(found[0],wantsItem?/north-find:\d+:i16$/:/north-find:\d+:g\d+$/);
   a.equal(found[3],start[1]);
   const amount=wantsItem?0:Number(found[0].split(':').at(-1).slice(1));
   a.equal(found[1],start[0]+amount);
   a.deepEqual(found[2],wantsItem?[16]:[]);
   await p.tap('#forestTalk');
   await p.locator('[data-walk=north]').focus();
   for(let i=0;i<5;i++)await step('ArrowDown');
   a.ok(await p.isVisible('#westExit'));await p.tap('#westReturn');await p.tap('#resume');
   a.deepEqual(await p.evaluate(()=>{
    const saved=Journey.load(localStorage.getItem('pm2-journey-v1'));
    return [saved.log.at(-1).delta,saved.bag??[],Journey.save(saved)===Journey.save(current)];
   }),[amount,wantsItem?[16]:[],true]);
   a.deepEqual(bad,[]);
   console.log('North natural 80-input pickup: '+(wantsItem?'pill':amount+'G')+'; settled exactly once after exit and reload.');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
