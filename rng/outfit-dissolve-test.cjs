'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const dissolve=require('../webtest/outfit-dissolve.cjs');

// 1. Whitelist regex for /local-outfit-base/<filename>
for(let age=10;age<=17;age++){
 for(const form of ['medium','heavy']){
  const fname=age+'_'+form+'_base.png';
  assert.equal(dissolve.isValidBaseFilename(fname),true,'should accept '+fname);
  assert.equal(dissolve.baseSpriteUrl(age,form),'/local-outfit-base/'+fname);
 }
}
for(const bad of [
 '9_medium_base.png',
 '18_medium_base.png',
 '10_slim_base.png',
 '10_medium_51.png',
 '10_medium_base.jpg',
 '../10_medium_base.png',
 '10_medium_base.png/extra',
 '%2e%2e/10_medium_base.png',
 '10_medium_base.png?x=1',
 ''
]){
 assert.equal(dissolve.isValidBaseFilename(bad),false,'should reject '+bad);
}

// Verify serve-local.cjs registers /local-outfit-base/ with the exact same strict regex
const serveSrc=fs.readFileSync(path.join(__dirname,'../webtest/serve-local.cjs'),'utf8');
assert.match(serveSrc,/\/local-outfit-base\//,'serve-local.cjs must expose /local-outfit-base/');
assert.ok(serveSrc.includes('const OUTFIT_BASE_FILE_RE = /^(1[0-7])_(medium|heavy)_base\\.png$/;'),'serve-local.cjs must enforce strict base whitelist regex');

// 2. 4x4 Bayer matrix completeness & exact pixel counts at all 17 steps (0..16)
assert.equal(dissolve.BAYER_4X4.length,16);
assert.deepEqual([...dissolve.BAYER_4X4].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]);

const W=8,H=8,N=W*H; // 4 full 4x4 Bayer tiles => 64 pixels
const fromBuf=new Uint8ClampedArray(N*4);
const toBuf=new Uint8ClampedArray(N*4);
for(let i=0;i<N;i++){
 fromBuf[i*4]=10;fromBuf[i*4+1]=20;fromBuf[i*4+2]=30;fromBuf[i*4+3]=255;
 toBuf[i*4]=200;toBuf[i*4+1]=210;toBuf[i*4+2]=220;toBuf[i*4+3]=255;
}

for(const reverse of [false,true]){
 const outBuf=new Uint8ClampedArray(N*4);
 for(let step=0;step<=16;step++){
  const res=dissolve.compositeBayerRgba(fromBuf,toBuf,W,H,step,outBuf,reverse);
  assert.equal(res,outBuf,'should reuse provided output buffer');
  let toCount=0,fromCount=0;
  for(let i=0;i<N;i++){
   if(res[i*4]===200)toCount++;
   else if(res[i*4]===10)fromCount++;
  }
  const expectedTo=step*(N/16);
  assert.equal(toCount,expectedTo,'step '+step+' (rev='+reverse+') to-pixel count');
  assert.equal(fromCount,N-expectedTo,'step '+step+' (rev='+reverse+') from-pixel count');
 }
}

// Verify reverse mask at step=1 selects a disjoint pixel from forward mask at step=1
const fwd1=dissolve.compositeBayerRgba(fromBuf,toBuf,4,4,1,null,false);
const rev1=dissolve.compositeBayerRgba(fromBuf,toBuf,4,4,1,null,true);
let fwdIdx=-1,revIdx=-1;
for(let i=0;i<16;i++){
 if(fwd1[i*4]===200)fwdIdx=i;
 if(rev1[i*4]===200)revIdx=i;
}
assert.equal(fwdIdx,0,'forward step 1 picks Bayer 0 at (0,0)');
assert.equal(revIdx,12,'reverse step 1 picks Bayer 15 at (0,3)');

// 3. State machine phase progression (with base layer: fade-out -> hold -> fade-in -> done)
const s0=dissolve.sampleDissolvePhase(0,true);
assert.equal(s0.phase,'fade-out');assert.equal(s0.from,'old');assert.equal(s0.to,'base');assert.equal(s0.step,0);assert.equal(s0.done,false);

const sMidOut=dissolve.sampleDissolvePhase(180,true);
assert.equal(sMidOut.phase,'fade-out');assert.equal(sMidOut.step,8);assert.equal(sMidOut.reverse,false);

const sHold=dissolve.sampleDissolvePhase(400,true);
assert.equal(sHold.phase,'hold');assert.equal(sHold.from,'base');assert.equal(sHold.to,'base');assert.equal(sHold.step,16);assert.equal(sHold.done,false);

const sFadeInStart=dissolve.sampleDissolvePhase(460,true);
assert.equal(sFadeInStart.phase,'fade-in');assert.equal(sFadeInStart.from,'base');assert.equal(sFadeInStart.to,'new');assert.equal(sFadeInStart.step,0);assert.equal(sFadeInStart.reverse,true);

const sFadeInMid=dissolve.sampleDissolvePhase(640,true);
assert.equal(sFadeInMid.phase,'fade-in');assert.equal(sFadeInMid.step,8);assert.equal(sFadeInMid.reverse,true);

const sDone=dissolve.sampleDissolvePhase(820,true);
assert.equal(sDone.phase,'done');assert.equal(sDone.from,'new');assert.equal(sDone.to,'new');assert.equal(sDone.step,16);assert.equal(sDone.done,true);

// 4. Fallback state machine (hasBase === false: cross-dissolve -> done)
const f0=dissolve.sampleDissolvePhase(0,false);
assert.equal(f0.phase,'cross-dissolve');assert.equal(f0.from,'old');assert.equal(f0.to,'new');assert.equal(f0.step,0);assert.equal(f0.done,false);

const fMid=dissolve.sampleDissolvePhase(210,false);
assert.equal(fMid.phase,'cross-dissolve');assert.equal(fMid.step,8);assert.equal(fMid.done,false);

const fDone=dissolve.sampleDissolvePhase(420,false);
assert.equal(fDone.phase,'done');assert.equal(fDone.from,'new');assert.equal(fDone.to,'new');assert.equal(fDone.step,16);assert.equal(fDone.done,true);

// 5. Trigger guard rules
const m43={outfitId:43,age:10,form:'medium',pose:'standing',phase:'wardrobe'};
const m51={outfitId:51,age:10,form:'medium',pose:'standing',phase:'wardrobe'};
assert.equal(dissolve.shouldTriggerDissolve(null,m43),false,'no dissolve on first draw');
assert.equal(dissolve.shouldTriggerDissolve(m43,m43),false,'no dissolve when outfit unchanged');
assert.equal(dissolve.shouldTriggerDissolve(m43,m51),true,'dissolve on outfit change in wardrobe');
assert.equal(dissolve.shouldTriggerDissolve(m43,m51,{disabled:true}),false,'disabled flag skips dissolve');
assert.equal(dissolve.shouldTriggerDissolve(m43,{...m51,age:11}),false,'no dissolve across age jump');
assert.equal(dissolve.shouldTriggerDissolve(m43,{...m51,pose:'sick'}),false,'no dissolve for non-standing pose');
assert.equal(dissolve.shouldTriggerDissolve(m43,{...m51,phase:'ending'}),false,'no dissolve on phase jump to ending');

// 6. Verify #51 safety boundary remains intact in pm2-classic-640.js
const classicSrc=fs.readFileSync(path.join(__dirname,'../webtest/pm2-classic-640.js'),'utf8');
assert.match(classicSrc,/\/local-outfit51\//,'pm2-classic-640.js must load #51 from /local-outfit51/');
assert.doesNotMatch(classicSrc,/portraitArt\(\s*51\b/,'pm2-classic-640.js must never call disc.portraitArt(51, ...)');

console.log('outfit-dissolve-test: all assertions passed');
