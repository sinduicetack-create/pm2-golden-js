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


// ---------------------------------------------------------------------------
// T-32: directDissolve rule, Phase 2 std-canvas integer alignment, straight RGBA
// ---------------------------------------------------------------------------
const wardrobe=require('./wardrobe.cjs');

// 7. directDissolve data rule
for(const id of [44,47,50])assert.equal(wardrobe.isDirectDissolveOutfit(id),true,'#'+id+' directDissolve');
for(const id of [43,45,46,48,49,51,52,53])assert.equal(wardrobe.isDirectDissolveOutfit(id),false,'#'+id+' keeps 3-stage');
assert.equal(wardrobe.isDirectDissolveOutfit('orig:50'),true);
assert.equal(wardrobe.isDirectDissolveOutfit('orig:46'),false);
assert.equal(wardrobe.isDirectDissolveOutfit({kind:'original',outfitKey:'orig:47'}),true);
assert.equal(wardrobe.isDirectDissolveOutfit({kind:'base',outfitKey:'base:pink'}),false);
assert.equal(wardrobe.isDirectDissolveOutfit('base:navy'),false);
const expansionCatalog=require('./data/wardrobe-expansion.json');
for(const o of expansionCatalog.outfits){
 assert.equal(o.directDissolve===undefined||typeof o.directDissolve==='boolean',true,o.id+' directDissolve must be boolean when present');
 assert.equal(wardrobe.isDirectDissolveOutfit(o.id),o.directDissolve===true,o.id+' lookup matches catalog (default false)');
 assert.equal(wardrobe.isDirectDissolveOutfit('exp:'+o.id),o.directDissolve===true);
}
assert.match(expansionCatalog.schemaNote,/directDissolve/,'schema documents directDissolve');

const meta=(key,kind)=>({outfitId:43,outfitKey:key,kind,age:14,form:'medium',pose:'standing',phase:'wardrobe',directDissolve:wardrobe.isDirectDissolveOutfit(key)});
const M43=meta('orig:43','original'),M45=meta('orig:45','original'),M44=meta('orig:44','original'),M47=meta('orig:47','original'),M50=meta('orig:50','original');
const MBASE_P=meta('base:pink','base'),MBASE_N=meta('base:navy','base');
const uiDirect=(a,b,hasBase)=>dissolve.shouldUseDirectDissolve(a,b,{hasBase,ruleDirect:wardrobe.shouldUseDirectDissolve(a,b)});
// regular -> regular with base available: 3-stage
assert.equal(uiDirect(M43,M45,true),false,'regular outfits keep base-underwear transition');
// source OR target directDissolve -> direct
for(const [a,b] of [[M43,M44],[M44,M43],[M45,M47],[M50,M43],[M44,M50],[M47,M44]])assert.equal(uiDirect(a,b,true),true,a.outfitKey+' -> '+b.outfitKey+' direct');
// base underwear involved -> direct (no redundant hold on the same base)
for(const [a,b] of [[M43,MBASE_P],[MBASE_P,M43],[M50,MBASE_P],[MBASE_P,M50],[MBASE_N,MBASE_P]])assert.equal(uiDirect(a,b,true),true,a.outfitKey+' -> '+b.outfitKey+' direct');
// base sprite missing -> direct
assert.equal(uiDirect(M43,M45,false),true,'missing base sprite falls back to direct cross-dissolve');
assert.equal(dissolve.shouldUseDirectDissolve(M43,M45,{hasBase:false}),true);

// Timing: direct path is a single 420ms cross-dissolve; normal path is 360/100/360.
assert.equal(dissolve.DEFAULT_TIMING.fallbackMs,420);
assert.equal(dissolve.DEFAULT_TIMING.fadeOutMs+dissolve.DEFAULT_TIMING.holdMs+dissolve.DEFAULT_TIMING.fadeInMs,820);
{
 const direct=uiDirect(M43,M50,true);
 assert.equal(dissolve.sampleDissolvePhase(0,!direct).phase,'cross-dissolve');
 assert.equal(dissolve.sampleDissolvePhase(419,!direct).done,false);
 assert.equal(dissolve.sampleDissolvePhase(420,!direct).done,true);
 const normal=uiDirect(M43,M45,true);
 assert.equal(dissolve.sampleDissolvePhase(0,!normal).phase,'fade-out');
 assert.equal(dissolve.sampleDissolvePhase(359,!normal).phase,'fade-out');
 assert.equal(dissolve.sampleDissolvePhase(360,!normal).phase,'hold');
 assert.equal(dissolve.sampleDissolvePhase(460,!normal).phase,'fade-in');
 assert.equal(dissolve.sampleDissolvePhase(819,!normal).done,false);
 assert.equal(dissolve.sampleDissolvePhase(820,!normal).done,true);
}

// 8. Phase 2 std_canvas_per_slot alignment: std canvas and base share parity and height.
const stdCanvas={
 '10_medium':{std:[293,340],base:[161,340]},'10_heavy':{std:[293,340],base:[161,340]},
 '11_medium':{std:[254,350],base:[184,350]},'11_heavy':{std:[251,350],base:[181,350]},
 '12_medium':{std:[325,382],base:[189,382]},'12_heavy':{std:[325,382],base:[189,382]},
 '13_medium':{std:[333,414],base:[203,414]},'13_heavy':{std:[333,414],base:[203,414]},
 '14_medium':{std:[380,444],base:[204,444]},'14_heavy':{std:[380,444],base:[204,444]},
 '15_medium':{std:[396,464],base:[212,464]},'15_heavy':{std:[397,464],base:[211,464]},
 '16_medium':{std:[445,477],base:[247,477]},'16_heavy':{std:[445,477],base:[247,477]},
 '17_medium':{std:[458,480],base:[220,480]},'17_heavy':{std:[458,480],base:[220,480]}
};
function mkPic(w,h,fill){const rgba=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){rgba[i*4]=fill[0];rgba[i*4+1]=fill[1];rgba[i*4+2]=fill[2];rgba[i*4+3]=fill[3];}return {width:w,height:h,rgba};}
for(const [slot,c] of Object.entries(stdCanvas)){
 const [sw,sh]=c.std,[bw,bh]=c.base;
 assert.equal(sw%2,bw%2,slot+' std canvas parity matches base');
 assert.equal(sh,bh,slot+' std canvas height matches base (head at y=0)');
 const W=Math.max(sw,bw),H=Math.max(sh,bh);
 const ps=dissolve.placementOf({width:sw,height:sh},W,H),pb=dissolve.placementOf({width:bw,height:bh},W,H);
 assert.equal(ps.ox,Math.floor((W-sw)/2),slot+' std offset equals floor centering');
 assert.equal(pb.ox,Math.floor((W-bw)/2),slot+' base offset equals floor centering');
 assert.equal(ps.ox+Math.floor(sw/2),pb.ox+Math.floor(bw/2),slot+' centres coincide (0px jitter)');
 assert.equal(ps.oy,0);assert.equal(pb.oy,0,slot+' head aligned at y=0');
 // On-stage: resting std portrait, resting base, and both placed inside the transition canvas land identically.
 for(const cx of [286,168]){
  const restStd=dissolve.stageLeft(cx,sw),restBase=dissolve.stageLeft(cx,bw),canvasLeft=dissolve.stageLeft(cx,W);
  assert.equal(canvasLeft+ps.ox+Math.floor(sw/2),restStd+Math.floor(sw/2),slot+' std stage centre stable');
  assert.equal(canvasLeft+pb.ox+Math.floor(bw/2),restBase+Math.floor(bw/2),slot+' base stage centre stable');
  assert.equal(restStd+Math.floor(sw/2),restBase+Math.floor(bw/2),slot+' std and base share stage centre');
 }
}
// Mixed parity (dst even, src odd) previously shifted by 1px with floor((dstW-srcW)/2); now centres stay locked.
{
 const dstW=294,srcW=161;
 assert.notEqual(Math.floor((dstW-srcW)/2)+Math.floor(srcW/2),Math.floor(dstW/2),'legacy floor centering drifts on mixed parity');
 assert.equal(dissolve.alignOffsetX(dstW,srcW)+Math.floor(srcW/2),Math.floor(dstW/2),'parity-safe centering');
 for(const cx of [286,168]){
  assert.equal(dissolve.stageLeft(cx,dstW)+dissolve.alignOffsetX(dstW,srcW),dissolve.stageLeft(cx,srcW),'mixed parity stage position stable');
 }
}
// Settled display uses the shared canvas and keeps pixels in place.
{
 const std=mkPic(380,444,[10,20,30,255]),base=mkPic(204,444,[40,50,60,255]);
 const settled=dissolve.composeSettledPic(base,[std,base,null]);
 assert.equal(settled.width,380);assert.equal(settled.height,444);
 const ox=dissolve.alignOffsetX(380,204);
 const at=(x,y)=>Array.from(settled.rgba.subarray((y*380+x)*4,(y*380+x)*4+4));
 assert.deepEqual(at(ox,0),[40,50,60,255]);
 assert.deepEqual(at(ox+203,443),[40,50,60,255]);
 assert.deepEqual(at(ox-1,10),[0,0,0,0],'padding stays transparent');
 assert.equal(dissolve.composeSettledPic(std,[std,base]),std,'already-fitting pic returned as is');
 // Nested placement is associative: settled canvas placed into a larger canvas keeps content position.
 const bigger=dissolve.normalizeRgba(settled,400,444);
 const ox2=dissolve.alignOffsetX(400,380);
 assert.deepEqual(Array.from(bigger.subarray((0*400+ox2+ox)*4,(0*400+ox2+ox)*4+4)),[40,50,60,255]);
 assert.equal(ox2+ox,dissolve.alignOffsetX(400,204));
}

// 9. Straight-alpha RGBA preservation for semi-transparent pixels (alpha 64, 128, 192)
{
 const W2=8,H2=4,N2=W2*H2;
 const A=new Uint8ClampedArray(N2*4),Bp=new Uint8ClampedArray(N2*4);
 const alphas=[64,128,192,1,254,255,0];
 for(let i=0;i<N2;i++){
  A[i*4]=200+i;A[i*4+1]=30+i*3;A[i*4+2]=90+i*2;A[i*4+3]=alphas[i%alphas.length];
  Bp[i*4]=5+i*5;Bp[i*4+1]=250-i*4;Bp[i*4+2]=17+i;Bp[i*4+3]=alphas[(i+3)%alphas.length];
 }
 for(const reverse of [false,true]){
  for(let step=0;step<=16;step++){
   const out=dissolve.compositeBayerRgba(A,Bp,W2,H2,step,null,reverse);
   for(let y=0;y<H2;y++)for(let x=0;x<W2;x++){
    const i=y*W2+x;
    const pickTo=dissolve.bayerThreshold(x,y,reverse)<step;
    const src=pickTo?Bp:A;
    for(let k=0;k<4;k++)assert.equal(out[i*4+k],src[i*4+k],'exact RGBA byte copy step '+step+' rev '+reverse+' px '+i+' ch '+k);
   }
  }
 }
 // Semi-transparent source placed on the shared canvas keeps exact RGBA; padding is transparent black.
 const sheer=mkPic(3,2,[123,45,67,128]);
 const placed=dissolve.normalizeRgba(sheer,6,3);
 const px=dissolve.alignOffsetX(6,3),py=dissolve.alignOffsetY(3,2);
 assert.equal(py,1);
 assert.deepEqual(Array.from(placed.subarray(((py)*6+px)*4,((py)*6+px)*4+4)),[123,45,67,128]);
 assert.deepEqual(Array.from(placed.subarray(0,4)),[0,0,0,0]);
}

// 10. UI wiring: classic renderer consults the data-driven rule and settles on the shared canvas
{
 const classic=fs.readFileSync(path.join(__dirname,'../webtest/pm2-classic-640.js'),'utf8');
 assert.match(classic,/Journey\.shouldUseDirectDissolve\(prevMeta,nextMeta\)/,'classic UI uses Journey.shouldUseDirectDissolve');
 assert.match(classic,/composeSettledPic/,'classic UI settles on shared canvas');
 assert.doesNotMatch(classic,/Math\.round\([^)]*-\s*\w+(?:\.portraitPic)?\.width\/2\)/,'no legacy rounded half-width placement remains');
}

console.log('outfit-dissolve-test: all assertions passed');
